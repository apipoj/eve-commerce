import { z } from "zod";
import { bahtToSatang, formatThb } from "../catalog/money.ts";
import { orderReference } from "../storefront/order-reference.ts";
import { productSnapshotSchema } from "./store-input.ts";

const namedProduct = z.object({ nameTh: z.string().min(1) });
const actionInput = z.object({
  orderId: z.string().optional(),
  expected: namedProduct.optional(),
  expectedProducts: z.array(namedProduct).optional(),
});

export function auditTargetLabel(action: { targetType: string; targetId: string; before: unknown; input: unknown; }) {
  const wrapped = z.object({ toolInput: z.unknown() }).safeParse(action.input);
  const input = actionInput.safeParse(wrapped.success && wrapped.data.toolInput !== undefined ? wrapped.data.toolInput : action.input);
  if (input.success && input.data.orderId) return `ออเดอร์ ${orderReference(input.data.orderId)}`;
  if (action.targetType === "order") return `ออเดอร์ ${orderReference(action.targetId)}`;
  const before = namedProduct.safeParse(action.before);
  if (before.success) return before.data.nameTh;
  const products = z.array(namedProduct).safeParse(action.before);
  const names = products.success && products.data.length ? products.data : input.success
    ? input.data.expectedProducts ?? (input.data.expected ? [input.data.expected] : []) : [];
  return names.length ? names.map((p) => p.nameTh).join(", ") : `รายการ ${action.targetId}`;
}

const orderStatusTh: Record<string, string> = {
  new: "รอชำระ",
  paid: "ชำระแล้ว",
  fulfilled: "จัดส่งแล้ว (ทดลอง)",
  cancelled: "ยกเลิกแล้ว",
};

function productPairs(before: unknown, after: unknown) {
  const oneBefore = productSnapshotSchema.safeParse(before);
  const oneAfter = productSnapshotSchema.safeParse(after);
  if (oneBefore.success && oneAfter.success) return [{ before: oneBefore.data, after: oneAfter.data }];
  const manyBefore = z.array(productSnapshotSchema).safeParse(before);
  const manyAfter = z.array(productSnapshotSchema).safeParse(after);
  if (!manyBefore.success || !manyAfter.success) return [];
  return manyBefore.data.flatMap((left) => {
    const right = manyAfter.data.find((item) => item.id === left.id);
    return right ? [{ before: left, after: right }] : [];
  });
}

export function auditChangeSummary(action: { before: unknown; after: unknown }) {
  const parts = productPairs(action.before, action.after).flatMap(({ before, after }) => {
    const changes: string[] = [];
    if (before.priceThb !== after.priceThb) {
      changes.push(`${formatThb(bahtToSatang(before.priceThb))} เป็น ${formatThb(bahtToSatang(after.priceThb))}`);
    }
    if (before.stock !== after.stock) changes.push(`${before.stock} ชิ้น เป็น ${after.stock} ชิ้น`);
    if (
      before.nameTh !== after.nameTh ||
      before.nameEn !== after.nameEn ||
      before.descriptionTh !== after.descriptionTh ||
      before.descriptionEn !== after.descriptionEn
    ) {
      changes.push("ข้อความสินค้า");
    }
    return changes.map((change) => `${after.nameTh} จาก ${change}`);
  });
  if (parts.length > 3) return `${parts.slice(0, 3).join(", ")} และอีก ${parts.length - 3} รายการ`;
  if (parts.length) return parts.join(", ");
  const statusSchema = z.object({ status: z.string() });
  const beforeStatus = statusSchema.safeParse(action.before);
  const afterStatus = statusSchema.safeParse(action.after);
  if (beforeStatus.success && afterStatus.success && beforeStatus.data.status !== afterStatus.data.status) {
    return `จาก ${orderStatusTh[beforeStatus.data.status] ?? beforeStatus.data.status} เป็น ${orderStatusTh[afterStatus.data.status] ?? afterStatus.data.status}`;
  }
  return null;
}
