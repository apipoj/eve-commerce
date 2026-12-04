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
  const fee = `${demoShippingFeeLabel()} (ทดลอง)`;
  return [
    "When the shopper asks about shipping, delivery, or ส่งฟรีไหม, lead with the fact that this is a demo store and nothing is actually shipped,",
    `then say the demo shipping fee is ${fee}.`,
    "Never open the reply with ส่งฟรี or free shipping.",
    "A good Thai shape is: ร้านนี้เป็นร้านทดลอง ไม่มีการส่งพัสดุจริงค่ะ then the demo fee.",
    "Do not say the catalog has no shipping terms, and do not invent a paid shipping rate.",
  ].join(" ");
}
