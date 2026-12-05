import nextEnv from "@next/env";
import { and, eq, inArray, isNull } from "drizzle-orm";
import { drizzle } from "drizzle-orm/node-postgres";
import { Pool } from "pg";
import { catalogSeedProducts } from "../lib/catalog/seed-data.ts";
import { products } from "../lib/db/schema/catalog.ts";
import { discounts, ownerAuditLog } from "../lib/db/schema/admin.ts";
import { orders } from "../lib/db/schema/commerce.ts";
import { demoAddressForIndex } from "../lib/commerce/demo-addresses.ts";

nextEnv.loadEnvConfig(process.cwd());
const connectionString = process.env.DATABASE_URL;
if (!connectionString || new URL(connectionString).hostname !== "127.0.0.1") {
  throw new Error("Demo restore requires the local database at 127.0.0.1.");
}
const pool = new Pool({ connectionString });
try {
  const db = drizzle({ client: pool });
  const ids = catalogSeedProducts.map((p) => p.id);
  const restored = await db.transaction(async (tx) => {
    const campaigns = await tx.select().from(discounts).where(isNull(discounts.endedAt)).orderBy(discounts.id).for("update");
    const affected = campaigns.filter((c) => c.items.some((p) => ids.includes(p.id)));
    if (affected.some((c) => c.items.some((p) => !ids.includes(p.id)))) {
      throw new Error("End campaigns containing other demo products before restoring.");
    }
    const before = await tx.select().from(products).where(inArray(products.id, ids)).orderBy(products.id).for("update");
    for (const seed of catalogSeedProducts) {
      await tx.update(products).set({
        nameTh: seed.nameTh, nameEn: seed.nameEn,
        descriptionTh: seed.descriptionTh, descriptionEn: seed.descriptionEn,
        priceThbSatang: seed.priceThbSatang, stock: seed.stock,
        compareAtThbSatang: null, updatedAt: new Date(),
      }).where(eq(products.id, seed.id));
    }
    if (affected.length) await tx.update(discounts).set({ endedAt: new Date() })
      .where(and(inArray(discounts.id, affected.map((c) => c.id)), isNull(discounts.endedAt)));
    const demoOrders = await tx.select({ id: orders.id }).from(orders).orderBy(orders.createdAt, orders.id).for("update");
    for (const [index, order] of demoOrders.entries()) {
      await tx.update(orders).set({ deliveryAddress: demoAddressForIndex(index) }).where(eq(orders.id, order.id));
    }
    const after = await tx.select().from(products).where(inArray(products.id, ids));
    await tx.insert(ownerAuditLog).values({
      id: crypto.randomUUID(), actorId: "local:operator", tool: "demo-restore", targetType: "catalog", targetId: "seed-products",
      input: { productIds: ids }, before, after, status: "applied",
    });
    return { products: before.length, addresses: demoOrders.length };
  }, { isolationLevel: "serializable" });
  console.info(`Restored ${restored.products} existing fake products and ${restored.addresses} demo order addresses. No rows were deleted.`);
} finally { await pool.end(); }
