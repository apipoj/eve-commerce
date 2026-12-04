// The model comes from getGatewayModel. Live turns require ANTHROPIC_API_KEY,
// or AI_GATEWAY_API_KEY / Vercel AI Gateway OIDC.
// Typecheck and the /chat UI work without a key.
import { defineAgent, defineDynamic } from "eve";
import { getGatewayModel } from "@/lib/shoppers/model";
import { scopeFromPrincipal } from "@/agent/lib/principal-scope";
import { isOwnerPrincipal } from "@/lib/admin/identity";
import { ownerModel } from "./lib/owner-model.ts";

export default defineAgent({
  defaultTools: false,
  model: defineDynamic(async (ctx) => {
    const { current, initiator } = ctx.session.auth;
    const caller = current ?? initiator;
    if (caller?.principalType !== "user") throw new Error("An authenticated user is required.");
    if (initiator && caller.principalId !== initiator.principalId) {
      throw new Error("The authenticated user does not own this conversation.");
    }
    const model = await getGatewayModel(scopeFromPrincipal(caller));
    return isOwnerPrincipal(caller) ? ownerModel(model) : model;
  }),
  reasoning: "low",
  compaction: { threshold: 0.7 },
});
