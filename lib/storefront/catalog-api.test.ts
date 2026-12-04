import assert from "node:assert/strict";
import { test } from "node:test";
import { catalogSeedProducts } from "../catalog/seed-data.ts";
import {
  CATALOG_MAX_RESULTS,
  CATALOG_QUERY_MAX_LENGTH,
  CATALOG_RESPONSE_HEADERS,
  catalogPayload,
  parseCatalogQuery,
} from "./catalog-api.ts";

const origin = "https://shop.example";
const query = (value: string) => parseCatalogQuery(new URLSearchParams(value));

test("accepts an empty query", () => {
  assert.deepEqual(query(""), { ok: true, value: {} });
});

test("accepts a known category and ignores an empty one", () => {
  assert.deepEqual(query("category=kitchen"), { ok: true, value: { category: "kitchen" } });
  assert.deepEqual(query("category="), { ok: true, value: {} });
});

test("rejects an unknown category", () => {
  const result = query("category=nope");
  assert.equal(result.ok, false);
  if (!result.ok) assert.match(result.error, /Unknown category/);
});

test("rejects category values that only look close", () => {
  assert.equal(query("category=Kitchen").ok, false);
  assert.equal(query("category=kitchen%00").ok, false);
});

test("trims, collapses whitespace and caps q at 64 characters", () => {
  assert.deepEqual(query("q=%20%20glass%20%20%20box%20"), { ok: true, value: { q: "glass box" } });
  const long = query(`q=${"ก".repeat(200)}`);
  assert.equal(long.ok, true);
  if (long.ok) assert.equal(Array.from(long.value.q ?? "").length, CATALOG_QUERY_MAX_LENGTH);
});

test("payload is marked demo, capped at 30 and lists only the documented fields", () => {
  const many = [...catalogSeedProducts, ...catalogSeedProducts];
  const payload = catalogPayload(many, origin, { category: "kitchen" });
  assert.equal(payload.demo, true);
  assert.equal(payload.currency, "THB");
  assert.equal(payload.count, CATALOG_MAX_RESULTS);
  assert.equal(payload.products.length, CATALOG_MAX_RESULTS);
  assert.deepEqual(payload.query, { category: "kitchen", q: null });
  assert.deepEqual(Object.keys(payload.products[0] ?? {}).sort(), [
    "category",
    "categoryNameEn",
    "compareAtPriceThb",
    "descriptionEn",
    "descriptionTh",
    "id",
    "image",
    "nameEn",
    "nameTh",
    "priceSatang",
    "priceThb",
    "sku",
    "stock",
    "url",
    "urlEn",
  ]);
});

test("payload links product pages and only real photos", () => {
  const towel = catalogSeedProducts.find((product) => product.id === "cotton-bath-towel")!;
  const pillow = catalogSeedProducts.find((product) => product.id === "foam-pillow")!;
  const products = catalogPayload([towel, pillow, { ...towel, id: "no-such-product" }], origin, {}).products;
  const withPhoto = products[0]!;
  const alsoWithPhoto = products[1]!;
  const withoutPhoto = products[2]!;
  assert.equal(withPhoto.url, `${origin}/shop/cotton-bath-towel`);
  assert.equal(withPhoto.urlEn, `${origin}/en/shop/cotton-bath-towel`);
  assert.equal(withPhoto.categoryNameEn, "Home");
  assert.equal(withPhoto.image, `${origin}/images/products/cotton-bath-towel.webp`);
  assert.equal(withPhoto.priceSatang, 19900);
  assert.equal(alsoWithPhoto.image, `${origin}/images/products/foam-pillow.webp`);
  assert.equal(withoutPhoto.image, null);
});

test("response headers allow short shared caching and block indexing", () => {
  assert.equal(CATALOG_RESPONSE_HEADERS["Cache-Control"], "no-store");
  assert.equal(CATALOG_RESPONSE_HEADERS["X-Robots-Tag"], "noindex");
});
