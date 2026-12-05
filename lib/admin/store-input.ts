import { z } from "zod";

const id = z.string().trim().min(1).max(200);
const baht = z.number().finite().min(1).max(100_000).refine((n) => Math.abs(n * 100 - Math.round(n * 100)) < 0.00001);
const copy = (max: number) => z.string().min(1).max(max);
export const productSnapshotSchema = z.strictObject({
  id, nameTh: copy(160), nameEn: copy(160), descriptionTh: copy(2000), descriptionEn: copy(2000),
  priceThb: z.number().finite().positive(), compareAtPriceThb: z.number().finite().positive().nullable(),
  stock: z.number().int().nonnegative(),
});
export type ProductSnapshot = z.infer<typeof productSnapshotSchema>;
const plainCopy = (max: number) => copy(max).transform((value, ctx) => {
  try { return plainProductText(value, max); }
  catch (error) {
    ctx.addIssue({ code: "custom", message: error instanceof Error ? error.message : "ข้อความไม่ถูกต้อง / Invalid copy" });
    return z.NEVER;
  }
});
const productExpected = { productId: id, expected: productSnapshotSchema };
const expectedProducts = z.array(productSnapshotSchema).min(1).max(100);
export const operationSchemas = {
  "owner-set-price": z.strictObject({ ...productExpected, priceThb: baht }),
  "owner-set-stock": z.strictObject({ ...productExpected, mode: z.enum(["set", "adjust"]), quantity: z.number().int().min(-10_000).max(10_000) }),
  "owner-edit-product-copy": z.strictObject({ ...productExpected, field: z.enum(["nameTh", "nameEn", "descriptionTh", "descriptionEn"]), text: plainCopy(2000) }).superRefine((input, ctx) => {
    if (input.field.startsWith("name") && input.text.length > 160) ctx.addIssue({ code: "custom", path: ["text"], message: "ชื่อต้องไม่เกิน 160 ตัวอักษร / Name is too long" });
  }),
  "owner-update-order": z.strictObject({ orderId: id, expectedStatus: z.enum(["new", "paid"]), action: z.enum(["fulfil", "cancel"]) }),
  "owner-create-discount": z.strictObject({ scope: z.enum(["product", "category"]), target: id, percentOff: z.number().int().min(1).max(70), labelTh: plainCopy(120), labelEn: plainCopy(120), expectedProducts }),
  "owner-end-discount": z.strictObject({ discountId: id, expectedProducts }),
};
export type OperationName = keyof typeof operationSchemas;
export type OperationInputs = { [K in OperationName]: z.infer<(typeof operationSchemas)[K]> };
export function plainProductText(text: string, max: number) {
  const clean = text.replace(/<[^>]*>/g, "").replace(/[\p{Cc}\p{Cf}\p{Zl}\p{Zp}]/gu, " ").trim();
  if (!clean || clean.length > max) throw new Error("ข้อความต้องยาวตามกำหนด / Invalid text length");
  if (/[–—]/u.test(clean) || /ยกระดับ|ขับเคลื่อน|ปลดล็อก|ครบวงจร|ไร้รอยต่อ|ตอบโจทย์|ทรงพลัง|มิติใหม่|หัวใจสำคัญ|กุญแจสำคัญ|เจ็บ/u.test(clean)) {
    throw new Error("กรุณาใช้คำธรรมดา / Please use plain words");
  }
  return clean;
}
