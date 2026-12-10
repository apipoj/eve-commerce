import assert from "node:assert/strict";
import { randomBytes, randomUUID } from "node:crypto";
import test from "node:test";
import { and, eq, inArray } from "drizzle-orm";
import { drizzle } from "drizzle-orm/node-postgres";
import { Pool } from "pg";
import { products } from "../db/schema/catalog.ts";
import { user } from "../db/schema/auth.ts";
import { orders, orderItems, cartItems } from "../db/schema/commerce.ts";
import { discounts, ownerAuditLog } from "../db/schema/admin.ts";
import { createStoreOps, productSnapshot, StaleOwnerWrite, OwnerRequired, InvalidOwnerWrite } from "./store-ops.ts";
import { salePriceSatang } from "../catalog/pricing.ts";
import { createDashboard } from "./dashboard.ts";
import { createCheckout } from "../commerce/checkout.ts";
import { ownerApprovalPolicy } from "./approval.ts";
import { revalidateStore } from "./revalidate.ts";
import { createOwnerTools } from "./owner-tools.ts";

const databaseUrl = process.env.DATABASE_URL;
const dbOptions = { skip: databaseUrl ? false : "DATABASE_URL is not set" };
async function fixture() {
  if (!databaseUrl || new URL(databaseUrl).hostname !== "127.0.0.1") throw new Error("Tests require local Postgres at 127.0.0.1");
  const pool = new Pool({ connectionString: databaseUrl });
  const db = drizzle({ client: pool });
  const suffix = randomUUID();
  const actorId = `owner-test-${suffix}`;
  const shopperId = `guest:owner-test-${suffix}`;
  const ids = [`demo-test-a-${suffix}`, `demo-test-b-${suffix}`];
  const category = `demo-test-category-${suffix}`;
  try {
    await db.transaction(async (tx) => {
      await tx.insert(user).values({ id: actorId, name: "Demo test owner", email: `${actorId}@users.invalid`, role: "owner" });
      await tx.insert(products).values(ids.map((id) => ({ id, sku: id, category, nameTh: "สินค้าทดลอง", nameEn: "Fake product", descriptionTh: "สำหรับทดสอบ", descriptionEn: "Fake test copy", priceThbSatang: 10000, stock: 10 })));
    });
  } catch (error) { await pool.end(); throw error; }
  const ops = createStoreOps(db);
  const dashboard = createDashboard(db);
  async function row(id = ids[0]!) {
    const [product] = await db.select().from(products).where(eq(products.id, id));
    assert.ok(product); return product;
  }
  async function snap(id = ids[0]!) { return productSnapshot(await row(id)); }
  async function order(status: "new" | "paid" = "new", quantity = 2) {
    const id = `ord_test_${randomUUID()}`;
    await db.insert(orders).values({ id, shopperId, status, deliveryAddress: "123456 Private Demo Address Bangkok", totalThbSatang: 10000 * quantity, paidAt: status === "paid" ? new Date() : null });
    await db.insert(orderItems).values({ id: `oi_${randomUUID()}`, orderId: id, productId: ids[0]!, sku: ids[0]!, nameTh: "สินค้าทดลอง", nameEn: "Fake product", quantity, unitPriceThbSatang: 10000, lineTotalThbSatang: 10000 * quantity });
    return id;
  }
  async function audit(tool: string) {
    const rows = await db.select().from(ownerAuditLog).where(and(eq(ownerAuditLog.actorId, actorId), eq(ownerAuditLog.tool, tool)));
    assert.equal(rows.length, 1);
    assert.equal(rows[0]?.status, "applied");
    assert.ok(rows[0]?.before); assert.ok(rows[0]?.after);
    return rows[0]!;
  }
  async function cleanup() {
    try {
      const owned = await db.select({ id: orders.id }).from(orders).where(eq(orders.shopperId, shopperId));
      if (owned.length) await db.delete(orderItems).where(inArray(orderItems.orderId, owned.map((r) => r.id)));
      await db.delete(orders).where(eq(orders.shopperId, shopperId));
      await db.delete(cartItems).where(eq(cartItems.shopperId, shopperId));
      await db.delete(discounts).where(eq(discounts.createdBy, actorId));
      await db.delete(ownerAuditLog).where(eq(ownerAuditLog.actorId, actorId));
      await db.delete(products).where(inArray(products.id, ids));
      await db.delete(user).where(eq(user.id, actorId));
    } finally { await pool.end(); }
  }
  return { db, ops, actorId, shopperId, ids, category, row, snap, order, audit, dashboard, cleanup };
}
async function run(work: (f: Awaited<ReturnType<typeof fixture>>) => Promise<void>) {
  const f = await fixture(); try { await work(f); } finally { await f.cleanup(); }
}

