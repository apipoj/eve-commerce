import { mkdir, readFile, readdir, writeFile } from "node:fs/promises";
import { join, resolve } from "node:path";
import { pathToFileURL } from "node:url";
import type { EveEvalResult, EveEvalTaskResult } from "eve/evals";
import { instructionsVariant, type InstructionsVariant } from "../agent/instructions/lib/variant.ts";
import { ablationCases } from "../evals/ablation/cases.ts";
import { deliveredText, toolErrors } from "../evals/ablation/grading.ts";

type Usage = { inputTokens: number; outputTokens: number; cacheReadTokens: number; cacheWriteTokens: number; costUsd?: number };
type Gate = EveEvalResult["assertions"][number];
type Artifact = Omit<EveEvalResult, "result"> & { result: Omit<EveEvalTaskResult, "events"> };
type ResultLine = Omit<EveEvalResult, "result"> & { usage?: Usage; derived?: { usage?: Usage } };

export type AblationAttempt = {
  caseId: string;
  evalId: string;
  attempt: number;
  lang: "th" | "en";
  golden: boolean;
  prompts: string[];
  verdict: string;
  passed: boolean;
  gates: Gate[];
  trajectoryScore: number | null;
  toolCalls: string[];
  toolErrors: { name: string; callId: string; status: string; output?: unknown; error?: unknown }[];
  toolErrorsCount: number;
  latencyMs: number;
  usage: Usage | null;
  modelSteps: number | null;
  turns: number | null;
  finalReply: string;
  error?: string;
};
export type AblationReport = {
  schemaVersion: 1;
  variant: InstructionsVariant;
  timestamp: string;
  source: string;
  summary: unknown;
  cases: AblationAttempt[];
};

export async function newestRun(root = ".eve/evals"): Promise<string> {
  const entries = (await readdir(root, { withFileTypes: true }))
    .filter((entry) => entry.isDirectory() && /^\d{4}-\d{2}-\d{2}T/u.test(entry.name))
    .map((entry) => entry.name).sort();
  const latest = entries.at(-1);
  if (!latest) throw new Error(`No Eve run artifacts found in ${root}.`);
  return join(root, latest);
}

function logRecord(logs: readonly string[] | undefined, kind: string) {
  return (logs ?? []).flatMap((line) => {
    try {
      const value = JSON.parse(line);
      return value.kind === kind ? [value as { caseId: string; variant: string; finalReply?: string }] : [];
    } catch { return []; }
  }).at(-1);
}

/** Usage comes only from Eve's result/derived.usage, never from stream events. */
export function normalizeAttempt(line: ResultLine, artifact: Artifact): AblationAttempt {
  const data = artifact.result;
  const log = logRecord(data.logs, "ablation") ?? logRecord(data.logs, "ablation-start");
  const entry = ablationCases.find((entry) => entry.id === log?.caseId) ??
    ablationCases[Number(/^ablation\/shopping\/(\d+)$/u.exec(line.id)?.[1] ?? NaN)];
  if (!entry) throw new Error(`Unknown ablation case in ${line.id}; refusing to mislabel results.`);
  const calls = data.derived.toolCalls;
  // Event counts are allowed for steps/turns. They are NOT a source of tokens.
  const events = (data.sessions ?? []).flatMap((session) => session.events.map((event) => ({ sessionId: session.sessionId, event })));
  const uniqueEvents = [...new Map(events.map(({ sessionId, event }) => [
    `${sessionId}:${event.meta.position.line}:${event.meta.position.index}`, { sessionId, event },
  ])).values()];
  const errors = toolErrors(calls).map((call) => ({ ...call,
    error: uniqueEvents.find(({ event, sessionId }) => event.type === "call.settled" && event.data.callId === call.callId && sessionId === calls.find((item) => item.callId === call.callId)?.sessionId)?.event.data,
  }));
  const lastTurn = Math.max(-1, ...calls.map((call) => call.turnIndex));
  return {
    caseId: entry.id, evalId: line.id, attempt: line.attempt ?? 1, lang: entry.lang,
    golden: entry.golden, prompts: entry.prompts, verdict: line.verdict,
    passed: line.verdict === "passed" && !line.error,
    gates: line.assertions.filter((assertion) => assertion.severity === "gate"),
    trajectoryScore: line.assertions.find((assertion) => assertion.key === "trajectory")?.score ?? null,
    toolCalls: calls.map((call) => call.name), toolErrors: errors, toolErrorsCount: errors.length,
    latencyMs: Date.parse(line.completedAt) - Date.parse(line.startedAt),
    usage: line.usage ?? line.derived?.usage ?? data.derived.usage ?? null,
    modelSteps: events.length ? uniqueEvents.filter(({ event }) => event.type === "model.started").length : null,
    turns: events.length ? uniqueEvents.filter(({ event }) => event.type === "turn.started").length : null,
    finalReply: log?.finalReply ?? deliveredText(calls.filter((call) => call.turnIndex === lastTurn)),
    error: line.error ?? data.error?.message,
  };
}

