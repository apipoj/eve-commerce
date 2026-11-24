// The model id comes from getGatewayModel. Live turns require
// AI_GATEWAY_API_KEY in the environment, or Vercel AI Gateway OIDC.
// Typecheck and the /chat UI work without a key.
import { defineAgent, defineDynamic } from "eve";
import { getGatewayModel } from "@/lib/shoppers/model";
import { scopeFromPrincipal } from "@/agent/lib/principal-scope";

export default defineAgent({
  defaultTools: false,
  model: defineDynamic(async (ctx) => {
    const { current, initiator } = ctx.session.auth;
    const caller = current ?? initiator;
    if (caller?.principalType !== "user") throw new Error("An authenticated user is required.");
    if (initiator && caller.principalId !== initiator.principalId) {
      throw new Error("The authenticated user does not own this conversation.");
    }
    return getGatewayModel(scopeFromPrincipal(caller));
  }),
  reasoning: "low",
  compaction: { threshold: 0.7 },
});