test("set price records exact before/after and rejects stale, over 90%, and revoked roles", dbOptions, async () => run(async (f) => {
  const input = { productId: f.ids[0]!, expected: await f.snap(), priceThb: 90 };
  await f.ops.perform(f.actorId, "owner-set-price", input);
  assert.equal((await f.row()).priceThbSatang, 9000);
  const audit = await f.audit("owner-set-price");
  assert.equal((audit.before as { priceThb: number; }).priceThb, 100);
  assert.equal((audit.after as { priceThb: number; }).priceThb, 90);
  await assert.rejects(f.ops.perform(f.actorId, "owner-set-price", input), StaleOwnerWrite);
  await assert.rejects(f.ops.perform(f.actorId, "owner-set-price", { ...input, expected: await f.snap(), priceThb: 1000 }), /90%/);
  await assert.rejects(f.ops.perform(f.actorId, "owner-set-price", { ...input, priceThb: 0 }));
  await f.db.update(user).set({ role: "shopper" }).where(eq(user.id, f.actorId));
  await assert.rejects(f.ops.perform(f.actorId, "owner-set-price", { ...input, expected: await f.snap() }), OwnerRequired);
}));
for (const mode of ["set", "adjust"] as const) test(`stock ${mode} validates bounds, preserves concurrent checkout changes and audits`, dbOptions, async () => run(async (f) => {
  const expected = await f.snap();
  await f.ops.perform(f.actorId, "owner-set-stock", { productId: f.ids[0]!, expected, mode, quantity: mode === "set" ? 5 : -5 });
  assert.equal((await f.row()).stock, 5);
  await f.audit("owner-set-stock");
  await assert.rejects(f.ops.perform(f.actorId, "owner-set-stock", { productId: f.ids[0]!, expected, mode, quantity: 4 }), StaleOwnerWrite);
  for (const quantity of [-100, 10001]) await assert.rejects(f.ops.perform(f.actorId, "owner-set-stock", { productId: f.ids[0]!, expected: await f.snap(), mode, quantity }));
}));
test("copy edit sanitizes and audits, refuses long names and stale copy", dbOptions, async () => run(async (f) => {
  const input = { productId: f.ids[0]!, expected: await f.snap(), field: "nameTh" as const, text: "<b>ชื่อใหม่</b>\u0000" };
  await f.ops.perform(f.actorId, "owner-edit-product-copy", input);
  assert.equal((await f.row()).nameTh, "ชื่อใหม่");
  await f.audit("owner-edit-product-copy");
  await assert.rejects(f.ops.perform(f.actorId, "owner-edit-product-copy", input), StaleOwnerWrite);
  await assert.rejects(f.ops.perform(f.actorId, "owner-edit-product-copy", { ...input, expected: await f.snap(), text: "x".repeat(161) }));
}));
test("fulfil only paid orders with compare-and-set and audit", dbOptions, async () => run(async (f) => {
  const id = await f.order("paid");
  await f.ops.perform(f.actorId, "owner-update-order", { orderId: id, expectedStatus: "paid", action: "fulfil" });
  const [row] = await f.db.select().from(orders).where(eq(orders.id, id));
  assert.equal(row?.status, "fulfilled"); assert.ok(row?.fulfilledAt);
  assert.equal((await f.row()).stock, 10);
  await f.audit("owner-update-order");
  await assert.rejects(f.ops.perform(f.actorId, "owner-update-order", { orderId: id, expectedStatus: "paid", action: "fulfil" }), StaleOwnerWrite);
}));
test("cancel only new orders, return stock once and log status change", dbOptions, async () => run(async (f) => {
  const id = await f.order();
  const input = { orderId: id, expectedStatus: "new" as const, action: "cancel" as const };
  await f.ops.perform(f.actorId, "owner-update-order", input);
  assert.equal((await f.row()).stock, 12);
  const [row] = await f.db.select().from(orders).where(eq(orders.id, id));
  assert.equal(row?.status, "cancelled"); assert.ok(row?.cancelledAt);
  const audit = await f.audit("owner-update-order");
  assert.deepEqual(audit.before, { status: "new" }); assert.deepEqual(audit.after, { status: "cancelled" });
  await assert.rejects(f.ops.perform(f.actorId, "owner-update-order", input), StaleOwnerWrite);
  assert.equal((await f.row()).stock, 12);
}));
test("illegal order transitions cannot fulfil new or cancel paid orders", dbOptions, async () => run(async (f) => {
  const id = await f.order("paid");
  await assert.rejects(f.ops.perform(f.actorId, "owner-update-order", { orderId: id, expectedStatus: "paid", action: "cancel" }), /Illegal/);
  const unpaid = await f.order();
  await assert.rejects(f.ops.perform(f.actorId, "owner-update-order", { orderId: unpaid, expectedStatus: "new", action: "fulfil" }), /Illegal/);
  assert.equal((await f.row()).stock, 10);
}));
for (const scope of ["product", "category"] as const) test(`discount ${scope} creation/end update all prices and audit atomically`, dbOptions, async () => run(async (f) => {
  const expectedProducts = scope === "product" ? [await f.snap()] : await Promise.all(f.ids.map((id) => f.snap(id)));
  const input = { scope, target: scope === "product" ? f.ids[0]! : f.category, expectedProducts, percentOff: 10, labelTh: "ลดราคาทดลอง", labelEn: "Demo sale" };
  const result = await f.ops.perform(f.actorId, "owner-create-discount", input);
  assert.equal((await f.row()).priceThbSatang, 9000); assert.equal((await f.row()).compareAtThbSatang, 10000);
  assert.equal((await f.row(f.ids[1]!)).priceThbSatang, scope === "category" ? 9000 : 10000);
  await f.audit("owner-create-discount");
  await assert.rejects(f.ops.perform(f.actorId, "owner-create-discount", input), StaleOwnerWrite);
  const current = await Promise.all(expectedProducts.map((p) => f.snap(p.id)));
  await assert.rejects(f.ops.perform(f.actorId, "owner-set-price", { productId: f.ids[0]!, expected: current[0]!, priceThb: 80 }), /End the discount/);
  await f.ops.perform(f.actorId, "owner-end-discount", { discountId: result.targetId, expectedProducts: current });
  assert.equal((await f.row()).priceThbSatang, 10000); assert.equal((await f.row()).compareAtThbSatang, null);
  await f.audit("owner-end-discount");
  const [campaign] = await f.db.select().from(discounts).where(eq(discounts.id, result.targetId));
  assert.ok(campaign?.endedAt);
  await assert.rejects(f.ops.perform(f.actorId, "owner-end-discount", { discountId: result.targetId, expectedProducts: current }), StaleOwnerWrite);
}));
test("discount bounds, overlaps and incomplete category snapshots leave prices unchanged", dbOptions, async () => run(async (f) => {
  const expectedProducts = await Promise.all(f.ids.map((id) => f.snap(id)));
  const input = { scope: "category" as const, target: f.category, expectedProducts, percentOff: 10, labelTh: "ลดราคา", labelEn: "Sale" };
  for (const percentOff of [0, 71]) await assert.rejects(f.ops.perform(f.actorId, "owner-create-discount", { ...input, percentOff }));
  await assert.rejects(f.ops.perform(f.actorId, "owner-create-discount", { ...input, expectedProducts: [expectedProducts[0]!] }), StaleOwnerWrite);
  await f.ops.perform(f.actorId, "owner-create-discount", input);
  await assert.rejects(f.ops.perform(f.actorId, "owner-create-discount", { ...input, expectedProducts: await Promise.all(f.ids.map((id) => f.snap(id))) }), /already on sale/);
  assert.equal((await f.row()).priceThbSatang, 9000);
}));
test("approval dry run checks DB values without changing stock or audit", dbOptions, async () => run(async (f) => {
  const expected = await f.snap();
  const principal = { principalType: "user", principalId: `better-auth:${f.actorId}`, authenticator: "better-auth-owner", issuer: "eve-commerce-owner", attributes: { role: "owner" } };
  const input = { productId: f.ids[0]!, expected, mode: "set" as const, quantity: 5 };
  const policy = () => ownerApprovalPolicy({ current: principal, initiator: principal }, (actor) => f.ops.perform(actor, "owner-set-stock", input, { dryRun: true }));
  assert.equal(await policy(), "user-approval"); assert.equal(await policy(), "user-approval");
  assert.equal((await f.row()).stock, 10);
  assert.equal((await f.db.select().from(ownerAuditLog).where(eq(ownerAuditLog.actorId, f.actorId))).length, 0);
  await f.db.update(products).set({ stock: 9 }).where(eq(products.id, f.ids[0]!));
  const stale = await policy(); assert.equal(typeof stale === "object" && stale.type, "denied");
}));
test("cancel racing mock payment has one winner and returns stock only for cancellation", dbOptions, async () => run(async (f) => {
  const checkout = createCheckout(f.db, { origin: "http://127.0.0.1:3100", paymentLinkSecret: randomBytes(32).toString("hex") });
  await checkout.addToCart(f.shopperId, f.ids[0]!, 2);
  const created = await checkout.createOrder(f.shopperId, "123 Fake Street Bangkok 10110");
  assert.ok(created.ok); if (!created.ok) return;
  const token = decodeURIComponent(new URL(created.value.paymentUrl).pathname.split("/").pop()!);
  const results = await Promise.allSettled([
    f.ops.perform(f.actorId, "owner-update-order", { orderId: created.value.orderId, expectedStatus: "new", action: "cancel" }),
    checkout.markOrderPaidByToken(token),
  ]);
  const [row] = await f.db.select().from(orders).where(eq(orders.id, created.value.orderId));
  assert.ok(row?.status === "paid" || row?.status === "cancelled");
  assert.equal((await f.row()).stock, row.status === "cancelled" ? 10 : 8);
  const cancelSucceeded = results[0]?.status === "fulfilled";
  const paySucceeded = results[1]?.status === "fulfilled" && results[1].value.ok;
  assert.equal(Number(cancelSucceeded) + Number(paySucceeded), 1);
}));
test("owner reads mask addresses, return product snapshots and count fulfilled revenue", dbOptions, async () => run(async (f) => {
  const id = await f.order("paid", 2);
  await f.ops.perform(f.actorId, "owner-update-order", { orderId: id, expectedStatus: "paid", action: "fulfil" });
  const listed = await f.dashboard.ownerOrders("fulfilled");
  assert.equal(listed.find((o) => o.id === id)?.deliveryAddress, "123456•••");
  const lookup = await f.dashboard.productLookup(f.ids[0]);
  assert.equal(lookup.products[0]?.priceThb, 100);
  assert.ok((await f.dashboard.salesSummary()).revenueThb >= 200);
  assert.ok((await f.dashboard.lowStock(10)).some((p) => p.id === f.ids[0]));
}));
test("revalidation is harmless outside a Next request", async () => { await revalidateStore(["fake-product"]); });

