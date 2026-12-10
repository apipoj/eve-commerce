import assert from "node:assert/strict";
import { randomBytes, randomUUID } from "node:crypto";
import test from "node:test";
import nextEnv from "@next/env";
import { drizzle } from "drizzle-orm/node-postgres";
import { eq, inArray } from "drizzle-orm";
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

test(
  "concurrent Place order on one cart creates exactly one payable order (CK6)",
  { skip: databaseUrl ? false : "DATABASE_URL is not set" },
  async () => {
    if (!databaseUrl) throw new Error("DATABASE_URL missing after env load");
    const pool = new Pool({ connectionString: databaseUrl, max: 8 });
    const db = drizzle({ client: pool });
    const suffix = randomUUID();
    const shopperId = `guest:${suffix}`;
    const productIds = [`ck6-towel-${suffix}`, `ck6-sheet-${suffix}`];
    const checkout = createCheckout(db, {
      origin: "http://127.0.0.1:3000",
      paymentLinkSecret: randomBytes(32).toString("hex"),
      ttlSeconds: 60 * 60,
    });
    const address = "123 Demo Street, Bangkok 10110";
    const placeSix = () => Promise.all(Array.from({ length: 6 }, () => checkout.createOrder(shopperId, address)));
    try {
      await db.insert(products).values(productIds.map((id, i) => ({
        id, sku: id, category: `ck6-${suffix}`, nameTh: "สินค้าทดลอง", nameEn: `CK6 product ${i}`,
        descriptionTh: "สำหรับทดสอบ", descriptionEn: "Concurrency test", priceThbSatang: i === 0 ? 19900 : 45900, stock: 5,
      })));
      for (const [label, cart] of [["one towel", [[productIds[0]!, 1]]], ["two lines", [[productIds[0]!, 2], [productIds[1]!, 1]]]] as const) {
        for (const [id, quantity] of cart) assert.equal((await checkout.addToCart(shopperId, id, quantity)).ok, true, label);
        const before = await db.select().from(orders).where(eq(orders.shopperId, shopperId));
        const results = await placeSix();
        const created = results.filter((r) => r.ok);
        const refused = results.filter((r) => !r.ok);
        assert.equal(created.length, 1, `${label}: exactly one payable order`);
        assert.deepEqual(refused.map((r) => !r.ok && r.code), Array(5).fill("EMPTY_CART"), label);
        const after = await db.select().from(orders).where(eq(orders.shopperId, shopperId));
        assert.equal(after.length - before.length, 1, `${label}: one order row`);
        const expectedTotal = cart.reduce((sum, [id, q]) => sum + q * (id === productIds[0] ? 19900 : 45900), 0);
        if (created[0]?.ok) assert.equal(created[0].value.totalThbSatang, expectedTotal, label);
        assert.equal((await checkout.getCart(shopperId)).items.length, 0, `${label}: cart cleared`);
      }
      const stock = await db.select({ id: products.id, stock: products.stock }).from(products).where(inArray(products.id, productIds));
      assert.deepEqual(Object.fromEntries(stock.map((r) => [r.id, r.stock])), { [productIds[0]!]: 2, [productIds[1]!]: 4 });
    } finally {
      const owned = await db.select({ id: orders.id }).from(orders).where(eq(orders.shopperId, shopperId));
      if (owned.length) await db.delete(orderItems).where(inArray(orderItems.orderId, owned.map((r) => r.id)));
      await db.delete(orders).where(eq(orders.shopperId, shopperId));
      await db.delete(cartItems).where(eq(cartItems.shopperId, shopperId));
      await db.delete(products).where(inArray(products.id, productIds));
      await pool.end();
    }
  },
);

test(
  "a cart line added during an in-flight checkout of another line is kept",
  { skip: databaseUrl ? false : "DATABASE_URL is not set" },
  async () => {
    if (!databaseUrl) throw new Error("DATABASE_URL missing after env load");
    const pool = new Pool({ connectionString: databaseUrl, max: 4 });
    const db = drizzle({ client: pool });
    const suffix = randomUUID();
    const shopperId = `guest:${suffix}`;
    const productIds = [`ck6-a-${suffix}`, `ck6-b-${suffix}`];
    const checkout = createCheckout(db, { origin: "http://127.0.0.1:3000", paymentLinkSecret: randomBytes(32).toString("hex") });
    const holder = await pool.connect();
    try {
      await db.insert(products).values(productIds.map((id) => ({
        id, sku: id, category: `ck6-${suffix}`, nameTh: "สินค้าทดลอง", nameEn: "CK6 product",
        descriptionTh: "สำหรับทดสอบ", descriptionEn: "Concurrency test", priceThbSatang: 10000, stock: 5,
      })));
      assert.equal((await checkout.addToCart(shopperId, productIds[0]!, 1)).ok, true);
      // Hold the product row lock so createOrder blocks after it has locked and read the cart.
      await holder.query("BEGIN");
      await holder.query("SELECT 1 FROM products WHERE id = $1 FOR UPDATE", [productIds[0]]);
      const pending = checkout.createOrder(shopperId, "123 Demo Street, Bangkok 10110");
      // Wait until createOrder has locked and read the cart and is blocked on the product row.
      for (let i = 0; ; i++) {
        const { rows } = await pool.query("select count(*)::int as n from pg_stat_activity where wait_event_type = 'Lock' and query ilike '%update \"products\"%'");
        if (rows[0]?.n > 0) break;
        if (i > 200) throw new Error("createOrder never blocked on the product row");
        await new Promise((resolve) => setTimeout(resolve, 10));
      }
      assert.equal((await checkout.addToCart(shopperId, productIds[1]!, 1)).ok, true);
      await holder.query("COMMIT");
      const created = await pending;
      assert.equal(created.ok, true);
      if (created.ok) assert.equal(created.value.totalThbSatang, 10000);
      const cart = await checkout.getCart(shopperId);
      assert.deepEqual(cart.items.map((i) => [i.productId, i.quantity]), [[productIds[1]!, 1]]);
    } finally {
      await holder.query("ROLLBACK").catch(() => {});
      holder.release();
      const owned = await db.select({ id: orders.id }).from(orders).where(eq(orders.shopperId, shopperId));
      if (owned.length) await db.delete(orderItems).where(inArray(orderItems.orderId, owned.map((r) => r.id)));
      await db.delete(orders).where(eq(orders.shopperId, shopperId));
      await db.delete(cartItems).where(eq(cartItems.shopperId, shopperId));
      await db.delete(products).where(inArray(products.id, productIds));
      await pool.end();
    }
  },
);
