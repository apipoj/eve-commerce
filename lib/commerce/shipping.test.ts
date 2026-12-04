import assert from "node:assert/strict";
import test from "node:test";
import { formatThb } from "../catalog/money.ts";
import {
  DEMO_SHIPPING_THB_SATANG,
  demoShippingFeeLabel,
  demoShippingNoteTh,
  shopperShippingInstruction,
} from "./shipping.ts";

test("demo shipping is ฿0 and the instruction uses the same figure as the cart", () => {
  assert.equal(DEMO_SHIPPING_THB_SATANG, 0);
  assert.equal(demoShippingFeeLabel(), formatThb(0));
  assert.match(demoShippingNoteTh(), new RegExp(`${demoShippingFeeLabel().replace(/[.*+?^${}()|[\]\\]/g, "\\$&")} \\(ทดลอง\\)`));
  assert.match(shopperShippingInstruction(), new RegExp(demoShippingFeeLabel().replace(/[.*+?^${}()|[\]\\]/g, "\\$&")));
  assert.match(shopperShippingInstruction(), /nothing is actually shipped/i);
});
