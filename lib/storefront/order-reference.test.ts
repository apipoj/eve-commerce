import assert from "node:assert/strict";
import { test } from "node:test";
import { orderReference } from "./order-reference.ts";

test("formats a short reference from the order ID", () => {
  assert.equal(orderReference("ord_81c97dab-b284-4e33-9ac7-453621a2bc3d"), "ORD-A2BC3D");
});
