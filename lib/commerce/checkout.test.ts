import assert from "node:assert/strict";
import { randomBytes, randomUUID } from "node:crypto";
import test from "node:test";
import nextEnv from "@next/env";
import { drizzle } from "drizzle-orm/node-postgres";
import { eq } from "drizzle-orm";
import { Pool } from "pg";
import { products } from "../db/schema/catalog.ts";
import { cartItems, orderItems, orders } from "../db/schema/commerce.ts";
import { createCheckout } from "./checkout.ts";
import { presentOrderListItem, presentOrderStatus } from "./order-view.ts";
import { assertPlainJson } from "../json/plain-json.ts";

nextEnv.loadEnvConfig(process.cwd());
const databaseUrl = process.env.DATABASE_URL ?? process.env.DATABASE_URL_UNPOOLED;

test(
  "cart, stock, orders, and expired payment links",
  { skip: databaseUrl ? false : "DATABASE_URL is not set" },
  async () => {
    if (!databaseUrl) throw new Error("DATABASE_URL missing after env load");
    const pool = new Pool({ connectionString: databaseUrl });
    const db = drizzle({ client: pool });
    const secret = randomBytes(32).toString("hex");
    const shopperId = `guest:${randomUUID()}`;
    const otherShopperId = `guest:${randomUUID()}`;
    let productId = "";
    let originalStock = 0;

    try {
      const [product] = await db.select().from(products).where(eq(products.id, "cotton-bath-towel")).limit(1);
      assert.ok(product, "seed catalog must include cotton-bath-towel");
      productId = product.id;
      originalStock = product.stock;
      await db.update(products).set({ stock: 2 }).where(eq(products.id, productId));

      const checkout = createCheckout(db, {
        origin: "http://127.0.0.1:3000",
        paymentLinkSecret: secret,
        ttlSeconds: 60 * 60,
      });

      const tooMany = await checkout.addToCart(shopperId, productId, 3);
      assert.equal(tooMany.ok, false);
      if (!tooMany.ok) assert.equal(tooMany.code, "INSUFFICIENT_STOCK");

      const added = await checkout.addToCart(shopperId, productId, 2);
      assert.equal(added.ok, true);
      if (added.ok) assert.equal(added.value.items[0]?.quantity, 2);

      const emptyAddress = await checkout.createOrder(shopperId, "x");
      assert.equal(emptyAddress.ok, false);

      const created = await checkout.createOrder(shopperId, "123 Demo Street, Bangkok 10110");
      assert.equal(created.ok, true);
      if (!created.ok) throw new Error("createOrder failed");

      const [afterOrder] = await db.select().from(products).where(eq(products.id, productId)).limit(1);
      assert.equal(afterOrder?.stock, 0);
      const emptyCart = await checkout.getCart(shopperId);
      assert.equal(emptyCart.items.length, 0);

      const restockBlocked = await checkout.addToCart(otherShopperId, productId, 1);
      assert.equal(restockBlocked.ok, false);

      const status = await checkout.getOrder(shopperId, created.value.orderId);
      assert.equal(status.ok, true);
      if (status.ok) {
        assert.equal(status.value.status, "new");
        assert.equal(status.value.items.length, 1);
      }

      const token = new URL(created.value.paymentUrl).pathname.split("/").pop() ?? "";
      const decoded = decodeURIComponent(token);
      const paid = await checkout.markOrderPaidByToken(decoded);
      assert.equal(paid.ok, true);
      if (paid.ok) assert.equal(paid.value?.status, "paid");

      const alreadyPaid = await checkout.getPaymentLink(shopperId, created.value.orderId);
      assert.equal(alreadyPaid.ok, false);

      const listed = await checkout.listOrders(shopperId);
      const paidRow = listed.find((order) => order.id === created.value.orderId);
      assert.ok(paidRow);
      if (!paidRow) throw new Error("paid order missing from list");
      const listedPayload = presentOrderListItem(paidRow);
      assert.match(listedPayload.createdAt, /^\d{4}-\d{2}-\d{2}T/);
      assert.match(String(listedPayload.paidAt), /^\d{4}-\d{2}-\d{2}T/);
      assert.doesNotThrow(() => assertPlainJson({ orders: listed.map(presentOrderListItem) }));

      const paidStatus = await checkout.getOrder(shopperId, created.value.orderId);
      assert.equal(paidStatus.ok, true);
      if (!paidStatus.ok) throw new Error("getOrder after pay failed");
      assert.doesNotThrow(() => assertPlainJson(presentOrderStatus(paidStatus.value)));

      await db.update(orders).set({ status: "fulfilled", fulfilledAt: new Date() }).where(eq(orders.id, created.value.orderId));
      const fulfilledRetry = await checkout.markOrderPaidByToken(decoded);
      assert.equal(fulfilledRetry.ok, true);
      if (fulfilledRetry.ok) {
        assert.equal(fulfilledRetry.value?.status, "fulfilled");
        assert.equal(fulfilledRetry.value?.paidAt?.getTime(), paidStatus.value.paidAt?.getTime());
      }

      const expiredCheckout = createCheckout(db, {
        now: new Date("2020-01-01T00:00:00.000Z"),
        origin: "http://127.0.0.1:3000",
        paymentLinkSecret: secret,
        ttlSeconds: 1,
      });
      await db.update(products).set({ stock: 1 }).where(eq(products.id, productId));
      const restock = await expiredCheckout.addToCart(shopperId, productId, 1);
      assert.equal(restock.ok, true);
      const expiredOrder = await expiredCheckout.createOrder(shopperId, "123 Demo Street, Bangkok 10110");
      assert.equal(expiredOrder.ok, true);
      if (!expiredOrder.ok) throw new Error("expired createOrder failed");
      const expiredToken = decodeURIComponent(new URL(expiredOrder.value.paymentUrl).pathname.split("/").pop() ?? "");
      const expired = await checkout.markOrderPaidByToken(expiredToken);
      assert.equal(expired.ok, false);
      if (!expired.ok) assert.equal(expired.code, "EXPIRED_LINK");
    } finally {
      const toDelete = [];
      for (const shopper of [shopperId, otherShopperId]) {
        const rows = await db.select({ id: orders.id }).from(orders).where(eq(orders.shopperId, shopper));
        toDelete.push(...rows.map((row) => row.id));
      }
      for (const id of toDelete) {
        await db.delete(orderItems).where(eq(orderItems.orderId, id));
        await db.delete(orders).where(eq(orders.id, id));
      }
      await db.delete(cartItems).where(eq(cartItems.shopperId, shopperId));
      await db.delete(cartItems).where(eq(cartItems.shopperId, otherShopperId));
      if (productId) {
        await db.update(products).set({ stock: originalStock }).where(eq(products.id, productId));
      }
      await pool.end();
    }
  },
);
