import { ownerActor, type Principal } from "./identity.ts";
import { STALE_MESSAGE } from "./store-ops.ts";

export async function ownerApprovalPolicy(
  auth: { current?: Principal; initiator?: Principal; },
  check: (actorId: string) => Promise<unknown>,
) {
  const actor = ownerActor(auth);
  if (!actor) return { type: "denied" as const, reason: "สำหรับเจ้าของร้านที่เริ่มแชทนี้เท่านั้น / Only the initiating owner may change the store" };
  try { await check(actor); } catch (error) {
    return { type: "denied" as const, reason: error instanceof Error ? error.message : STALE_MESSAGE };
  }
  return "user-approval" as const;
}
