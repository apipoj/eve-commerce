import assert from "node:assert/strict";
import test from "node:test";
import { assertPlainJson, isPlainJson } from "../json/plain-json.ts";
import { presentOrderListItem, presentOrderStatus } from "./order-view.ts";

const createdAt = new Date("2026-11-25T08:00:00.000Z");
const paidAt = new Date("2026-11-25T09:00:00.000Z");

const order = {
  id: "ord_demo",
  status: "paid" as const,
  totalThbSatang: 19900,
  createdAt,
  paidAt,
  deliveryAddress: "123 Sukhumvit Road, Khlong Toei, Bangkok 10110",
  items: [
    {
      productId: "cotton-bath-towel",
      sku: "HG-001",
      nameTh: "ผ้าขนหนูอาบน้ำฝ้าย",
      nameEn: "Cotton bath towel",
      quantity: 1,
      unitPriceThbSatang: 19900,
      lineTotalThbSatang: 19900,
    },
  ],
};

test("raw order Date fields are not JSON-serializable", () => {
  assert.equal(isPlainJson({ createdAt, paidAt }), false);
  assert.throws(() => assertPlainJson({ createdAt, paidAt }), /JSON-serializable/);
});

test("list-my-orders and get-order-status payloads use ISO date strings", () => {
  const listed = presentOrderListItem(order);
  const status = presentOrderStatus(order);

  assert.equal(listed.createdAt, "2026-11-25T08:00:00.000Z");
  assert.equal(listed.paidAt, "2026-11-25T09:00:00.000Z");
  assert.equal(listed.createdAtLocal, "25 Nov 2026, 15:00 (Asia/Bangkok)");
  assert.equal(listed.paidAtLocal, "25 Nov 2026, 16:00 (Asia/Bangkok)");
  assert.equal(listed.timeZone, "Asia/Bangkok");
  assert.equal(status.createdAt, "2026-11-25T08:00:00.000Z");
  assert.equal(status.paidAt, "2026-11-25T09:00:00.000Z");
  assert.equal(status.createdAtLocal, "25 Nov 2026, 15:00 (Asia/Bangkok)");
  assert.equal(status.paidAtLocal, "25 Nov 2026, 16:00 (Asia/Bangkok)");
  assert.equal(status.timeZone, "Asia/Bangkok");
  assert.equal(listed.totalThb, status.totalThb);

  assert.doesNotThrow(() => assertPlainJson(listed));
  assert.doesNotThrow(() => assertPlainJson(status));
  assert.equal(isPlainJson(listed), true);
  assert.equal(isPlainJson(status), true);

  const unpaid = presentOrderListItem({ ...order, status: "new", paidAt: null });
  assert.equal(unpaid.paidAt, null);
  assert.equal(unpaid.paidAtLocal, null);
  assert.doesNotThrow(() => assertPlainJson(unpaid));
});

test("fulfilled is paid and shipped, cancelled is never payable", () => {
  const fulfilled = presentOrderStatus({ ...order, status: "fulfilled", fulfilledAt: paidAt });
  assert.equal(fulfilled.paid, true);
  assert.equal(fulfilled.shipped, true);
  assert.equal(fulfilled.payable, false);
  assert.equal(fulfilled.fulfilledAt, paidAt.toISOString());
  const cancelled = presentOrderStatus({ ...order, status: "cancelled", paidAt: null, cancelledAt: createdAt });
  assert.equal(cancelled.paid, false);
  assert.equal(cancelled.shipped, false);
  assert.equal(cancelled.payable, false);
  assert.equal(presentOrderListItem({ ...order, status: "new", paidAt: null }).payable, true);
  assert.doesNotThrow(() => assertPlainJson(fulfilled));
  assert.doesNotThrow(() => assertPlainJson(cancelled));
});
