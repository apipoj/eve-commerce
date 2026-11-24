import nextEnv from "@next/env";
import { drizzle } from "drizzle-orm/node-postgres";
import { Pool } from "pg";
import { catalogSeedProducts } from "../lib/catalog/seed-data.ts";
import { products } from "../lib/db/schema/catalog.ts";

nextEnv.loadEnvConfig(process.cwd());

const url = process.env.DATABASE_URL ?? process.env.DATABASE_URL_UNPOOLED;
if (!url) {
  throw new Error("Set DATABASE_URL or DATABASE_URL_UNPOOLED before seeding.");
}

const pool = new Pool({ connectionString: url });
const db = drizzle({ client: pool });

try {
  await db.delete(products);
  await db.insert(products).values(catalogSeedProducts);
  console.info(`Seeded ${catalogSeedProducts.length} catalog products.`);
} finally {
  await pool.end();
}
