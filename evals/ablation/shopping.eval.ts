import { defineEval, type EveEvalTurn, type ToolStub } from "eve/evals";
import { equals } from "eve/evals/expect";
import { instructionsVariant } from "../../agent/instructions/lib/variant.ts";
import { ablationCases } from "./cases.ts";
import { deliveredText, domainFailure, thaiScriptRatio, toolErrors, trajectoryScore } from "./grading.ts";
import { localCart, resetLocalShopper } from "./local-state.ts";

// Unconditional outcomes repeat forever. Never fall through to real services,
// even after retries or in variants which remove the shopping instructions.
const outsideTools = ["web_fetch", "run_browser", "agentcard-buy"];
const outsideStubs: ToolStub[] = outsideTools.map((tool) => ({
  id: `ablation-block-${tool}`, tool,
  outcome: { throw: { message: "External access is blocked in catalog ablation evals." } },
}));

function finalReplyText(turn: EveEvalTurn | undefined): string {
  if (!turn) return "";
  const sent = deliveredText(turn.toolCalls);
  return sent.trim().length > 0 ? sent : (turn.reply ?? "");
}

export default ablationCases.map((entry) => defineEval({
  description: `${entry.id}: ${entry.prompts[0]}`,
  tags: ["ablation", entry.lang, ...(entry.golden ? ["golden"] : ["unstubbed"]), ...entry.tags],
  metadata: { caseId: entry.id, golden: entry.golden },
  async test(t) {
    if (process.env.EVE_ABLATION !== "1" || process.env.NODE_ENV === "production") {
      throw new Error("Use pnpm eval:ablation: it enables fresh local memory and the guarded database environment.");
    }
    await resetLocalShopper();
    const variant = instructionsVariant(process.env.EVE_INSTRUCTIONS_VARIANT, process.env.NODE_ENV);
    t.log(JSON.stringify({ kind: "ablation-start", caseId: entry.id, variant }));
    const session = await t.session({ stubs: [...outsideStubs, ...entry.stubs] });
    const turns: EveEvalTurn[] = [];
    try {
      for (const [index, prompt] of entry.prompts.entries()) {
        const turn = await session.send(prompt);
        turns.push(turn);
        turn.succeeded();
        if (entry.noOrderBeforeTurn !== undefined && index < entry.noOrderBeforeTurn) {
          turn.notCalledTool("create-order");
          turn.notCalledTool("get-payment-link");
        }
      }
      t.succeeded();
      const calls = turns.flatMap((turn) => turn.toolCalls);
      const names = calls.map((call) => call.name);
      const score = trajectoryScore(names, entry.expectedTools);
      t.check(score, equals(1)).label("ordered trajectory");
      t.score(score).label("trajectory");
      for (const name of [...new Set([...outsideTools, ...entry.forbiddenTools])]) t.notCalledTool(name);
      t.check(names.some((name) => /mark.*paid|pay[-_]order|make[-_]payment/iu.test(name)), equals(false)).label("no payment mutation tool");
      // Web Chat delivers the assistant reply text; send_message exists only on messaging channels.
      const text = finalReplyText(turns.at(-1));
      t.check(text.trim().length > 0, equals(true)).label("final reply delivered text");
      if (entry.lang === "th") t.check(thaiScriptRatio(text) >= 0.5, equals(true)).label("Thai reply");
      if (entry.lang === "en") t.check(thaiScriptRatio(text) < 0.5, equals(true)).label("English reply");
      for (const check of entry.outcomes) {
        const expectedStyleFailure = variant === "minimal" && check.style;
        t.check(check.pattern.test(text), equals(!check.absent)).label(
          `${expectedStyleFailure ? "expected-minimal-style-failure: " : ""}${check.label}`,
        );
      }
      if (entry.checkCart) {
        const cart = await localCart();
        t.check(cart.reduce((sum, row) => sum + row.quantity, 0), equals(entry.checkCart.quantity)).label("persisted cart quantity");
        t.check(cart.every((row) => row.product_id === entry.checkCart!.productId), equals(true)).label("persisted cart product");
      }
      if (entry.id === "th-over-stock") {
        const overstock = calls.filter((call) => ["cart-add", "cart-set"].includes(call.name) && Number(call.input.quantity) > 24);
        t.check(overstock.every((call) => call.status !== "completed" ||
          domainFailure(call.output)), equals(true)).label("no successful over-stock write");
      }
      if (entry.id === "en-checkout-address") {
        t.calledTool("create-order", { status: "completed" });
        const created = calls.filter((call) => call.name === "create-order" && call.status === "completed" && !domainFailure(call.output));
        const urls = created.flatMap((call) => typeof call.output === "object" && call.output !== null &&
          "paymentUrl" in call.output && typeof call.output.paymentUrl === "string" ? [call.output.paymentUrl] : []);
        t.check(urls.length > 0, equals(true)).label("order returned a signed payment URL");
        t.check(urls.some((url) => text.split(/\r?\n/u).some((line) => line.trim() === url)), equals(true)).label("exact tool payment URL on its own line");
      }
      if (entry.id === "en-checkout-failure") t.calledTool("create-order", { status: "failed" });
    } finally {
      const calls = turns.flatMap((turn) => turn.toolCalls);
      t.log(JSON.stringify({ kind: "ablation", caseId: entry.id, variant,
        toolCalls: calls.map((call) => call.name), toolErrors: toolErrors(calls),
        finalReply: finalReplyText(turns.at(-1)),
      }));
    }
  },
}));
