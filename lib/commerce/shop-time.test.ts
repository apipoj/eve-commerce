import assert from "node:assert/strict";
import test from "node:test";
import { formatShopDateTimeTh } from "./shop-time.ts";

test("Thai slip date uses a Thai month and Bangkok time", () => {
  assert.equal(formatShopDateTimeTh(new Date("2026-12-04T06:00:00Z")), "04 ธ.ค. 2026, 13:00 น.");
  assert.equal(formatShopDateTimeTh(null), null);
});
