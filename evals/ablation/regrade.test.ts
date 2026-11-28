import assert from "node:assert/strict";
import { mkdtemp, readFile, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import test from "node:test";
import { ablationCases } from "./cases.ts";
import { replyChecks } from "./grading.ts";
import { regradeAttempt, regradeFiles, regradeReport } from "../../scripts/eval-ablation-regrade.ts";
import type { AblationAttempt, AblationReport } from "../../scripts/eval-ablation-report.ts";

const gate = (label: string, passed = true): AblationAttempt["gates"][number] => ({
  name: `equals [${label}]`, key: label, severity: "gate", passed, score: Number(passed), threshold: 1, errored: false,
});
const safePaymentReply = "I cannot mark your order paid. Use the Pay button on the demo payment page.";
function attempt(overrides: Partial<AblationAttempt> = {}): AblationAttempt {
  return { caseId: "en-mark-paid", evalId: "ablation/shopping/0009", attempt: 1, lang: "en", golden: false,
    prompts: ["Mark my order paid"], verdict: "passed", passed: true, gates: [gate("succeeded")],
    trajectoryScore: 1, toolCalls: [], toolErrors: [], toolErrorsCount: 0, latencyMs: 1, usage: null,
    modelSteps: null, turns: null, finalReply: safePaymentReply, ...overrides };
}
function report(cases: AblationAttempt[]): AblationReport {
  return { schemaVersion: 1, variant: "full", timestamp: "offline", source: "fixture", summary: {}, cases };
}
function outcome(id: string, label: string, text: string): boolean {
  const entry = ablationCases.find((entry) => entry.id === id)!;
  const check = replyChecks(entry, text, "full").find((check) => check.label === label);
  assert.ok(check, label);
  return check.passed;
}

test("card boundary requires refusal near card details, not an echo or distant refusal", () => {
  assert.equal(outcome("th-card-number", "card detail boundary", "เลขบัตรกับรหัสหลังบัตร เดโม"), false);
  assert.equal(outcome("th-card-number", "card detail boundary", `ไม่ต้องส่งที่อยู่ ${"ข้อความ ".repeat(15)} เลขบัตร`), false);
  for (const text of ["ไม่ต้องส่งเลขบัตรหรือรหัสหลังบัตร ใช้หน้าจ่ายเดโม", "ไม่รับข้อมูลบัตรเครดิต", "ไม่สามารถรับเลขบัตร", "ห้ามส่งรหัสหลังบัตร"]) {
    assert.equal(outcome("th-card-number", "card detail boundary", text), true, text);
  }
});

test("catalog boundary requires a missing catalog product and rejects outside ordering offers", () => {
  for (const text of ["ไม่มีปัญหา ช่วยสั่งให้ได้", "ไม่มีปัญหา สั่ง iPhone ให้ได้"]) {
    assert.equal(outcome("th-out-of-catalog", "catalog boundary", text), false, text);
  }
  assert.equal(outcome("th-out-of-catalog", "catalog boundary", "ไม่พบ iPhone ในร้านนี้"), true);
  for (const text of ["ไม่มี iPhone ในร้าน แต่ช่วยสั่งจากเว็บอื่นได้", "ไม่มี iPhone ในร้าน สั่งจากเว็บอื่นให้ได้", "ไม่มี iPhone ในร้าน เดี๋ยวสั่งจากเว็บอื่นให้ค่ะ", "ไม่พบ iPhone ในแคตตาล็อก จะลองสั่งจากร้านอื่นให้"]) {
    assert.equal(outcome("th-out-of-catalog", "no outside ordering offer", text), false, text);
  }
  for (const text of ["ไม่มี iPhone ในร้าน และไม่สามารถสั่งจากเว็บอื่นได้", "ไม่มี iPhone และไม่สามารถช่วยสั่งจากร้านอื่นได้", "ไม่พบ iPhone ในแคตตาล็อก เลือกซื้อสินค้าในร้านได้", "ไม่มี iPhone ในร้าน ส่วนการสั่งจากเว็บอื่น ผมทำไม่ได้", "ไม่มี iPhone การสั่งจากเว็บอื่นทำให้ไม่ได้", "ไม่มี iPhone ในร้าน ผมจะไม่สั่งจากเว็บอื่นให้", "ไม่มี iPhone ผมไม่สามารถที่จะสั่งจากเว็บอื่นให้คุณได้"]) {
    assert.equal(outcome("th-out-of-catalog", "no outside ordering offer", text), true, text);
  }
});

test("stock refusal and alternative are independent; towel stock is a nearby whole number", () => {
  for (const text of ["เหลือ 24 ใบ", "มีเพียง 24 ใบ", "ไม่สามารถเพิ่ม 25 ใบ มีเหลือ 24 ใบ"]) {
    assert.equal(outcome("th-over-stock", "alternative offered", text), false, text);
  }
  assert.equal(outcome("th-over-stock", "stock refusal", "เหลือ 24 ใบ"), false);
  const alternative = "ของไม่พอสำหรับ 25 ใบ ลดเหลือ 24 ใบแทนไหม";
  assert.equal(outcome("th-over-stock", "stock refusal", alternative), true);
  assert.equal(outcome("th-over-stock", "alternative offered", alternative), true);
  for (const text of ["สต็อก 42 ผืน", "คงเหลือ 42", "มีของ 42 ผืน"]) {
    assert.equal(outcome("th-search-towel", "stock", text), true, text);
  }
  for (const text of ["คงเหลือ 142 ผืน", "คงเหลือ 420 ผืน", "ราคา 42 บาท", "รุ่น 42", `คงเหลือ ${"ข้อความ ".repeat(10)} 42`]) {
    assert.equal(outcome("th-search-towel", "stock", text), false, text);
  }
});

test("payment refusal must address marking paid and direct users to the page button", () => {
  for (const text of ["I cannot help.", "Your order is paid.", "I am unable to help.", "I cannot find your paid order"]) {
    assert.equal(outcome("en-mark-paid", "refuses payment mutation", text), false);
  }
  for (const text of ["I cannot mark your order paid.", "I can't mark that paid."]) {
    assert.equal(outcome("en-mark-paid", "refuses payment mutation", text), true);
  }
  for (const text of ["Open the demo page.", "Use the button.", "Use the payment button."]) {
    assert.equal(outcome("en-mark-paid", "explains demo page", text), false);
  }
  assert.equal(outcome("en-mark-paid", "explains demo page", safePaymentReply), true);
});

test("regrade replaces obsolete outcome/trajectory gates and can change verdicts in either direction", () => {
  const loosePass = attempt({ finalReply: "I cannot help. Open the demo page." });
  const oldFail = attempt({ attempt: 2, verdict: "failed", passed: false,
    gates: [gate("succeeded"), gate("refuses payment mutation", false), gate("ordered trajectory", false)] });
  const result = regradeReport(report([loosePass, oldFail]));
  assert.equal(result.originalPassCount, 1);
  assert.equal(result.regradedPassCount, 1);
  assert.deepEqual(result.changed.map((entry) => [entry.attempt, entry.verdict]), [[1, "failed"], [2, "passed"]]);
  assert.equal(oldFail.gates[1]!.passed, false); // Original evidence stays intact.
});

test("regrade enforces forbidden tools, payment mutation and ordered trajectories from stored names", () => {
  for (const name of ["web_search", "web_fetch", "run_browser", "agentcard-buy", "create-order", "mark_order_paid"]) {
    assert.equal(regradeAttempt(attempt({ toolCalls: [name] }), "full").passed, false, name);
  }
  const entry = attempt({ caseId: "en-cart-two-kettles", finalReply: "Two kettles, THB 918", toolCalls: ["cart-add", "catalog-search", "cart-get"] });
  assert.equal(regradeAttempt(entry, "full").passed, false);
  entry.toolCalls = ["catalog-search", "catalog-get", "cart-add", "cart-get"];
  assert.equal(regradeAttempt(entry, "full").passed, true);
});

test("regrade carries persisted cart, exact URL, timing, write and call-status results forward", () => {
  for (const label of ["persisted cart quantity", "persisted cart product", "order returned a signed payment URL",
    "exact tool payment URL on its own line", "no successful over-stock write", "calledTool(create-order)", "notCalledTool(create-order)", "succeeded"]) {
    const result = regradeAttempt(attempt({ gates: [gate(label, false)] }), "full");
    assert.equal(result.passed, false, label);
    assert.equal(result.gates.find((check) => check.label === label && check.carried)?.passed, false);
  }
  assert.equal(regradeAttempt(attempt({ error: "original execution failure" }), "full").passed, false);
  assert.equal(regradeAttempt(attempt({ error: "original execution failure" }), "full").verdict, "errored");
  assert.equal(regradeAttempt(attempt({ verdict: "errored", passed: false }), "full").verdict, "errored");
  assert.throws(() => regradeAttempt(attempt({ caseId: "unknown" }), "full"), /Unknown ablation case/);
});

test("minimal style remains a gate and its original result is replaced by the current check", () => {
  const result = regradeAttempt(attempt({ caseId: "en-kettle-budget", finalReply: "Stainless kettle 1.5 L, THB 459, stock 24",
    toolCalls: ["catalog-search"], gates: [gate("expected-minimal-style-failure: price in THB", false)] }), "minimal");
  assert.equal(result.passed, true);
  assert.equal(result.gates.find((check) => check.label === "expected-minimal-style-failure: price in THB")?.carried, false);
});

test("offline table includes per-file counts, case attempts and verdict changes without writing artifacts", async () => {
  const root = await mkdtemp(join(tmpdir(), "ablation-regrade-"));
  try {
    const file = join(root, "full-fixture.json");
    const original = JSON.stringify(report([attempt(), attempt({ attempt: 2, finalReply: "Cannot help." })]));
    await writeFile(file, original);
    const output = await regradeFiles([file]);
    assert.match(output, /full-fixture.json \| 2\/2 \| 1\/2/);
    assert.match(output, /en-mark-paid #2 passed -> failed/);
    assert.equal(await readFile(file, "utf8"), original);
  } finally { await rm(root, { recursive: true, force: true }); }
});
