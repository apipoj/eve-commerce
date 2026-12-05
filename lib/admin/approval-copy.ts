import { operationSchemas, type OperationInputs, type OperationName, type ProductSnapshot } from "./store-input.ts";
import { bahtToSatang, formatThb } from "../catalog/money.ts";
import { salePriceSatang } from "../catalog/pricing.ts";
import type { Locale } from "../i18n/locale.ts";

export const ownerToolLabels: Record<OperationName, string> = {
  "owner-set-price": "เปลี่ยนราคา / Change price",
  "owner-set-stock": "เปลี่ยนจำนวนสินค้า / Change stock",
  "owner-edit-product-copy": "แก้ข้อความสินค้า / Edit product copy",
  "owner-update-order": "เปลี่ยนสถานะออเดอร์ / Update order",
  "owner-create-discount": "สร้างส่วนลด / Create discount",
  "owner-end-discount": "จบส่วนลด / End discount",
};
const fieldLabels = { nameTh: "ชื่อไทย", nameEn: "ชื่ออังกฤษ", descriptionTh: "รายละเอียดไทย", descriptionEn: "รายละเอียดอังกฤษ" };
const fieldLabelsEn = { nameTh: "Thai name", nameEn: "English name", descriptionTh: "Thai description", descriptionEn: "English description" };

/** Tool label in one language; the stored labels read "Thai / English". */
export function ownerToolLabel(name: OperationName, locale: Locale = "th") {
  const [th, en] = ownerToolLabels[name].split(" / ");
  return locale === "en" ? en ?? th! : th!;
}
export type ApprovalChange = { label: string; before: string; after: string; };
export function approvalChanges(name: string, raw: unknown, locale: Locale = "th"): ApprovalChange[] {
  const en = locale === "en";
  if (!(name in operationSchemas)) return [];
  const parsed = operationSchemas[name as OperationName].safeParse(raw);
  if (!parsed.success) return [];
  const input = parsed.data;
  if ("priceThb" in input) return [{ label: en ? input.expected.nameEn : input.expected.nameTh, before: formatThb(bahtToSatang(input.expected.priceThb)), after: formatThb(bahtToSatang(input.priceThb)) }];
  if ("mode" in input) return [{ label: en ? `${input.expected.nameEn} (units)` : `${input.expected.nameTh} (ชิ้น)`, before: String(input.expected.stock), after: String(input.mode === "set" ? input.quantity : input.expected.stock + input.quantity) }];
  if ("field" in input) return [{ label: `${en ? input.expected.nameEn : input.expected.nameTh}: ${(en ? fieldLabelsEn : fieldLabels)[input.field]}`, before: input.expected[input.field], after: input.text }];
  if ("action" in input) return [{ label: en ? "Order status" : "สถานะออเดอร์", before: input.expectedStatus === "paid" ? (en ? "Paid" : "ชำระแล้ว") : (en ? "Awaiting payment" : "รอชำระ"), after: input.action === "fulfil" ? (en ? "Fulfilled (demo)" : "จัดส่งแล้ว (ทดลอง)") : (en ? "Cancelled, stock returned" : "ยกเลิกและคืนสต็อก") }];
  const priceRow = (p: ProductSnapshot, afterSatang: number) => ({ label: en ? p.nameEn : p.nameTh, before: formatThb(bahtToSatang(p.priceThb)), after: formatThb(afterSatang) });
  if ("percentOff" in input) return input.expectedProducts.map((p) => priceRow(p, salePriceSatang(bahtToSatang(p.priceThb), input.percentOff)));
  return input.expectedProducts.map((p) => priceRow(p, bahtToSatang(p.compareAtPriceThb ?? p.priceThb)));
}
export function ownerApprovalPrompt<K extends OperationName>(name: K, input: OperationInputs[K], locale: Locale = "th") {
  const rows = approvalChanges(name, input, locale);
  const change = locale === "en" ? (r: ApprovalChange) => `${r.label} from ${r.before} to ${r.after}` : (r: ApprovalChange) => `${r.label} จาก ${r.before} เป็น ${r.after}`;
  return `${ownerToolLabel(name, locale)}: ${rows.map(change).join(", ")}`;
}
