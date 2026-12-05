import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { test } from "node:test";
import { plainProductText } from "../admin/store-input.ts";
import { catalogSeedProducts } from "./seed-data.ts";

// ECOM-3 plan: natural premium English for all 30 products, no dashes or hype words, names within 160 characters.
const HYPE = /\b(elevate[sd]?|unlock(s|ed)?|seamless(ly)?|cutting-edge|game-?chang\w*|revolutionary|ultimate|stunning|world-class|supercharge[sd]?|effortless(ly)?|must-have|unparalleled|next-level)\b/i;

test("all 30 English names and descriptions pass the owner-edit text rules", () => {
  assert.equal(catalogSeedProducts.length, 30);
  for (const product of catalogSeedProducts) {
    assert.doesNotThrow(() => plainProductText(product.nameEn, 160), `${product.id} name`);
    assert.doesNotThrow(() => plainProductText(product.descriptionEn, 2000), `${product.id} description`);
  }
});

test("English copy is plain: no dashes, no hype words, no Thai text, no markup, one language per field", () => {
  for (const product of catalogSeedProducts) {
    for (const text of [product.nameEn, product.descriptionEn]) {
      assert.ok(!/[–—]/.test(text), `${product.id} has a dash`);
      assert.ok(!HYPE.test(text), `${product.id} uses a hype word: ${text}`);
      assert.ok(!/[\u0E00-\u0E3E\u0E40-\u0E7F]/.test(text), `${product.id} has Thai text in an English field`);
      assert.ok(!/[<>]/.test(text), `${product.id} has markup`);
    }
    assert.ok(product.nameEn.length <= 160);
    assert.match(product.descriptionEn, /[.]$/, `${product.id} description should be a finished sentence`);
  }
});

test("migration 0004 writes exactly the seed text and only over the old seed text", () => {
  const sql = readFileSync(new URL("../../migrations/postgres/0004_english_copy.sql", import.meta.url), "utf8");
  const updates = [...sql.matchAll(/^UPDATE products SET (name_en|description_en) = '((?:[^']|'')*)' WHERE id = '([^']+)' AND \1 = '((?:[^']|'')*)';$/gm)];
  assert.equal(updates.length, sql.split("\n").filter((line) => line.startsWith("UPDATE")).length, "every UPDATE must be guarded by the old value");
  assert.ok(updates.length >= 20);
  for (const [, column, next, id, previous] of updates) {
    const product = catalogSeedProducts.find((item) => item.id === id);
    assert.ok(product, `${id} must be a seed product`);
    const expected = column === "name_en" ? product.nameEn : product.descriptionEn;
    assert.equal(next!.replaceAll("''", "'"), expected, `${id} ${column} must match the seed`);
    assert.notEqual(previous, next, `${id} ${column} must change something`);
  }
});

test("the desk lamp reads LED desk lamp everywhere the name is typed", () => {
  const lamp = catalogSeedProducts.find((item) => item.id === "desk-led-lamp")!;
  assert.equal(lamp.nameEn, "LED desk lamp");
});
