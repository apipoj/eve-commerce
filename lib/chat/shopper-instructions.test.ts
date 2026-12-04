import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";
import { shopperShippingInstruction } from "../commerce/shipping.ts";

const role = readFileSync(new URL("../../agent/instructions/content/role/interactive.md", import.meta.url), "utf8");
const style = readFileSync(new URL("../../agent/instructions/content/message-style.md", import.meta.url), "utf8");

test("shopper instructions resolve this-product context, hide internals, and use one polite particle", () => {
  assert.match(role, /client context names a product/);
  assert.match(role, /สินค้านี้/);
  assert.match(role, /catalog-get/);
  assert.match(role, /Do not ask which product they mean/);
  assert.match(role, /Never mention saved jobs, workstreams, memory, tools/);
  assert.doesNotMatch(role, /ไม่มีงานที่บันทึกไว้ให้อ้างอิง/);
  assert.match(role, /end statements with ค่ะ and questions with คะ/);
  assert.match(role, /Do not use ครับ, ผม, or ดิฉัน/);
  assert.match(style, /Leave the first-person pronoun out/);
  assert.match(role, /Spell the catalog as แคตตาล็อก/);
  assert.match(style, /end statements with ค่ะ and questions with คะ/);
  assert.match(shopperShippingInstruction(), /nothing ships/i);
});