test("discount end rejects stale snapshots while the campaign stays active", dbOptions, async () => run(async (f) => {
  const created = await f.ops.perform(f.actorId, "owner-create-discount", {
    scope: "product", target: f.ids[0]!, percentOff: 20, labelTh: "ลดราคา", labelEn: "Sale", expectedProducts: [await f.snap()],
  });
  const expectedProducts = [await f.snap()];
  await f.db.update(products).set({ stock: 9 }).where(eq(products.id, f.ids[0]!));
  await assert.rejects(f.ops.perform(f.actorId, "owner-end-discount", { discountId: created.targetId, expectedProducts }), StaleOwnerWrite);
  assert.equal((await f.row()).priceThbSatang, 8000);
  const [campaign] = await f.db.select().from(discounts).where(eq(discounts.id, created.targetId));
  assert.equal(campaign?.endedAt, null);
}));
test("category discount rolls back every price and audit when one product is already on sale", dbOptions, async () => run(async (f) => {
  await f.db.update(products).set({ compareAtThbSatang: 11000 }).where(eq(products.id, f.ids[1]!));
  await assert.rejects(f.ops.perform(f.actorId, "owner-create-discount", {
    scope: "category", target: f.category, percentOff: 10, labelTh: "ลดราคา", labelEn: "Sale",
    expectedProducts: await Promise.all(f.ids.map((id) => f.snap(id))),
  }), /already on sale/);
  assert.equal((await f.row()).priceThbSatang, 10000);
  assert.equal((await f.row()).compareAtThbSatang, null);
  assert.equal((await f.db.select().from(ownerAuditLog).where(eq(ownerAuditLog.actorId, f.actorId))).length, 0);
}));

