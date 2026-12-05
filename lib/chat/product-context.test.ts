import assert from "node:assert/strict";
import test from "node:test";
import { shopperProductClientContext } from "./product-context.ts";

test("names the viewed product so a typed this-item question can resolve", () => {
  const ctx = shopperProductClientContext({
    id: "cotton-bath-towel",
    nameTh: "ผ้าขนหนูอาบน้ำฝ้าย",
    nameEn: "Cotton bath towel",
  });
  assert.equal(ctx.productId, "cotton-bath-towel");
  assert.match(ctx.instruction, /ผ้าขนหนูอาบน้ำฝ้าย/);
  assert.match(ctx.instruction, /Cotton bath towel/);
  assert.match(ctx.instruction, /cotton-bath-towel/);
  assert.match(ctx.instruction, /สินค้านี้/);
  assert.match(ctx.instruction, /this product/);
  assert.match(ctx.instruction, /catalog-get/);
  assert.match(ctx.instruction, /Do not ask which product they mean, unless they name a different product/);
  assert.doesNotMatch(ctx.instruction, /or it,/);
});
