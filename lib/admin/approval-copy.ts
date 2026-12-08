import { z } from "zod";
import { operationSchemas, productSnapshotSchema, type OperationInputs, type OperationName, type ProductSnapshot } from "./store-input.ts";
import { bahtToSatang, formatThb } from "../catalog/money.ts";
import { salePriceSatang } from "../catalog/pricing.ts";
import { orderReference } from "../storefront/order-reference.ts";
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

export type ApprovalDiffRow = {
  target: string;
  field: string;
  before: string;
  after: string;
  delta?: string;
};

function formatPriceDelta(beforeSatang: number, afterSatang: number) {
  const diff = afterSatang - beforeSatang;
  if (diff === 0) return undefined;
  const sign = diff > 0 ? "+" : "-";
  const absFormatted = formatThb(Math.abs(diff));
  if (beforeSatang <= 0) return `${sign}${absFormatted}`;
  const pct = Math.round((Math.abs(diff) / beforeSatang) * 100);
  return `${sign}${absFormatted} (${sign}${pct}%)`;
}

function formatStockDelta(beforeStock: number, afterStock: number, locale: Locale) {
  const diff = afterStock - beforeStock;
  if (diff === 0) return undefined;
  const sign = diff > 0 ? "+" : "-";
  const unit = locale === "en" ? (Math.abs(diff) === 1 ? "unit" : "units") : "ชิ้น";
  return `${sign}${Math.abs(diff)} ${unit}`;
}

const authoritativeOutputSchema = z.object({
  applied: z.boolean(),
  before: z.unknown(),
  after: z.unknown(),
});

function authoritativePriceDeltaRow(before: ProductSnapshot, after: ProductSnapshot, field: string, locale: Locale): ApprovalDiffRow {
  const en = locale === "en";
  const beforeSatang = bahtToSatang(before.priceThb);
  const afterSatang = bahtToSatang(after.priceThb);
  return {
    target: en ? after.nameEn : after.nameTh,
    field,
    before: formatThb(beforeSatang),
    after: formatThb(afterSatang),
    delta: formatPriceDelta(beforeSatang, afterSatang),
  };
}

