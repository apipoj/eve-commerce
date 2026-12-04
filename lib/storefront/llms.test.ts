import assert from "node:assert/strict";
import { test } from "node:test";
import { catalogSeedProducts } from "../catalog/seed-data.ts";
import { buildLlmsTxt, LLMS_CONTENT_TYPE } from "./llms.ts";

const origin = "https://shop.example";
const text = buildLlmsTxt({ origin, products: catalogSeedProducts });

test("llms.txt is markdown with a title and a demo summary", () => {
  assert.equal(LLMS_CONTENT_TYPE, "text/markdown; charset=utf-8");
  assert.ok(text.startsWith("# Eve Commerce (demo store)\n"));
  assert.match(text, /^> .*demo/m);
});

test("llms.txt states the demo rules and asks for made-up addresses", () => {
  assert.match(text, /made-up delivery address/);
  assert.match(text, /no real charge/);
  assert.match(text, /nothing ships/);
  assert.match(text, /Pay \(demo\)/);
});

test("llms.txt lists every category and product URL", () => {
  assert.match(text, /\(https:\/\/shop\.example\/shop\?category=baby\)/);
  for (const product of catalogSeedProducts) {
    assert.ok(text.includes(`${origin}/shop/${product.id})`), `missing ${product.id}`);
  }
  assert.match(text, /\/api\/catalog/);
});

test("llms.txt never exposes admin or sign-in paths", () => {
  for (const hidden of ["sign-in", "/settings", "/deployment", "/context", "/api/auth", "admin"]) {
    assert.ok(!text.includes(hidden), `llms.txt must not mention ${hidden}`);
  }
});

test("llms.txt has no em or en dash characters", () => {
  const dashes = [String.fromCharCode(0x2013), String.fromCharCode(0x2014)];
  assert.ok(dashes.every((dash) => !text.includes(dash)));
});

test("llms.txt links the English pages, categories and every product", () => {
  assert.match(text, /\(https:\/\/shop\.example\/en\/shop\)/);
  assert.match(text, /\(https:\/\/shop\.example\/en\/shop\/about\)/);
  assert.match(text, /\/en\/shop\?category=baby/);
  for (const product of catalogSeedProducts) {
    assert.ok(text.includes(`${origin}/en/shop/${product.id}`), `missing English page for ${product.id}`);
  }
  assert.match(text, /replies in the language of the page/);
});
