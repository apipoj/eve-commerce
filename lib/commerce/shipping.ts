import { formatThb } from "../catalog/money.ts";

// Demo shipping is always free and nothing is sent. The cart, about page
// and shopper instructions all read this constant. The checkout total does
// not add a shipping line, so this value must stay 0.
export const DEMO_SHIPPING_THB_SATANG = 0;

export function demoShippingFeeLabel() {
  return formatThb(DEMO_SHIPPING_THB_SATANG);
}

export function demoShippingNoteTh() {
  return `ค่าจัดส่ง ${demoShippingFeeLabel()} (ทดลอง) ไม่มีการส่งพัสดุจริง`;
}

export function demoShippingNoteEn() {
  return `Shipping is ${demoShippingFeeLabel()} (demo). Nothing ships.`;
}

export function shopperShippingInstruction() {
  return [
    "Demo store shipping is always",
    `${demoShippingFeeLabel()} (ทดลอง)`,
    "and nothing ships. When the shopper asks ส่งฟรีไหม, about shipping, or delivery, say this plainly.",
    "Do not say the catalog has no shipping terms, and do not invent a paid shipping rate.",
  ].join(" ");
}