export function approvalDiffDetails(
  name: string,
  raw: unknown,
  locale: Locale = "th",
  execution?: { output: unknown },
): ApprovalDiffRow[] {
  const en = locale === "en";
  if (!(name in operationSchemas)) return [];
  const parsed = operationSchemas[name as OperationName].safeParse(raw);
  if (!parsed.success) return [];
  const input = parsed.data;

  if (execution) {
    const auth = authoritativeOutputSchema.safeParse(execution.output);
    if (!auth.success || !auth.data.applied) return [];
    if ("priceThb" in input || "mode" in input || "field" in input) {
      const beforeSnap = productSnapshotSchema.safeParse(auth.data.before);
      const afterSnap = productSnapshotSchema.safeParse(auth.data.after);
      if (beforeSnap.success && afterSnap.success) {
        if ("priceThb" in input) {
          return [authoritativePriceDeltaRow(beforeSnap.data, afterSnap.data, en ? "Price" : "ราคา", locale)];
        }
        if ("mode" in input) {
          const unit = en ? "units" : "ชิ้น";
          return [{
            target: en ? afterSnap.data.nameEn : afterSnap.data.nameTh,
            field: en ? "Stock" : "สต็อก",
            before: `${beforeSnap.data.stock} ${unit}`,
            after: `${afterSnap.data.stock} ${unit}`,
            delta: formatStockDelta(beforeSnap.data.stock, afterSnap.data.stock, locale),
          }];
        }
        return [{
          target: en ? afterSnap.data.nameEn : afterSnap.data.nameTh,
          field: (en ? fieldLabelsEn : fieldLabels)[input.field],
          before: beforeSnap.data[input.field],
          after: afterSnap.data[input.field],
        }];
      }
    }
    if ("action" in input) {
      const statusSchema = z.object({ status: z.string() });
      const beforeStatus = statusSchema.safeParse(auth.data.before);
      const afterStatus = statusSchema.safeParse(auth.data.after);
      if (beforeStatus.success && afterStatus.success) {
        const labelFor = (status: string) => {
          if (status === "paid") return en ? "Paid" : "ชำระแล้ว";
          if (status === "new") return en ? "Awaiting payment" : "รอชำระ";
          if (status === "fulfilled") return en ? "Fulfilled (demo)" : "จัดส่งแล้ว (ทดลอง)";
          if (status === "cancelled") return en ? "Cancelled, stock returned" : "ยกเลิกและคืนสต็อก";
          return status;
        };
        return [{
          target: `${en ? "Order" : "ออเดอร์"} ${orderReference(input.orderId)}`,
          field: en ? "Order status" : "สถานะออเดอร์",
          before: labelFor(beforeStatus.data.status),
          after: labelFor(afterStatus.data.status),
        }];
      }
    }
    if ("percentOff" in input || "discountId" in input) {
      const beforeMany = z.array(productSnapshotSchema).safeParse(auth.data.before);
      const afterMany = z.array(productSnapshotSchema).safeParse(auth.data.after);
      if (beforeMany.success && afterMany.success) {
        const field = "percentOff" in input
          ? `${en ? "Discount" : "ส่วนลด"} ${input.percentOff}% (${en ? input.labelEn : input.labelTh})`
          : (en ? "End discount" : "จบส่วนลด");
        return beforeMany.data.flatMap((beforeItem) => {
          const afterItem = afterMany.data.find((item) => item.id === beforeItem.id);
          return afterItem ? [authoritativePriceDeltaRow(beforeItem, afterItem, field, locale)] : [];
        });
      }
    }
    return [];
  }

  if ("priceThb" in input) {
    const beforeSatang = bahtToSatang(input.expected.priceThb);
    const afterSatang = bahtToSatang(input.priceThb);
    return [{
      target: en ? input.expected.nameEn : input.expected.nameTh,
      field: en ? "Price" : "ราคา",
      before: formatThb(beforeSatang),
      after: formatThb(afterSatang),
      delta: formatPriceDelta(beforeSatang, afterSatang),
    }];
  }
  if ("mode" in input) {
    const afterStock = input.mode === "set" ? input.quantity : input.expected.stock + input.quantity;
    const unit = en ? "units" : "ชิ้น";
    return [{
      target: en ? input.expected.nameEn : input.expected.nameTh,
      field: en ? "Stock" : "สต็อก",
      before: `${input.expected.stock} ${unit}`,
      after: `${afterStock} ${unit}`,
      delta: formatStockDelta(input.expected.stock, afterStock, locale),
    }];
  }
  if ("field" in input) {
    return [{
      target: en ? input.expected.nameEn : input.expected.nameTh,
      field: (en ? fieldLabelsEn : fieldLabels)[input.field],
      before: input.expected[input.field],
      after: input.text,
    }];
  }
  if ("action" in input) {
    return [{
      target: `${en ? "Order" : "ออเดอร์"} ${orderReference(input.orderId)}`,
      field: en ? "Order status" : "สถานะออเดอร์",
      before: input.expectedStatus === "paid" ? (en ? "Paid" : "ชำระแล้ว") : (en ? "Awaiting payment" : "รอชำระ"),
      after: input.action === "fulfil" ? (en ? "Fulfilled (demo)" : "จัดส่งแล้ว (ทดลอง)") : (en ? "Cancelled, stock returned" : "ยกเลิกและคืนสต็อก"),
    }];
  }
  const priceRow = (p: ProductSnapshot, afterSatang: number, field: string): ApprovalDiffRow => {
    const beforeSatang = bahtToSatang(p.priceThb);
    return {
      target: en ? p.nameEn : p.nameTh,
      field,
      before: formatThb(beforeSatang),
      after: formatThb(afterSatang),
      delta: formatPriceDelta(beforeSatang, afterSatang),
    };
  };
  if ("percentOff" in input) {
    const field = `${en ? "Discount" : "ส่วนลด"} ${input.percentOff}% (${en ? input.labelEn : input.labelTh})`;
    return input.expectedProducts.map((p) => priceRow(p, salePriceSatang(bahtToSatang(p.priceThb), input.percentOff), field));
  }
  const endField = en ? "End discount" : "จบส่วนลด";
  return input.expectedProducts.map((p) => priceRow(p, bahtToSatang(p.compareAtPriceThb ?? p.priceThb), endField));
}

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