test("cancel caps returned stock at 10000 and cannot return it twice", dbOptions, async () => run(async (f) => {
  await f.db.update(products).set({ stock: 9999 }).where(eq(products.id, f.ids[0]!));
  const orderId = await f.order("new", 5);
  const input = { orderId, expectedStatus: "new" as const, action: "cancel" as const };
  await f.ops.perform(f.actorId, "owner-update-order", input);
  assert.equal((await f.row()).stock, 10000);
  await assert.rejects(f.ops.perform(f.actorId, "owner-update-order", input), StaleOwnerWrite);
  assert.equal((await f.row()).stock, 10000);
}));

test("discount policy and write reject rounded prices at or above the original", dbOptions, async () => run(async (f) => {
  for (const priceThbSatang of [50, 100, 101, 150]) {
    await f.db.update(products).set({ priceThbSatang, compareAtThbSatang: null }).where(eq(products.id, f.ids[0]!));
    const input = { scope: "product" as const, target: f.ids[0]!, percentOff: 1, labelTh: "ลดราคา", labelEn: "Sale", expectedProducts: [await f.snap()] };
    const auth = { current: { principalType: "user", principalId: `better-auth:${f.actorId}`, authenticator: "better-auth-owner", issuer: "eve-commerce-owner", attributes: { role: "owner" } } };
    const policy = await ownerApprovalPolicy({ ...auth, initiator: auth.current }, () => f.ops.perform(f.actorId, "owner-create-discount", input, { dryRun: true }));
    const sale = salePriceSatang(priceThbSatang, 1);
    if (sale >= priceThbSatang) {
      assert.equal(typeof policy === "object" && policy.type, "denied");
      await assert.rejects(f.ops.perform(f.actorId, "owner-create-discount", input), InvalidOwnerWrite);
      assert.equal((await f.row()).compareAtThbSatang, null);
    } else {
      assert.equal(policy, "user-approval");
      await f.ops.perform(f.actorId, "owner-create-discount", input);
      assert.equal((await f.row()).priceThbSatang, sale);
    }
  }
}));

