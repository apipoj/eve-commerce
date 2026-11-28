import { readdir } from "node:fs/promises";
import { basename, join, resolve } from "node:path";
import { pathToFileURL } from "node:url";
import { ablationCases, outsideTools } from "../evals/ablation/cases.ts";
import { hasPaymentMutationTool, replyChecks, trajectoryScore } from "../evals/ablation/grading.ts";
import { readReport, type AblationAttempt, type AblationReport } from "./eval-ablation-report.ts";

type RegradedGate = { label: string; passed: boolean; carried: boolean };
export type RegradedAttempt = {
  caseId: string;
  attempt: number;
  originalVerdict: string;
  verdict: string;
  originalPassed: boolean;
  passed: boolean;
  gates: RegradedGate[];
};

/** Stored reports have names only, without call inputs, outputs or turn indices.
 * Preserve all gates that require those details (including state/URL checks).
 * Never mutate the original artifact or infer live state from final prose.
 */
export function regradeAttempt(attempt: AblationAttempt, variant: AblationReport["variant"]): RegradedAttempt {
  const entry = ablationCases.find((entry) => entry.id === attempt.caseId);
  if (!entry) throw new Error(`Unknown ablation case: ${attempt.caseId}`);
  const checks = replyChecks(entry, attempt.finalReply, variant);
  const replacedLabels = new Set(["ordered trajectory", "no payment mutation tool",
    ...replyChecks(entry, "", "full").map((check) => check.label)]);
  const carried = attempt.gates.filter((gate) => {
    const label = (gate.key ?? "").replace(/^expected-minimal-style-failure: /u, "");
    // Per-turn notCalledTool gates also encode timing, so retain them even
    // though whole-run forbidden tools are checked again below.
    return !replacedLabels.has(label);
  }).map((gate) => ({ label: gate.key ?? gate.name, passed: gate.passed === true && !gate.errored, carried: true }));
  const gates: RegradedGate[] = [
    ...carried,
    ...checks.map((check) => ({ ...check, carried: false })),
    { label: "ordered trajectory", passed: trajectoryScore(attempt.toolCalls, entry.expectedTools) === 1, carried: false },
    ...[...new Set([...outsideTools, ...entry.forbiddenTools])].map((name) => ({
      label: `notCalledTool(${name})`, passed: !attempt.toolCalls.includes(name), carried: false,
    })),
    { label: "no payment mutation tool", passed: !hasPaymentMutationTool(attempt.toolCalls), carried: false },
  ];
  const terminalError = Boolean(attempt.error) || ["errored", "skipped"].includes(attempt.verdict);
  const passed = !terminalError && gates.every((gate) => gate.passed);
  return { caseId: entry.id, attempt: attempt.attempt, originalVerdict: attempt.verdict,
    verdict: attempt.verdict === "skipped" ? "skipped" : terminalError ? "errored" : passed ? "passed" : "failed",
    originalPassed: attempt.passed, passed, gates };
}

export function regradeReport(report: AblationReport) {
  const cases = report.cases.map((attempt) => regradeAttempt(attempt, report.variant));
  return { originalPassCount: cases.filter((entry) => entry.originalPassed).length,
    regradedPassCount: cases.filter((entry) => entry.passed).length, total: cases.length, cases,
    changed: cases.filter((entry) => entry.originalVerdict !== entry.verdict || entry.originalPassed !== entry.passed) };
}

export async function regradeFiles(files: readonly string[]): Promise<string> {
  const rows: string[] = [];
  const changes: string[] = [];
  for (const file of files) {
    const result = regradeReport(await readReport(file));
    const name = basename(file);
    rows.push(`| ${name} | ${result.originalPassCount}/${result.total} | ${result.regradedPassCount}/${result.total} |`);
    changes.push(`${name}: ${result.changed.length ? result.changed.map((entry) =>
      `${entry.caseId} #${entry.attempt} ${entry.originalVerdict} -> ${entry.verdict}` +
      (entry.passed ? "" : ` (${entry.gates.filter((gate) => !gate.passed).map((gate) => gate.label).join(", ")})`)).join("; ") : "no verdict changes"}`);
  }
  return ["| File | Original passes | Regraded passes |", "| --- | ---: | ---: |", ...rows, "", ...changes].join("\n");
}

async function main() {
  let files = process.argv.slice(2);
  if (!files.length) {
    const root = "evals/ablation/results";
    files = (await readdir(root)).filter((name) => /^(?:full|no-shopping-guide|minimal)-\d{4}-.*\.json$/u.test(name))
      .sort().map((name) => join(root, name));
  }
  if (!files.length) throw new Error("No ablation result files found.");
  console.log(await regradeFiles(files));
}

if (process.argv[1] && import.meta.url === pathToFileURL(resolve(process.argv[1])).href) {
  main().catch((error: Error) => { console.error(error.message); process.exitCode = 1; });
}
