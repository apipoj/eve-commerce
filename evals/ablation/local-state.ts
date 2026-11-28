import { Pool } from "pg";
import { localDeveloperUserId } from "../../lib/auth/scope.ts";
import { defaultAgentName } from "../../lib/shoppers/agent-name-schema.ts";
import { catalogSeedProducts } from "../../lib/catalog/seed-data.ts";

export function assertLocalDatabase(value: string | undefined): string {
  let url: URL;
  try { url = new URL(value ?? ""); } catch { throw new Error("Ablation requires DATABASE_URL at 127.0.0.1:54329."); }
  // pg accepts routing overrides such as ?host= elsewhere in the URL. Reject
  // query parameters entirely so checking the authority cannot be bypassed.
  if (!["postgres:", "postgresql:"].includes(url.protocol) || url.hostname !== "127.0.0.1" || url.port !== "54329" || url.search || url.hash) {
    throw new Error("Refusing ablation database access: DATABASE_URL must use 127.0.0.1:54329.");
  }
  return value!;
}

export function localPool() {
  return new Pool({ connectionString: assertLocalDatabase(process.env.DATABASE_URL), connectionTimeoutMillis: 3000, max: 1 });
}

/** Runs before creating any session, on every attempt (including --repeat). */
export async function resetLocalShopper() {
  const pool = localPool();
  const client = await pool.connect().catch(async (error) => { await pool.end(); throw error; });
  try {
    await client.query("BEGIN");
    // Reserved stock belongs to both unpaid and paid orders. No other shopper
    // or product stock is reset. This transaction is safe to run repeatedly.
    await client.query(`UPDATE products p SET stock = p.stock + reserved.quantity
      FROM (SELECT oi.product_id, SUM(oi.quantity)::integer AS quantity
        FROM order_items oi JOIN orders o ON o.id = oi.order_id
        WHERE o.shopper_id = $1 AND o.status <> 'cancelled' GROUP BY oi.product_id) reserved
      WHERE p.id = reserved.product_id`, [localDeveloperUserId]);
    await client.query("DELETE FROM order_items WHERE order_id IN (SELECT id FROM orders WHERE shopper_id = $1)", [localDeveloperUserId]);
    await client.query("DELETE FROM orders WHERE shopper_id = $1", [localDeveloperUserId]);
    await client.query("DELETE FROM cart_items WHERE shopper_id = $1", [localDeveloperUserId]);
    await client.query("DELETE FROM workstreams WHERE shopper_id = $1", [localDeveloperUserId]);
    // Fresh migrated databases have no catalog rows. Insert missing fake seed
    // products without changing existing stock or touching other shoppers.
    for (const product of catalogSeedProducts) {
      await client.query(`INSERT INTO products (id, sku, category, name_th, name_en, description_th,
        description_en, keywords, price_thb_satang, stock) VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10)
        ON CONFLICT (id) DO NOTHING`, [product.id, product.sku, product.category, product.nameTh,
        product.nameEn, product.descriptionTh, product.descriptionEn, product.keywords, product.priceThbSatang, product.stock]);
    }
    await client.query(`INSERT INTO shoppers (id, agent_name) VALUES ($1, $2)
      ON CONFLICT (id) DO UPDATE SET agent_name = $2, model_id = NULL,
      first_name = NULL, last_name = NULL, email = NULL, phone = NULL, date_of_birth = NULL,
      address_line_1 = NULL, address_line_2 = NULL, city = NULL, region = NULL,
      postal_code = NULL, country_code = NULL`, [localDeveloperUserId, defaultAgentName]);
    await client.query("COMMIT");
  } catch (error) {
    await client.query("ROLLBACK");
    throw error;
  } finally {
    client.release();
    await pool.end();
  }
}

export async function localCart() {
  const pool = localPool();
  try {
    return (await pool.query<{ product_id: string; quantity: number }>(
      "SELECT product_id, quantity FROM cart_items WHERE shopper_id = $1", [localDeveloperUserId],
    )).rows;
  } finally { await pool.end(); }
}
