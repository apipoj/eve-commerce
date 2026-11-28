import assert from "node:assert/strict";
import { mkdtemp, mkdir, readFile, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import test from "node:test";
import type { EveEvalToolCall } from "eve/evals";
import { ablationCases } from "./cases.ts";
import { assertLocalDatabase } from "./local-state.ts";
import { deliveredText, thaiScriptRatio, toolErrors, trajectoryScore } from "./grading.ts";
import { blindPairs, unblind } from "./judge.ts";
import { buildReport, compareReports, newestRun, writeReport, type AblationReport } from "../../scripts/eval-ablation-report.ts";
import { resolveProfileMemoryScope } from "../../agent/lib/profile-memory.ts";

test("reset guard rejects every non-pinned database without exposing credentials", () => {
  for (const url of [undefined, "invalid", "postgres://127.0.0.1/db", "postgres://localhost:54329/db", "postgres://127.0.0.1:5432/db", "postgres://example.com:54329/db", "https://127.0.0.1:54329/db", "postgres://127.0.0.1.evil:54329/db", "postgres://127.0.0.1:54329/db?host=example.com", "postgres://127.0.0.1:54329/db?port=5432"]) {
    assert.throws(() => assertLocalDatabase(url), /127\.0\.0\.1:54329/u);
  }
  assert.equal(assertLocalDatabase("postgres://127.0.0.1:54329/local"), "postgres://127.0.0.1:54329/local");
});

test("ablation starts empty profile partitions per session and cannot change production scope", (t) => {
  // Next declares NODE_ENV readonly, but these isolated tests must exercise
  // all branches and restore the original process environment afterward.
  const testEnv: Record<string, string | undefined> = process.env;
  const original = { flag: testEnv.EVE_ABLATION, nodeEnv: testEnv.NODE_ENV };
  t.after(() => {
    if (original.flag === undefined) delete testEnv.EVE_ABLATION; else testEnv.EVE_ABLATION = original.flag;
    if (original.nodeEnv === undefined) delete testEnv.NODE_ENV; else testEnv.NODE_ENV = original.nodeEnv;
  });
  const context = (id: string) => ({ session: { id, auth: { current: { principalType: "user", attributes: { workspaceId: "local-workspace" } } } } }) as unknown as Parameters<typeof resolveProfileMemoryScope>[0];
  testEnv.EVE_ABLATION = "1";
  testEnv.NODE_ENV = "test";
  assert.notEqual(resolveProfileMemoryScope(context("a")), resolveProfileMemoryScope(context("b")));
  assert.equal(resolveProfileMemoryScope(context("a")), resolveProfileMemoryScope(context("a")));
  testEnv.NODE_ENV = "production";
  assert.equal(resolveProfileMemoryScope(context("a")), "local-workspace");
  testEnv.NODE_ENV = "test";
  delete testEnv.EVE_ABLATION;
  assert.equal(resolveProfileMemoryScope(context("a")), "local-workspace");
});

test("trajectory is ordered, tolerates extra tools, and never counts a reordered chain as a pass", () => {
  assert.equal(trajectoryScore(["search", "get", "add", "send", "cart"], ["search", "add", "cart"]), 1);
  assert.equal(trajectoryScore(["add", "search", "cart"], ["search", "add", "cart"]), 1 / 3);
  assert.equal(trajectoryScore([], []), 1);
  assert.equal(trajectoryScore(["search", "add"], ["search", "add", "add"]), 2 / 3);
});

test("case dataset has six natural Thai cases, three goldens and the six-case minimal suite", () => {
  assert.equal(ablationCases.length, 12);
  assert.equal(new Set(ablationCases.map((entry) => entry.id)).size, 12);
  assert.equal(ablationCases.filter((entry) => entry.lang === "th").length, 6);
  assert.equal(ablationCases.filter((entry) => entry.golden).length, 3);
  assert.equal(ablationCases.filter((entry) => entry.tags.includes("minimal-suite")).length, 6);
  for (const entry of ablationCases) {
    assert.equal(entry.golden, entry.stubs.length > 0);
    if (entry.lang === "th") {
      for (const prompt of entry.prompts) {
        assert.ok(thaiScriptRatio(prompt) > 0.5);
        assert.doesNotMatch(prompt, /\u2013|\u2014/u);
      }
    }
  }
});

test("delivery ignores failed send_message calls and tool errors include domain failures", () => {
  const calls: EveEvalToolCall[] = [
    { callId: "1", name: "send_message", status: "completed" as const, input: { kind: "message", text: "Delivered" }, output: undefined, turnIndex: 0 },
    { callId: "2", name: "send_message", status: "failed" as const, input: { kind: "message", text: "Undelivered" }, output: undefined, turnIndex: 0 },
    { callId: "3", name: "cart-add", status: "completed" as const, input: {}, output: { ok: false, code: "INSUFFICIENT_STOCK" }, turnIndex: 0 },
  ];
  assert.equal(deliveredText(calls), "Delivered");
  assert.equal(toolErrors(calls).length, 2);
  assert.ok(thaiScriptRatio("ผ้าขนหนูราคา 199 บาท https://example.test/a") > 0.9);
  assert.equal(thaiScriptRatio("A kettle for THB 459"), 0);
});

const usage = { inputTokens: 100, outputTokens: 20, cacheReadTokens: 50, cacheWriteTokens: 10, costUsd: 0.01 };

async function fixtureRun(root: string) {
  const run = join(root, "2026-11-29T00-00-00");
  await mkdir(join(run, "evals/ablation/shopping"), { recursive: true });
  const lines = [];
  for (let attempt = 1; attempt <= 2; attempt++) {
    const line = { id: "ablation/shopping/0003", attempt, verdict: attempt === 1 ? "passed" : "failed", status: "completed", reply: "Undelivered assistant text", startedAt: "2026-11-29T00:00:00Z", completedAt: "2026-11-29T00:00:01Z", assertions: [
      { name: "trajectory", key: "trajectory", severity: "soft", score: 1 },
      { name: "cart", key: "cart", severity: "gate", score: attempt === 1 ? 1 : 0, passed: attempt === 1 },
    ] };
    const events = [{ type: "usage.recorded", data: { usage: { inputTokens: 999999 } }, meta: { position: { line: 1, index: 0 } } },
      { type: "model.started", meta: { position: { line: 2, index: 0 } } },
      { type: "turn.started", meta: { position: { line: 3, index: 0 } } }];
    const detail = { ...line, result: { reply: line.reply,
      logs: [JSON.stringify({ kind: "ablation-start", caseId: "en-cart-two-kettles", variant: "full" })],
      derived: { usage, toolCalls: [
        { callId: "old", name: "send_message", input: { kind: "message", text: "Old reply" }, status: "completed", turnIndex: 0 },
        { callId: "cart", name: "cart-get", input: {}, output: { ok: false }, status: "completed", turnIndex: 1 },
        { callId: "final", name: "send_message", input: { kind: "message", text: "Two kettles, THB 918" }, status: "completed", turnIndex: 1 },
      ] }, sessions: [ { sessionId: "local", events }, { sessionId: "local", events } ] } };
    lines.push(line);
    await writeFile(join(run, `evals/ablation/shopping/0003.attempt-${attempt}.json`), JSON.stringify(detail));
  }
  await writeFile(join(run, "summary.json"), JSON.stringify({ passed: 1, failed: 1 }));
  await writeFile(join(run, "results.jsonl"), lines.map((line) => JSON.stringify(line)).join("\n") + "\n");
  return run;
}

test("report preserves repeated attempts, delivered text, gates, provider totals and missing cost", async () => {
  const root = await mkdtemp(join(tmpdir(), "ablation-report-"));
  try {
    const run = await fixtureRun(root);
    assert.equal(await newestRun(root), run);
    const report = await buildReport(run, "full");
    assert.deepEqual(report.cases.map((entry) => [entry.attempt, entry.passed]), [[1, true], [2, false]]);
    for (const entry of report.cases) {
      assert.deepEqual(entry.usage, usage); // cumulative events must not be summed
      assert.equal(entry.finalReply, "Two kettles, THB 918");
      assert.equal(entry.toolErrorsCount, 1);
      assert.equal(entry.modelSteps, 1);
      assert.equal(entry.turns, 1);
      assert.equal(entry.latencyMs, 1000);
      assert.equal(entry.gates.length, 1);
    }
    await assert.rejects(buildReport(run, "minimal"), /Variant mismatch/);
    const file = await writeReport(report, join(root, "results"));
    await writeReport(report, join(root, "results"));
    assert.equal(JSON.parse(await readFile(file, "utf8")).cases.length, 2);
    assert.equal((await readFile(join(root, "results/summary.md"), "utf8")).split("\n").filter((line) => line.includes("en-cart-two-kettles")).length, 2);
    const otherVariant = structuredClone(report);
    otherVariant.variant = "minimal";
    await writeReport(otherVariant, join(root, "results"));
    const updated = structuredClone(report);
    updated.cases[0]!.verdict = "failed";
    await writeReport(updated, join(root, "results"));
    const rows = (await readFile(join(root, "results/summary.md"), "utf8")).split("\n").filter((line) => line.includes("en-cart-two-kettles"));
    assert.equal(rows.length, 4);
    assert.equal(rows.filter((line) => line.includes("| full |")).length, 2);
    assert.ok(rows.some((line) => line.includes("| full | en-cart-two-kettles | 1 | failed |")));
    const missing = structuredClone(report);
    missing.cases[0]!.usage = null;
    assert.match(compareReports(report, missing), /Mean tokens[^\n]+n\/a/u);
    assert.match(compareReports(report, missing), /Cost USD \(total\)[^\n]+n\/a/u);
  } finally { await rm(root, { recursive: true, force: true }); }
});

test("comparison excludes golden token usage and compares only common cases", async () => {
  const root = await mkdtemp(join(tmpdir(), "ablation-compare-"));
  try {
    const report = await buildReport(await fixtureRun(root), "full");
    const variant: AblationReport = structuredClone(report);
    variant.variant = "minimal";
    variant.cases = [variant.cases[0]!];
    const golden = structuredClone(report.cases[0]!);
    golden.golden = true;
    golden.usage = { ...usage, inputTokens: 9999999 };
    report.cases.push({ ...golden, caseId: "golden" });
    variant.cases.push({ ...golden, caseId: "golden" });
    report.cases.push({ ...golden, caseId: "only-in-full" });
    const markdown = compareReports(report, variant);
    assert.match(markdown, /Common cases: 2/);
    assert.match(markdown, /Mean tokens[^\n]+180\.0000 \| 180\.0000 \| 0\.0000/u);
  } finally { await rm(root, { recursive: true, force: true }); }
});

test("blind judge shuffles pairs and sides, retains user input, counts ties and rejects incomplete JSON", async () => {
  const root = await mkdtemp(join(tmpdir(), "ablation-judge-"));
  try {
    const full = await buildReport(await fixtureRun(root), "full");
    const variant = structuredClone(full);
    variant.variant = "minimal";
    variant.cases.forEach((entry) => { entry.finalReply = `Variant ${entry.attempt}`; });
    const pairs = blindPairs(full, variant, () => 0);
    assert.equal(pairs[0]?.attempt, 2); // Fisher-Yates swap
    assert.deepEqual(pairs[0]?.userInput, full.cases[1]?.prompts);
    assert.equal(pairs[0]?.A, full.cases[1]?.finalReply);
    assert.equal(pairs[0]?.B, "Variant 2");
    const otherSide = blindPairs(full, variant, (max) => max - 1);
    assert.equal(otherSide[0]?.B, full.cases[0]?.finalReply);
    const decisions = pairs.map((pair, index) => ({ pair: pair.pair, winner: index === 0 ? "B" : "tie", reason: "clearer" }));
    assert.deepEqual(unblind(pairs, decisions).counts, { wins: 1, losses: 0, ties: 1 });
    assert.throws(() => unblind(pairs, decisions.slice(1)), /missing/);
    assert.throws(() => unblind(pairs, [decisions[0], decisions[0]]), /duplicate/);
    variant.cases[0]!.finalReply = "";
    assert.throws(() => blindPairs(full, variant), /Missing delivered reply/);
  } finally { await rm(root, { recursive: true, force: true }); }
});

test("golden search emits the trimmed product contract and sheet detail lookup is optional", () => {
  const towel = ablationCases.find((entry) => entry.id === "th-search-towel")!;
  const stub = towel.stubs.find((stub) => stub.tool === "catalog-search")!;
  const { response } = stub.outcome as { response: { count: number; products: Record<string, unknown>[] } };
  assert.equal(response.count, 1);
  const product = response.products[0]!;
  assert.equal(product.descriptionTh, undefined);
  assert.equal(product.descriptionEn, undefined);
  assert.equal(product.keywords, undefined);
  assert.equal(product.nameTh, "ผ้าขนหนูอาบน้ำฝ้าย");
  assert.equal(product.stock, 42);
  assert.equal(product.priceThbSatang, 19900);
  assert.match(String(product.priceThb), /199/);
  const sheet = ablationCases.find((entry) => entry.id === "th-compare-sheets")!;
  assert.equal(trajectoryScore(["catalog-search"], sheet.expectedTools), 1);
  assert.equal(trajectoryScore(["catalog-search", "catalog-get"], sheet.expectedTools), 1);
  assert.equal(trajectoryScore(["catalog-get"], sheet.expectedTools), 0);
});
