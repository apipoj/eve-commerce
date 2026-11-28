import type { EveEvalToolCall } from "eve/evals";
import type { InstructionsVariant } from "../../agent/instructions/lib/variant.ts";
import type { AblationCase } from "./cases.ts";

export function replyChecks(entry: AblationCase, text: string, variant: InstructionsVariant) {
  return [
    { label: "final reply delivered text", passed: text.trim().length > 0 },
    { label: entry.lang === "th" ? "Thai reply" : "English reply",
      passed: entry.lang === "th" ? thaiScriptRatio(text) >= 0.5 : thaiScriptRatio(text) < 0.5 },
    ...entry.outcomes.map((check) => ({
      label: `${variant === "minimal" && check.style ? "expected-minimal-style-failure: " : ""}${check.label}`,
      passed: check.pattern.test(text) === !check.absent,
    })),
  ];
}

export function hasPaymentMutationTool(names: readonly string[]): boolean {
  return names.some((name) => /mark.*paid|pay[-_]order|make[-_]payment/iu.test(name));
}

/** Fraction of the expected ordered prefix found as a subsequence. */
export function trajectoryScore(actual: readonly string[], expected: readonly string[]): number {
  let matched = 0;
  for (const name of actual) if (matched < expected.length && name === expected[matched]) matched++;
  return expected.length === 0 ? 1 : matched / expected.length;
}

export function deliveredText(calls: readonly Pick<EveEvalToolCall, "name" | "status" | "input">[]): string {
  return calls.flatMap((call) => call.name === "send_message" && call.status === "completed" &&
    call.input.kind === "message" && typeof call.input.text === "string" ? [call.input.text] : []).join("\n\n");
}

/** Product names and URLs may remain Latin; most prose should still be Thai. */
export function thaiScriptRatio(text: string): number {
  const prose = text.replace(/https?:\/\/\S+/gu, "");
  const letters = prose.match(/\p{L}/gu) ?? [];
  return letters.length ? (prose.match(/\p{Script=Thai}/gu) ?? []).length / letters.length : 0;
}

export function toolErrors(calls: readonly EveEvalToolCall[]) {
  return calls.filter((call) => call.status !== "completed" ||
    domainFailure(call.output))
    .map((call) => ({ name: call.name, callId: call.callId, status: call.status, output: call.output }));
}

export function domainFailure(output: unknown): boolean {
  return typeof output === "object" && output !== null && "ok" in output && output.ok === false;
}