export async function buildReport(runDir: string, variant: InstructionsVariant): Promise<AblationReport> {
  const summary = JSON.parse(await readFile(join(runDir, "summary.json"), "utf8"));
  const lines: ResultLine[] = (await readFile(join(runDir, "results.jsonl"), "utf8"))
    .split(/\r?\n/u).filter(Boolean).map((line) => JSON.parse(line));
  const attempts = [];
  for (const line of lines.filter((line) => line.id.startsWith("ablation/"))) {
    const base = line.id.split("/").map((part) => part.replace(/[^a-zA-Z0-9_-]/gu, "_")).join("/");
    const artifact: Artifact = JSON.parse(await readFile(join(runDir, "evals", `${base}${line.attempt === undefined ? "" : `.attempt-${line.attempt}`}.json`), "utf8"));
    const recorded = logRecord(artifact.result.logs, "ablation") ?? logRecord(artifact.result.logs, "ablation-start");
    if (recorded && recorded.variant !== variant) throw new Error(`Variant mismatch: artifacts record ${recorded.variant}, requested ${variant}.`);
    attempts.push(normalizeAttempt(line, artifact));
  }
  if (!attempts.length) throw new Error("The selected Eve run contains no ablation attempts.");
  const source = resolve(runDir);
  return { schemaVersion: 1, variant, timestamp: source.split(/[\\/]/u).at(-1)!, source, summary, cases: attempts };
}

const cell = (value: unknown) => String(value ?? "n/a").replaceAll("|", "\\|").replaceAll("\n", " ");

export async function writeReport(report: AblationReport, outputRoot = "evals/ablation/results") {
  await mkdir(outputRoot, { recursive: true });
  const file = join(outputRoot, `${report.variant}-${report.timestamp}.json`);
  await writeFile(file, `${JSON.stringify(report, null, 2)}\n`);
  const markdown = join(outputRoot, "summary.md");
  let existing: string;
  try { existing = await readFile(markdown, "utf8"); } catch (error) {
    if ((error as NodeJS.ErrnoException).code !== "ENOENT") throw error;
    existing = "| Run | Variant | Case | Attempt | Result | Trajectory | Tools in order | Tool errors | Latency ms | Input | Output | Cache read | Cache write | Cost USD | Steps | Turns |\n| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |\n";
  }
  // Replace this run's rows so rebuilding a report is idempotent and can
  // refresh verdicts without duplicating attempts or touching other runs.
  const prefix = `| ${cell(report.timestamp)} | ${cell(report.variant)} | `;
  const retained = existing.split("\n").filter((line) => line && !line.startsWith(prefix));
  const rows = report.cases.map((entry) => `| ${[
    report.timestamp, report.variant, entry.caseId, entry.attempt, entry.verdict, entry.trajectoryScore,
    entry.toolCalls.join(" → "), entry.toolErrorsCount, entry.latencyMs,
    entry.usage?.inputTokens, entry.usage?.outputTokens, entry.usage?.cacheReadTokens,
    entry.usage?.cacheWriteTokens, entry.usage?.costUsd, entry.modelSteps, entry.turns,
  ].map(cell).join(" | ")} |`);
  await writeFile(markdown, [...retained, ...rows].join("\n") + "\n");
  return file;
}

