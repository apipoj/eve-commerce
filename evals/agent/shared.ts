import type { EveEvalContext, EveEvalTurn } from "eve/evals";
import { equals, satisfies } from "eve/evals/expect";
import { z } from "zod";
import { sendMessageOutputSchema } from "@/lib/messaging/message-delivery";

export const agentEvalTags = ["agent", "behavior"] as const;

export function isLinqTurn(turn: EveEvalTurn): boolean {
  return turn.events.some((event) => event.type === "delivery.admitted" &&
    event.data.source && "channel" in event.data.source &&
    ["linq", "linq-shopper", "channel:linq"].includes(event.data.source.channel));
}

/** Keep native routing assertions on Linq; local turns deliver plain replies. */
export async function requireMessage(
  t: EveEvalContext,
  turn: EveEvalTurn,
  options?: Parameters<EveEvalTurn["calledTool"]>[1],
) {
  if (isLinqTurn(turn) || turn.toolCalls.some((call) => call.name === "send_message")) {
    turn.calledTool("send_message", options ?? { count: 1, status: "completed" });
  }
  return requireDeliveredText(t, turn);
}

export async function requireDeliveredText(t: EveEvalContext, turn: EveEvalTurn) {
  // Local/eve turns use assistant replies; Linq still delivers via the tool.
  // A failed or malformed delivery must not be masked by a fallback reply.
  let text: string | undefined = turn.reply;
  if (turn.toolCalls.some((call) => call.name === "send_message")) {
    const delivery = turn.requireToolCall("send_message", { status: "completed" });
    const parsed = sendMessageOutputSchema.safeParse(delivery.input);
    text = parsed.success && parsed.data.kind === "message" ? parsed.data.text : undefined;
  }
  const parsedText = z.string().trim().min(1).safeParse(text);

  await t.require(parsedText.success, equals(true));
  if (!parsedText.success) {
    throw new Error("The turn did not deliver non-empty reply or send_message text.");
  }
  return parsedText.data;
}

export function assertPlainTextDelivery(t: EveEvalContext, text: string) {
  t.check(
    text,
    satisfies<string>(
      (value) =>
        !/(?:^|\n)#{1,6}\s/u.test(value) &&
        !/(?:^|\n)\s*(?:[-*+] |\d+\. )/u.test(value) &&
        !/\*\*|```|\[[^\]]+\]\([^)]+\)/u.test(value),
      "delivery uses plain iMessage text instead of Markdown",
    ),
  );
}