function ownerToolContext(f: { actorId: string; }, sessionId: string, callId: string) {
  const principal = { principalType: "user", principalId: `better-auth:${f.actorId}`, authenticator: "better-auth-owner", issuer: "eve-commerce-owner", attributes: { role: "owner" } };
  return { session: { id: sessionId, auth: { current: principal, initiator: principal } }, callId } as never;
}
async function auditFor(f: { db: Awaited<ReturnType<typeof fixture>>["db"]; actorId: string; }) {
  return f.db.select().from(ownerAuditLog).where(eq(ownerAuditLog.actorId, f.actorId));
}

test("a re-delivered approved execution never applies twice, even after the snapshot comes back (AP4 ABA)", dbOptions, async () => run(async (f) => {
  const tools = createOwnerTools(f.db, async () => { });
  const execute = tools["owner-set-stock"].execute as (input: unknown, ctx: never) => Promise<{ applied: boolean; replayed: boolean; changedProductIds: string[]; }>;
  await f.db.update(products).set({ stock: 1 }).where(eq(products.id, f.ids[0]!));
  const input = { productId: f.ids[0]!, expected: await f.snap(), mode: "adjust" as const, quantity: 1 };
  const ctx = ownerToolContext(f, `session-${randomUUID()}`, "call-1");
  const first = await execute(input, ctx);
  assert.equal(first.applied, true);
  assert.equal(first.replayed, false);
  assert.equal((await f.row()).stock, 2);
  // A shopper order takes the unit back: the product returns to the exact values the approval showed.
  await f.db.update(products).set({ stock: 1 }).where(eq(products.id, f.ids[0]!));
  const replay = await execute(input, ctx);
  // The change is in effect (the card must not show it as failed), but this delivery wrote nothing.
  assert.equal(replay.applied, true);
  assert.equal(replay.replayed, true);
  assert.deepEqual(replay.changedProductIds, [f.ids[0]!]);
  assert.equal((await f.row()).stock, 1);
  const rows = await auditFor(f);
  assert.equal(rows.length, 1);
  assert.match(rows[0]?.interactionId ?? "", /^session-[0-9a-f-]+:call-1$/);
  // The same call id in another session is a different interaction.
  const other = await execute(input, ownerToolContext(f, `session-${randomUUID()}`, "call-1"));
  assert.equal(other.replayed, false);
  assert.equal((await f.row()).stock, 2);
}));