const mean = (values: (number | undefined | null)[]): number | null =>
  values.length && values.every((value) => value != null) ? values.reduce<number>((sum, value) => sum + value!, 0) / values.length : null;
const sum = (values: (number | undefined | null)[]) => {
  const average = mean(values);
  return average === null ? null : average * values.length;
};

export function compareReports(a: AblationReport, b: AblationReport): string {
  const common = new Set(a.cases.filter((entry) => b.cases.some((other) => other.caseId === entry.caseId)).map((entry) => entry.caseId));
  if (!common.size) throw new Error("Reports have no cases in common.");
  const metrics = (report: AblationReport) => {
    const cases = report.cases.filter((entry) => common.has(entry.caseId));
    const eligible = cases.filter((entry) => !entry.golden && !a.cases.some((other) => other.caseId === entry.caseId && other.golden) && !b.cases.some((other) => other.caseId === entry.caseId && other.golden));
    return [
      mean(cases.map((entry) => Number(entry.passed))),
      mean(eligible.map((entry) => entry.usage ? entry.usage.inputTokens + entry.usage.outputTokens + entry.usage.cacheReadTokens + entry.usage.cacheWriteTokens : null)),
      mean(cases.map((entry) => entry.toolCalls.length)),
      sum(cases.map((entry) => entry.toolErrorsCount)),
      mean(cases.map((entry) => entry.latencyMs)),
      sum(cases.map((entry) => entry.usage?.costUsd)),
      mean(cases.map((entry) => entry.usage?.costUsd)),
    ];
  };
  const left = metrics(a), right = metrics(b);
  const format = (value: number | null | undefined) => value == null ? "n/a" : value.toFixed(4);
  return `Common cases: ${common.size}. All attempts retained; token deltas exclude golden cases. Missing usage/cost stays n/a.\n\n` +
    `| Metric | ${a.variant} | ${b.variant} | Delta (B minus A) |\n| --- | ---: | ---: | ---: |\n` +
    ["Pass rate (0 to 1)", "Mean tokens (unstubbed; input + output + cache read + write)", "Mean tool calls", "Tool errors (total)", "Mean latency ms", "Cost USD (total)", "Cost USD (mean per attempt)"].map((label, index) => {
      const x = left[index], y = right[index];
      return `| ${label} | ${format(x)} | ${format(y)} | ${format(x == null || y == null ? null : y - x)} |`;
    }).join("\n");
}

export async function readReport(file: string): Promise<AblationReport> {
  const report = JSON.parse(await readFile(file, "utf8"));
  if (report.schemaVersion !== 1 || !Array.isArray(report.cases)) throw new Error(`Unsupported ablation report: ${file}`);
  return report;
}

async function main() {
  const args = process.argv.slice(2);
  if (args[0] === "--compare") {
    if (args.length !== 3) throw new Error("Usage: node scripts/eval-ablation-report.ts --compare a.json b.json");
    console.log(compareReports(await readReport(args[1]!), await readReport(args[2]!)));
  } else {
    const variantIndex = args.indexOf("--variant");
    const value = variantIndex < 0 ? process.env.EVE_INSTRUCTIONS_VARIANT : args[variantIndex + 1];
    const runIndex = args.indexOf("--run");
    const run = runIndex < 0 ? await newestRun() : args[runIndex + 1];
    if (!run) throw new Error("--run needs an Eve artifact directory.");
    const file = await writeReport(await buildReport(run, instructionsVariant(value, "development", "1")));
    console.log(`Wrote ${file}`);
  }
}

if (process.argv[1] && import.meta.url === pathToFileURL(resolve(process.argv[1])).href) {
  main().catch((error: Error) => { console.error(error.message); process.exitCode = 1; });
}
