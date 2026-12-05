import { z } from "zod";
import { bahtToSatang, formatThb } from "../catalog/money.ts";
import { orderReference } from "../storefront/order-reference.ts";
import type { Locale } from "../i18n/locale.ts";
import { productSnapshotSchema } from "./store-input.ts";

const namedProduct = z.object({ nameTh: z.string().min(1), nameEn: z.string().optional() });
const productName = (product: z.infer<typeof namedProduct>, locale: Locale) =>
  locale === "en" && product.nameEn ? product.nameEn : product.nameTh;
const actionInput = z.object({
  orderId: z.string().optional(),
  expected: namedProduct.optional(),
  expectedProducts: z.array(namedProduct).optional(),
});

export function auditTargetLabel(action: { targetType: string; targetId: string; before: unknown; input: unknown; }, locale: Locale = "th") {
  const order = locale === "en" ? "Order" : "ออเดอร์";
  const wrapped = z.object({ toolInput: z.unknown() }).safeParse(action.input);
  const input = actionInput.safeParse(wrapped.success && wrapped.data.toolInput !== undefined ? wrapped.data.toolInput : action.input);
  if (input.success && input.data.orderId) return `${order} ${orderReference(input.data.orderId)}`;
  if (action.targetType === "order") return `${order} ${orderReference(action.targetId)}`;
  const before = namedProduct.safeParse(action.before);
  if (before.success) return productName(before.data, locale);
  const products = z.array(namedProduct).safeParse(action.before);
  const names = products.success && products.data.length ? products.data : input.success
    ? input.data.expectedProducts ?? (input.data.expected ? [input.data.expected] : []) : [];
  return names.length ? names.map((p) => productName(p, locale)).join(", ") : `${locale === "en" ? "Item" : "รายการ"} ${action.targetId}`;
}

const orderStatusTh: Record<string, string> = {
  new: "รอชำระ",
  paid: "ชำระแล้ว",
  fulfilled: "จัดส่งแล้ว (ทดลอง)",
  cancelled: "ยกเลิกแล้ว",
};
const orderStatusEn: Record<string, string> = {
  new: "Awaiting payment",
  paid: "Paid",
  fulfilled: "Fulfilled (demo)",
  cancelled: "Cancelled",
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

export function auditChangeSummary(action: { before: unknown; after: unknown }, locale: Locale = "th") {
  const en = locale === "en";
  const parts = productPairs(action.before, action.after).flatMap(({ before, after }) => {
    const changes: string[] = [];
    if (before.priceThb !== after.priceThb) {
      changes.push(en ? `price ${formatThb(bahtToSatang(before.priceThb))} to ${formatThb(bahtToSatang(after.priceThb))}` : `${formatThb(bahtToSatang(before.priceThb))} เป็น ${formatThb(bahtToSatang(after.priceThb))}`);
    }
    if (before.stock !== after.stock) changes.push(en ? `stock ${before.stock} to ${after.stock} units` : `${before.stock} ชิ้น เป็น ${after.stock} ชิ้น`);
    if (
      before.nameTh !== after.nameTh ||
      before.nameEn !== after.nameEn ||
      before.descriptionTh !== after.descriptionTh ||
      before.descriptionEn !== after.descriptionEn
    ) {
      changes.push(en ? "product copy updated" : "ข้อความสินค้า");
    }
    return changes.map((change) => `${en ? `${after.nameEn}:` : `${after.nameTh} จาก`} ${change}`);
  });
  if (parts.length > 3) return `${parts.slice(0, 3).join(", ")} ${en ? `and ${parts.length - 3} more` : `และอีก ${parts.length - 3} รายการ`}`;
  if (parts.length) return parts.join(", ");
  const statusSchema = z.object({ status: z.string() });
  const beforeStatus = statusSchema.safeParse(action.before);
  const afterStatus = statusSchema.safeParse(action.after);
  if (beforeStatus.success && afterStatus.success && beforeStatus.data.status !== afterStatus.data.status) {
    const names = en ? orderStatusEn : orderStatusTh;
    const [from, to] = [names[beforeStatus.data.status] ?? beforeStatus.data.status, names[afterStatus.data.status] ?? afterStatus.data.status];
    return en ? `From ${from} to ${to}` : `จาก ${from} เป็น ${to}`;
  }
  return null;
}