test("concurrent duplicate deliveries of one approved execution apply once (AP4)", dbOptions, async () => run(async (f) => {
  const tools = createOwnerTools(f.db, async () => { });
  const execute = tools["owner-set-price"].execute as (input: unknown, ctx: never) => Promise<{ applied: boolean; replayed: boolean; }>;
  const input = { productId: f.ids[0]!, expected: await f.snap(), priceThb: 120 };
  const ctx = ownerToolContext(f, `session-${randomUUID()}`, "call-price");
  const results = await Promise.allSettled([execute(input, ctx), execute(input, ctx), execute(input, ctx)]);
  const wrote = results.filter((r) => r.status === "fulfilled" && r.value.applied && !r.value.replayed);
  assert.equal(wrote.length, 1);
  assert.ok(results.every((r) => r.status === "fulfilled" && r.value.applied), "every delivery reports the change as in effect");
  assert.equal((await f.row()).priceThbSatang, 12000);
  assert.equal((await auditFor(f)).length, 1);
  // Back to the shown price: the replay must still be refused.
  await f.db.update(products).set({ priceThbSatang: 10000 }).where(eq(products.id, f.ids[0]!));
  const replay = await execute(input, ctx);
  assert.equal(replay.replayed, true);
  assert.equal((await f.row()).priceThbSatang, 10000);
  assert.equal((await auditFor(f)).length, 1);
}));

test("the audit log refuses a second row for one interaction id (AP4 DB backstop)", dbOptions, async () => run(async (f) => {
  const interactionId = `session-${randomUUID()}:call-db`;
  const row = { actorId: f.actorId, tool: "owner-set-stock", targetType: "product", targetId: f.ids[0]!, input: {}, before: {}, after: {}, status: "applied", interactionId };
  await f.db.insert(ownerAuditLog).values({ id: randomUUID(), ...row });
  await assert.rejects(f.db.insert(ownerAuditLog).values({ id: randomUUID(), ...row }), (error: unknown) => {
    const code = (error as { code?: string; cause?: { code?: string; }; }).cause?.code ?? (error as { code?: string; }).code;
    return code === "23505";
  });
  await f.db.insert(ownerAuditLog).values([{ id: randomUUID(), ...row, interactionId: null }, { id: randomUUID(), ...row, interactionId: null }]);
}));

