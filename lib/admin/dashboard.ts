import { and, count, desc, eq, gte, ilike, inArray, isNull, lte, or, sql, sum } from "drizzle-orm";
import type { NodePgDatabase } from "drizzle-orm/node-postgres";
import { products } from "../db/schema/catalog.ts";
import { orders, orderItems, type OrderStatus } from "../db/schema/commerce.ts";
import { discounts, ownerAuditLog } from "../db/schema/admin.ts";
import { productSnapshot } from "./store-ops.ts";
import { ilikeContainsPattern } from "../catalog/query.ts";

export function salesWindow(period: "today" | "7d" | "30d", now = new Date()) {
  if (period !== "today") return new Date(now.getTime() - (period === "7d" ? 7 : 30) * 86400000);
  const bangkokDate = new Intl.DateTimeFormat("en-CA", { timeZone: "Asia/Bangkok", year: "numeric", month: "2-digit", day: "2-digit" }).format(now);
  return new Date(`${bangkokDate}T00:00:00+07:00`);
}
export function createDashboard<T extends Record<string, unknown>>(db: NodePgDatabase<T>) {
  async function salesSummary(period: "today" | "7d" | "30d" = "today", now = new Date()) {
    const start = salesWindow(period, now);
    const [revenue] = await db.select({ revenue: sum(orders.totalThbSatang), count: count() }).from(orders)
      .where(and(inArray(orders.status, ["paid", "fulfilled"]), gte(orders.paidAt, start), lte(orders.paidAt, now)));
    const statuses = await db.select({ status: orders.status, count: count() }).from(orders)
      .where(and(gte(orders.createdAt, start), lte(orders.createdAt, now))).groupBy(orders.status);
    const revenueSatang = Number(revenue?.revenue ?? 0);
    const paidCount = Number(revenue?.count ?? 0);
    return {
      period, timeZone: "Asia/Bangkok", start: start.toISOString(), revenueThb: revenueSatang / 100, paidCount,
      averageOrderThb: paidCount ? revenueSatang / paidCount / 100 : 0,
      ordersByStatus: { new: 0, paid: 0, fulfilled: 0, cancelled: 0, ...Object.fromEntries(statuses.map((r) => [r.status, r.count])) }
    };
  }
  async function lowStock(threshold = 5) {
    if (!Number.isInteger(threshold) || threshold < 0 || threshold > 10000) throw new Error("Invalid threshold");
    return db.select({ id: products.id, nameTh: products.nameTh, nameEn: products.nameEn, stock: products.stock, sku: products.sku })
      .from(products).where(lte(products.stock, threshold)).orderBy(products.stock, products.id).limit(100);
  }
  async function ownerOrders(status?: OrderStatus) {
    return db.select({
      id: orders.id, status: orders.status, totalThbSatang: orders.totalThbSatang,
      deliveryAddress: sql<string>`left(${orders.deliveryAddress}, 6) || '•••'`,
      createdAt: orders.createdAt, paidAt: orders.paidAt, fulfilledAt: orders.fulfilledAt, cancelledAt: orders.cancelledAt,
    }).from(orders).where(status ? eq(orders.status, status) : undefined).orderBy(desc(orders.createdAt)).limit(50);
  }
  async function productLookup(query = "") {
    const pattern = ilikeContainsPattern(query);
    const rows = await db.select().from(products).where(pattern ? or(eq(products.id, query), eq(products.sku, query), ilike(products.nameTh, pattern), ilike(products.nameEn, pattern)) : undefined).orderBy(products.id).limit(100);
    const campaigns = await db.select().from(discounts).where(isNull(discounts.endedAt)).orderBy(desc(discounts.createdAt)).limit(100);
    return {
      products: rows.map((p) => ({ ...productSnapshot(p), sku: p.sku, category: p.category })),
      activeDiscounts: campaigns.filter((c) => c.items.some((p) => rows.some((r) => r.id === p.id)))
    };
  }
  async function overview() {
    const now = new Date();
    const [sales, low, topProducts, recentActions] = await Promise.all([
      salesSummary("today", now), lowStock(),
      db.select({ productId: orderItems.productId, nameTh: sql<string>`max(${orderItems.nameTh})`, nameEn: sql<string>`max(${orderItems.nameEn})`, quantity: sum(orderItems.quantity) }).from(orderItems)
        .innerJoin(orders, eq(orderItems.orderId, orders.id))
        .where(and(inArray(orders.status, ["paid", "fulfilled"]), gte(orders.paidAt, salesWindow("30d", now)), lte(orders.paidAt, now)))
        .groupBy(orderItems.productId).orderBy(desc(sum(orderItems.quantity))).limit(5),
      db.select({ id: ownerAuditLog.id, tool: ownerAuditLog.tool, targetType: ownerAuditLog.targetType, targetId: ownerAuditLog.targetId, before: ownerAuditLog.before, after: ownerAuditLog.after, input: ownerAuditLog.input, status: ownerAuditLog.status, createdAt: ownerAuditLog.createdAt })
        .from(ownerAuditLog).orderBy(desc(ownerAuditLog.createdAt)).limit(10),
    ]);
    return { sales, lowStock: low, topProducts, recentActions };
  }
  return { salesSummary, lowStock, ownerOrders, productLookup, overview };
}
