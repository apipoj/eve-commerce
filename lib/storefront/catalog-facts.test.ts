import assert from "node:assert/strict";
import { test } from "node:test";
import { catalogSeedProducts } from "../catalog/seed-data.ts";
import {
  departmentCode,
  departmentStats,
  formatPriceRange,
  pairsWellWith,
  specStamp,
} from "./catalog-facts.ts";

test("department codes come from SKU prefixes", () => {
  assert.equal(departmentCode("home"), "HG");
  assert.equal(departmentCode("kitchen"), "KT");
  assert.equal(departmentCode("baby"), "BB");
});

test("spec stamps read units and counts from product names", () => {
  assert.equal(specStamp({ nameEn: "Stainless kettle 1.5 L", nameTh: "" }), "1.5 L");
  assert.equal(specStamp({ nameEn: "Hand soap 500 ml", nameTh: "" }), "500 ML");
  assert.equal(specStamp({ nameEn: "Jasmine rice 5 kg", nameTh: "" }), "5 KG");
  assert.equal(specStamp({ nameEn: "Roasted peanuts 200 g", nameTh: "" }), "200 G");
  assert.equal(specStamp({ nameEn: "Wooden chopstick set", nameTh: "ตะเกียบไม้ชุด 10 คู่" }), "10 PAIRS");
  assert.equal(specStamp({ nameEn: "A5 notebook", nameTh: "สมุดโน้ต A5" }), "SAMPLE");
});

test("department stats count items and price range per category", () => {
  const stats = departmentStats(catalogSeedProducts);
  assert.equal([...stats.values()].reduce((sum, item) => sum + item.count, 0), catalogSeedProducts.length);
  const stationery = stats.get("stationery")!;
  assert.equal(stationery.count, 3);
  assert.equal(stationery.minSatang, 4900);
  assert.equal(stationery.maxSatang, 8900);
});

test("price range uses ถึง and drops empty satang", () => {
  assert.equal(formatPriceRange(4900, 69000), "฿49 ถึง ฿690");
  assert.equal(formatPriceRange(6900, 6900), "฿69");
  assert.equal(formatPriceRange(4950, 5000), "฿49.50 ถึง ฿50");
});

test("pairs well with fills same category first, then other categories, up to 4", () => {
  const baby = catalogSeedProducts.find((product) => product.category === "baby")!;
  const pairs = pairsWellWith(baby, catalogSeedProducts);
  assert.equal(pairs.length, 4);
  assert.ok(pairs.every((item) => item.id !== baby.id));

  const kettle = catalogSeedProducts.find((product) => product.id === "stainless-kettle")!;
  const kitchenPairs = pairsWellWith(kettle, catalogSeedProducts);
  assert.equal(kitchenPairs.length, 4);
  assert.ok(kitchenPairs.every((item) => item.category === "kitchen"));
  assert.ok(kitchenPairs.every((item) => item.id !== kettle.id));
});