async function waitForLockWait(db: Awaited<ReturnType<typeof fixture>>["db"], pattern: string) {
  for (let i = 0; i < 200; i++) {
    const { rows } = await db.$client.query("select count(*)::int as n from pg_stat_activity where wait_event_type = 'Lock' and query ilike $1", [pattern]);
    if (rows[0]?.n > 0) return;
    await new Promise((resolve) => setTimeout(resolve, 10));
  }
  throw new Error(`no backend waited on a lock for ${pattern}`);
}

test("a delivery racing an uncommitted duplicate is rolled back by the unique index and replays (AP4 race)", dbOptions, async () => run(async (f) => {
  const interactionId = `session-${randomUUID()}:call-race`;
  const input = { productId: f.ids[0]!, expected: await f.snap(), mode: "adjust" as const, quantity: 1 };
  const holder = await f.db.$client.connect();
  try {
    // Another delivery of the same call has written its audit row but not committed yet.
    await holder.query("BEGIN");
    await holder.query("INSERT INTO owner_audit_log (id, actor_id, tool, target_type, target_id, input, before, after, status, interaction_id) VALUES ($1, $2, 'owner-set-stock', 'product', $3, '{}', $4, $5, 'applied', $6)",
      [randomUUID(), f.actorId, f.ids[0]!, JSON.stringify(input.expected), JSON.stringify({ ...input.expected, stock: 11 }), interactionId]);
    const pending = f.ops.perform(f.actorId, "owner-set-stock", input, { interactionId });
    await waitForLockWait(f.db, "%insert into \"owner_audit_log\"%");
    await holder.query("COMMIT");
    const result = await pending;
    assert.equal(result.replayed, true);
    assert.equal(result.applied, true);
    assert.deepEqual(result.changedProductIds, [f.ids[0]!]);
  } finally {
    await holder.query("ROLLBACK").catch(() => { });
    holder.release();
  }
  assert.equal((await f.row()).stock, 10, "the racing write was rolled back");
  assert.equal((await f.db.select().from(ownerAuditLog).where(eq(ownerAuditLog.interactionId, interactionId))).length, 1);
}));

test("a replayed order cancel revalidates the cancelled order's products", dbOptions, async () => run(async (f) => {
  const orderId = await f.order("new", 2);
  const input = { orderId, expectedStatus: "new" as const, action: "cancel" as const };
  const interactionId = `session-${randomUUID()}:call-cancel`;
  const first = await f.ops.perform(f.actorId, "owner-update-order", input, { interactionId });
  assert.equal(first.replayed, false);
  const replay = await f.ops.perform(f.actorId, "owner-update-order", input, { interactionId });
  assert.equal(replay.replayed, true);
  assert.deepEqual(replay.changedProductIds, [f.ids[0]!]);
  assert.equal((await f.row()).stock, 12, "stock returned once");
}));

test("owner tool execute refuses a call without a durable interaction id", dbOptions, async () => run(async (f) => {
  const tools = createOwnerTools(f.db, async () => { });
  const execute = tools["owner-set-stock"].execute as (input: unknown, ctx: never) => Promise<unknown>;
  const input = { productId: f.ids[0]!, expected: await f.snap(), mode: "adjust" as const, quantity: 1 };
  await assert.rejects(execute(input, ownerToolContext(f, "", "call-x")));
  await assert.rejects(execute(input, ownerToolContext(f, "session-x", "")));
  assert.equal((await f.row()).stock, 10);
  assert.equal((await auditFor(f)).length, 0);
}));
