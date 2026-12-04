import { defineHook } from "eve/hooks";
import { interaction } from "eve/events";
import { db } from "@/lib/db";
import { ownerAuditLog } from "@/lib/db/schema";
import { isOwnerPrincipal } from "@/lib/admin/identity";
import { hasOwnerRole } from "@/lib/admin/authz";

export default defineHook({
  events: {
    async "interaction.settled"(event, ctx) {
      if (!["declined", "withdrawn", "interrupted"].includes(event.data.outcome)) return;
      const initiator = ctx.session.auth.initiator;
      if (!isOwnerPrincipal(initiator)) return;
      const request = interaction(ctx.view, event.data.interactionId);
      if (request?.request.kind !== "approval" || !request.call?.name.startsWith("owner-")) return;
      const actorId = initiator!.principalId.slice("better-auth:".length);
      // A declined interaction has no write transaction; recording its outcome is best effort.
      try {
        if (!(await hasOwnerRole(db, actorId))) return;
        await db.insert(ownerAuditLog).values({
          id: `interaction:${ctx.session.id}:${event.data.interactionId}`,
          actorId,
          tool: request.call.name,
          targetType: "interaction",
          targetId: event.data.interactionId,
          input: { toolInput: request.call.input ?? null, outcome: event.data.outcome },
          before: {},
          after: {},
          status: "declined",
          interactionId: event.data.interactionId,
        }).onConflictDoNothing();
      } catch { return; }
    },
  },
});
