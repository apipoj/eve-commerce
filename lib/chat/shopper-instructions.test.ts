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
  assert.match(shopperShippingInstruction(), /nothing is actually shipped/i);
});

test("shipping answers must lead with the demo caveat, never ส่งฟรี or free shipping", () => {
  const text = shopperShippingInstruction();
  const fee = text.match(/฿[0-9.]+/)?.[0];
  assert.ok(fee, "instruction must name the demo shipping fee");
  const lead = text.search(/lead with the fact that this is a demo store and nothing is actually shipped/i);
  const feeAt = text.indexOf(`then say the demo shipping fee is ${fee}`);
  assert.ok(lead >= 0, "must tell the model to lead with the demo caveat");
  assert.ok(feeAt > lead, "the fee must come after the demo caveat");
  assert.match(text, /Never open the reply with ส่งฟรี or free shipping/);
  assert.match(role, /Lead with the fact that this is a demo store and nothing is actually shipped/);
  assert.match(role, /Never open the reply with ส่งฟรี or free shipping/);
});

test("the page language sets the reply language on every turn, whatever the shopper types", () => {
  assert.match(role, /client context has pageLanguage, reply in that language on every turn/);
  assert.match(role, /even when the shopper writes in the other language/);
  assert.match(role, /\/en prefix/);
  assert.match(style, /page language/);
});
