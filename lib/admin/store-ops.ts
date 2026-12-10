import { and, eq, inArray, isNull, sql } from "drizzle-orm";
import type { NodePgDatabase } from "drizzle-orm/node-postgres";
import { user } from "../db/schema/auth.ts";
import { products } from "../db/schema/catalog.ts";
import { orderItems, orders } from "../db/schema/commerce.ts";
import { discounts, ownerAuditLog } from "../db/schema/admin.ts";
import { operationSchemas, plainProductText, type OperationInputs, type OperationName, type ProductSnapshot } from "./store-input.ts";
import { ownerRoleEnabled, type DemoConfig } from "./demo-owner-policy.ts";
import { salePriceSatang } from "../catalog/pricing.ts";

type Product = typeof products.$inferSelect;
export function productSnapshot(p: Product): ProductSnapshot {
  return {
    id: p.id, nameTh: p.nameTh, nameEn: p.nameEn, descriptionTh: p.descriptionTh, descriptionEn: p.descriptionEn,
    priceThb: p.priceThbSatang / 100, compareAtPriceThb: p.compareAtThbSatang === null ? null : p.compareAtThbSatang / 100, stock: p.stock
  };
}
export const STALE_MESSAGE = "ข้อมูลเปลี่ยนแล้ว กรุณาอ่านใหม่ / Stale, re-read before changing";
export class StaleOwnerWrite extends Error { constructor() { super(STALE_MESSAGE); } }
export class OwnerRequired extends Error { constructor() { super("สำหรับเจ้าของร้านเท่านั้น / Owner access required"); } }
export class InvalidOwnerWrite extends Error {}
export class OwnerTargetNotFound extends Error {}

function assertSnapshot(row: Product, expected: ProductSnapshot) {
  const current = productSnapshot(row);
  if (Object.keys(current).some((key) => current[key as keyof ProductSnapshot] !== expected[key as keyof ProductSnapshot])) throw new StaleOwnerWrite();
}
type AuditRow = typeof ownerAuditLog.$inferSelect;
export const INTERACTION_UNIQUE_INDEX = "owner_audit_log_interaction_id_key";
function isInteractionConflict(error: unknown) {
  for (let e = error as { code?: string; constraint?: string; cause?: unknown; } | undefined; e; e = e.cause as typeof e) {
    if (e.code === "23505" && e.constraint === INTERACTION_UNIQUE_INDEX) return true;
  }
  return false;
}
function productCas(row: Product) {
  return and(eq(products.id, row.id), eq(products.stock, row.stock), eq(products.priceThbSatang, row.priceThbSatang),
    row.compareAtThbSatang === null ? isNull(products.compareAtThbSatang) : eq(products.compareAtThbSatang, row.compareAtThbSatang),
    eq(products.nameTh, row.nameTh), eq(products.nameEn, row.nameEn), eq(products.descriptionTh, row.descriptionTh), eq(products.descriptionEn, row.descriptionEn));
}

