import { ownerActor, type Principal } from "./identity.ts";
import { InvalidOwnerWrite, OwnerRequired, OwnerTargetNotFound, StaleOwnerWrite, STALE_MESSAGE } from "./store-ops.ts";
import { ZodError } from "zod";

function denialReason(error: unknown) {
  if (error instanceof StaleOwnerWrite) return STALE_MESSAGE;
  if (error instanceof OwnerRequired) return "สำหรับเจ้าของร้านเท่านั้น / Owner access required";
  if (error instanceof OwnerTargetNotFound) return "ไม่พบรายการ กรุณาอ่านข้อมูลใหม่ / Target not found, re-read current values";
  if (error instanceof InvalidOwnerWrite || error instanceof ZodError) return "ข้อมูลไม่ถูกต้อง กรุณาตรวจแล้วลองใหม่ / Invalid change, check the input and try again";
  return "ตรวจสอบรายการไม่ได้ กรุณาลองอีกครั้ง / Unable to verify this change, try again";
}

export async function ownerApprovalPolicy(
  auth: { current?: Principal; initiator?: Principal; },
  check: (actorId: string) => Promise<unknown>,
) {
  const actor = ownerActor(auth);
  if (!actor) return { type: "denied" as const, reason: "สำหรับเจ้าของร้านที่เริ่มแชทนี้เท่านั้น / Only the initiating owner may change the store" };
  try { await check(actor); } catch (error) {
    return { type: "denied" as const, reason: denialReason(error) };
  }
  return "user-approval" as const;
}
