import assert from "node:assert/strict";
import { randomBytes } from "node:crypto";
import test from "node:test";
import { createCheckout } from "./checkout.ts";
import { signPaymentLink } from "./payment-link.ts";

test("payment retries succeed for paid and fulfilled orders, and still reject cancelled orders", async () => {
  const now = new Date("2026-12-04T10:00:00Z");
  const secret = randomBytes(32).toString("hex");
  for (const status of ["paid", "fulfilled", "cancelled"] as const) {
    const order = { id: "ord_retry", status, paidAt: now, fulfilledAt: status === "fulfilled" ? now : null };
    const db = {
      update: () => ({ set: () => ({ where: () => ({ returning: async () => [] }) }) }),
      select: () => ({ from: () => ({ where: () => ({ limit: async () => [order] }) }) }),
    };
    const checkout = createCheckout(db as never, { origin: "https://shop.example", paymentLinkSecret: secret, now });
    const token = signPaymentLink(order.id, secret, { now });
    const result = await checkout.markOrderPaidByToken(token);
    if (status === "cancelled") {
      assert.equal(result.ok, false);
      if (!result.ok) assert.equal(result.code, "ORDER_NOT_PAYABLE");
    } else {
      assert.deepEqual(result, { ok: true, value: order });
    }
  }
});
