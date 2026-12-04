import { operationSchemas, type OperationInputs, type OperationName, type ProductSnapshot } from "./store-input.ts";

export const ownerToolLabels: Record<OperationName, string> = {
  "owner-set-price": "เปลี่ยนราคา / Change price",
  "owner-set-stock": "เปลี่ยนจำนวนสินค้า / Change stock",
  "owner-edit-product-copy": "แก้ข้อความสินค้า / Edit product copy",
  "owner-update-order": "เปลี่ยนสถานะออเดอร์ / Update order",
  "owner-create-discount": "สร้างส่วนลด / Create discount",
  "owner-end-discount": "จบส่วนลด / End discount",
};
const fieldLabels = { nameTh: "ชื่อไทย", nameEn: "ชื่ออังกฤษ", descriptionTh: "รายละเอียดไทย", descriptionEn: "รายละเอียดอังกฤษ" };
export type ApprovalChange = { label: string; before: string; after: string; };
export function approvalChanges(name: string, raw: unknown): ApprovalChange[] {
  if (!(name in operationSchemas)) return [];
  const parsed = operationSchemas[name as OperationName].safeParse(raw);
  if (!parsed.success) return [];
  const input = parsed.data;
  if ("priceThb" in input) return [{ label: input.expected.nameTh, before: `฿${input.expected.priceThb}`, after: `฿${input.priceThb}` }];
  if ("mode" in input) return [{ label: `${input.expected.nameTh} (ชิ้น)`, before: String(input.expected.stock), after: String(input.mode === "set" ? input.quantity : input.expected.stock + input.quantity) }];
  if ("field" in input) return [{ label: `${input.expected.nameTh}: ${fieldLabels[input.field]}`, before: input.expected[input.field], after: input.text }];
  if ("action" in input) return [{ label: "สถานะออเดอร์", before: input.expectedStatus === "paid" ? "ชำระแล้ว" : "รอชำระ", after: input.action === "fulfil" ? "จัดส่งแล้ว (ทดลอง)" : "ยกเลิกและคืนสต็อก" }];
  const priceRow = (p: ProductSnapshot, after: number) => ({ label: p.nameTh, before: `฿${p.priceThb}`, after: `฿${after}` });
  if ("percentOff" in input) return input.expectedProducts.map((p) => priceRow(p, Math.round(p.priceThb * (100 - input.percentOff)) / 100));
  return input.expectedProducts.map((p) => priceRow(p, p.compareAtPriceThb ?? p.priceThb));
}
export function ownerApprovalPrompt<K extends OperationName>(name: K, input: OperationInputs[K]) {
  const rows = approvalChanges(name, input);
  return `ยืนยัน${ownerToolLabels[name].split(" / ")[0]}: ${rows.map((r) => `${r.label} จาก ${r.before} เป็น ${r.after}`).join("; ")} หรือไม่? / Approve this demo store change?`;
}
