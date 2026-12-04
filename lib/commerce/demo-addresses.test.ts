import assert from "node:assert/strict";
import test from "node:test";
import { DEMO_ORDER_ADDRESSES, demoAddressForIndex } from "./demo-addresses.ts";

test("demo shipping addresses contain 12 distinct addresses suitable for checkout", () => {
  assert.equal(DEMO_ORDER_ADDRESSES.length, 12);
  assert.equal(new Set(DEMO_ORDER_ADDRESSES).size, 12);
  for (const address of DEMO_ORDER_ADDRESSES) {
    assert.ok(address.trim().length >= 8);
    assert.ok(!address.startsWith("99/9"));
    assert.doesNotMatch(address, /[\u2013\u2014]/u);
  }
});

test("demo address assignment is stable and wraps after 12 orders", () => {
  for (let index = 0; index < 36; index++) {
    assert.equal(demoAddressForIndex(index), DEMO_ORDER_ADDRESSES[index % 12]);
  }
});
