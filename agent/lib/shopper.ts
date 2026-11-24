import type { ToolContext } from "eve/tools";

export function shopperIdFromContext(ctx: ToolContext) {
  const caller = ctx.session.auth.current ?? ctx.session.auth.initiator;
  if (caller?.principalType !== "user" || !caller.principalId) {
    throw new Error("A shopper identity is required.");
  }
  return caller.principalId;
}
