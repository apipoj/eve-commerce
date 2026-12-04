import assert from "node:assert/strict";
import test from "node:test";
import { catalogCategories, catalogSeedProducts } from "../catalog/seed-data.ts";
import { departmentCode as seedDepartmentCode, specStamp } from "./catalog-facts.ts";
import { departmentCode, plateFacts } from "./plate-facts.ts";

test("client plate facts match the seed catalog", () => {
  for (const product of catalogSeedProducts) {
    assert.deepEqual(plateFacts(product.id), { sku: product.sku, spec: specStamp(product) }, product.id);
  }
  for (const category of catalogCategories) {
    assert.equal(departmentCode(category), seedDepartmentCode(category), category);
  }
});

test("unknown products have no plate facts", () => {
  assert.deepEqual(plateFacts("nope"), {});
});