export function createStoreOps<T extends Record<string, unknown>>(db: NodePgDatabase<T>, config: DemoConfig = process.env) {
  async function perform<K extends OperationName>(actorId: string, name: K, rawInput: OperationInputs[K], options: { dryRun?: boolean; interactionId?: string; } = {}) {
    const input = operationSchemas[name].parse(rawInput);
    const interactionId = options.dryRun ? undefined : options.interactionId;
    async function recorded() {
      if (!interactionId) return undefined;
      const [prior] = await db.select().from(ownerAuditLog).where(eq(ownerAuditLog.interactionId, interactionId)).limit(1);
      return prior;
    }
    // The change is in effect (applied: true) but this delivery wrote nothing (replayed: true).
    // The ids are rebuilt from the audit row so the storefront is revalidated again.
    async function replayed(prior: AuditRow) {
      if (prior.actorId !== actorId || prior.tool !== name) throw new InvalidOwnerWrite("คำขอนี้ถูกใช้แล้ว / This approval was already used");
      let changedProductIds: string[] = [];
      if (prior.targetType === "product") changedProductIds = [prior.targetId];
      else if (prior.targetType === "discount" && Array.isArray(prior.before)) changedProductIds = (prior.before as ProductSnapshot[]).map((p) => p.id);
      else if ((prior.after as { status?: string; } | null)?.status === "cancelled") {
        const lines = await db.select({ productId: orderItems.productId }).from(orderItems).where(eq(orderItems.orderId, prior.targetId)).orderBy(orderItems.productId);
        changedProductIds = lines.map((line) => line.productId);
      }
      return { applied: true, replayed: true, targetId: prior.targetId, before: prior.before, after: prior.after, changedProductIds };
    }
    return db.transaction(async (tx) => {
      // Lock role while applying so a concurrent revocation cannot authorize half a write.
      const [actor] = await tx.select({ role: user.role }).from(user).where(eq(user.id, actorId)).for("share");
      if (actor?.role !== "owner" || !ownerRoleEnabled(actorId, config)) throw new OwnerRequired();
      // eve delivers an approved call at least once: a re-delivery returns the recorded result and never writes again.
      if (interactionId) {
        const [prior] = await tx.select().from(ownerAuditLog).where(eq(ownerAuditLog.interactionId, interactionId)).limit(1);
        if (prior) return replayed(prior);
      }
      let before: unknown;
      let after: unknown;
      let targetType = "product";
      let targetId = "";
      const changedProductIds: string[] = [];

      async function change(row: Product, values: Partial<typeof products.$inferInsert>) {
        changedProductIds.push(row.id);
        if (options.dryRun) return { ...row, ...values };
        const [updated] = await tx.update(products).set({ ...values, updatedAt: new Date() }).where(productCas(row)).returning();
        if (!updated) throw new StaleOwnerWrite();
        return updated;
      }
      if ("productId" in input) {
        if (input.expected.id !== input.productId) throw new StaleOwnerWrite();
        const [row] = await tx.select().from(products).where(eq(products.id, input.productId)).for("update");
        if (!row) throw new StaleOwnerWrite();
        assertSnapshot(row, input.expected);
        targetId = row.id;
        before = productSnapshot(row);
        if ("priceThb" in input) {
          const price = Math.round(input.priceThb * 100);
          if (row.compareAtThbSatang !== null) throw new InvalidOwnerWrite("กรุณาจบส่วนลดก่อนเปลี่ยนราคา / End the discount first");
          if (Math.abs(price - row.priceThbSatang) > row.priceThbSatang * 0.9) throw new InvalidOwnerWrite("เปลี่ยนราคาได้ไม่เกิน 90% ต่อครั้ง / Price change limit is 90%");
          after = productSnapshot(await change(row, { priceThbSatang: price }));
        } else if ("mode" in input) {
          const stock = input.mode === "set" ? input.quantity : row.stock + input.quantity;
          if (stock < 0 || stock > 10_000) throw new InvalidOwnerWrite("จำนวนสินค้าต้องอยู่ระหว่าง 0 ถึง 10000 / Stock out of bounds");
          after = productSnapshot(await change(row, { stock }));
        } else if ("field" in input) {
          const text = plainProductText(input.text, input.field.startsWith("name") ? 160 : 2000);
          after = productSnapshot(await change(row, { [input.field]: text }));
        }
      } else if ("orderId" in input) {
        targetType = "order";
        targetId = input.orderId;
        const required = input.action === "fulfil" ? "paid" : "new";
        if (input.expectedStatus !== required) throw new InvalidOwnerWrite("เปลี่ยนสถานะนี้ไม่ได้ / Illegal order transition");
        const [row] = await tx.select().from(orders).where(eq(orders.id, input.orderId)).for("update");
        if (!row || row.status !== input.expectedStatus) throw new StaleOwnerWrite();
        before = { status: row.status };
        const status = input.action === "fulfil" ? "fulfilled" as const : "cancelled" as const;
        after = { status };
        if (!options.dryRun) {
          const now = new Date();
          const [updated] = await tx.update(orders).set({
            status, updatedAt: now,
            ...(status === "fulfilled" ? { fulfilledAt: now } : { cancelledAt: now }),
          }).where(and(eq(orders.id, row.id), eq(orders.status, required))).returning();
          if (!updated) throw new StaleOwnerWrite();
        }
        if (status === "cancelled") {
          const lines = await tx.select().from(orderItems).where(eq(orderItems.orderId, row.id)).orderBy(orderItems.productId);
          for (const line of lines) {
            changedProductIds.push(line.productId);
            if (!options.dryRun) {
              const returned = await tx.update(products).set({ stock: sql`least(10000, ${products.stock} + ${line.quantity})`, updatedAt: new Date() })
                .where(eq(products.id, line.productId)).returning({ id: products.id });
              if (!returned.length) throw new OwnerTargetNotFound("ไม่พบสินค้าเพื่อคืนสต็อก / Product missing for stock return");
            }
          }
        }
      } else {
        targetType = "discount";
        const expected = input.expectedProducts;
        if ("percentOff" in input) { plainProductText(input.labelTh, 120); plainProductText(input.labelEn, 120); }
        if (new Set(expected.map((p) => p.id)).size !== expected.length) throw new StaleOwnerWrite();
        let rows: Product[];
        if ("discountId" in input) {
          const [campaign] = await tx.select().from(discounts).where(eq(discounts.id, input.discountId)).for("update");
          if (!campaign || campaign.endedAt) throw new StaleOwnerWrite();
          targetId = campaign.id;
          rows = await tx.select().from(products).where(inArray(products.id, campaign.items.map((p) => p.id))).orderBy(products.id).for("update");
          for (const item of campaign.items) {
            const row = rows.find((p) => p.id === item.id);
            if (!row || row.priceThbSatang !== item.salePriceSatang || row.compareAtThbSatang !== item.originalPriceSatang) throw new StaleOwnerWrite();
          }
        } else {
          targetId = `discount_${crypto.randomUUID()}`;
          rows = await tx.select().from(products).where(input.scope === "product" ? eq(products.id, input.target) : eq(products.category, input.target)).orderBy(products.id).for("update");
        }
        if (rows.length !== expected.length || !rows.length) throw new StaleOwnerWrite();
        for (const row of rows) {
          const snapshot = expected.find((p) => p.id === row.id);
          if (!snapshot) throw new StaleOwnerWrite();
          assertSnapshot(row, snapshot);
        }
        before = rows.map(productSnapshot);
        const updated: Product[] = [];
        for (const row of rows) {
          if ("discountId" in input) {
            if (row.compareAtThbSatang === null) throw new StaleOwnerWrite();
            updated.push(await change(row, { priceThbSatang: row.compareAtThbSatang, compareAtThbSatang: null }));
          } else {
            if (row.compareAtThbSatang !== null) throw new InvalidOwnerWrite("สินค้ามีส่วนลดอยู่แล้ว / Product already on sale");
            const sale = salePriceSatang(row.priceThbSatang, input.percentOff);
            if (sale >= row.priceThbSatang) throw new InvalidOwnerWrite("ราคาหลังลดต้องต่ำกว่าราคาเดิม / Sale price must be below the original");
            updated.push(await change(row, { priceThbSatang: sale, compareAtThbSatang: row.priceThbSatang }));
          }
        }
        after = updated.map(productSnapshot);
        if (!options.dryRun) {
          if ("discountId" in input) {
            const [ended] = await tx.update(discounts).set({ endedAt: new Date() }).where(and(eq(discounts.id, input.discountId), isNull(discounts.endedAt))).returning();
            if (!ended) throw new StaleOwnerWrite();
          } else {
            await tx.insert(discounts).values({
              id: targetId, scope: input.scope,
              productId: input.scope === "product" ? input.target : null, category: input.scope === "category" ? input.target : null,
              percentOff: input.percentOff, labelTh: plainProductText(input.labelTh, 120), labelEn: plainProductText(input.labelEn, 120),
              items: rows.map((p, i) => ({ id: p.id, originalPriceSatang: p.priceThbSatang, salePriceSatang: updated[i]!.priceThbSatang })), createdBy: actorId
            });
          }
        }
      }
      if (!options.dryRun) await tx.insert(ownerAuditLog).values({
        id: crypto.randomUUID(), actorId, tool: name, targetType, targetId,
        input, before, after, status: "applied", interactionId
      });
      return { applied: !options.dryRun, replayed: false, targetId, before, after, changedProductIds };
    }).catch(async (error: unknown) => {
      // A concurrent delivery of the same call lost the race: the unique index on
      // owner_audit_log.interaction_id rolled back its whole write.
      if (!(error instanceof StaleOwnerWrite) && !isInteractionConflict(error)) throw error;
      const prior = await recorded();
      if (!prior) throw error;
      return replayed(prior);
    });
  }
  return { perform };
}
