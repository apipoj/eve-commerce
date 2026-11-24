import assert from "node:assert/strict";
import test from "node:test";
import { bahtToSatang, formatThb } from "./money.ts";
import { escapeIlikePattern, ilikeContainsPattern, normalizeSearchQuery } from "./query.ts";
import { catalogSeedProducts } from "./seed-data.ts";

test("seed catalog has 30 unique bilingual products in THB", () => {
  assert.equal(catalogSeedProducts.length, 30);
  const ids = new Set(catalogSeedProducts.map((product) => product.id));
  const skus = new Set(catalogSeedProducts.map((product) => product.sku));
  assert.equal(ids.size, 30);
  assert.equal(skus.size, 30);
  for (const product of catalogSeedProducts) {
    assert.ok(product.nameTh.length > 0);
    assert.ok(product.nameEn.length > 0);
    assert.ok(product.descriptionTh.length > 0);
    assert.ok(product.descriptionEn.length > 0);
    assert.ok(product.priceThbSatang > 0);
    assert.ok(product.stock >= 0);
    assert.match(product.nameTh, /[\u0E00-\u0E7F]/);
  }
});

test("seed catalog avoids well-known brand names", () => {
  const blob = catalogSeedProducts
    .map((product) => `${product.nameEn} ${product.nameTh} ${product.descriptionEn} ${product.descriptionTh}`)
    .join(" ")
    .toLowerCase();
  for (const brand of ["nike", "adidas", "apple", "samsung", "coca-cola", "iphone", "sony"]) {
    assert.equal(blob.includes(brand), false, brand);
  }
});

test("formats satang as Thai baht", () => {
  assert.ok(formatThb(bahtToSatang(1500)).includes("1,500"));
  assert.equal(bahtToSatang(199), 19900);
});

test("builds a safe ILIKE contains pattern for Thai and English queries", () => {
  assert.equal(normalizeSearchQuery("  ผ้าขนหนู  "), "ผ้าขนหนู");
  assert.equal(ilikeContainsPattern("ผ้าขนหนู"), "%ผ้าขนหนู%");
  assert.equal(ilikeContainsPattern("  towel  "), "%towel%");
  assert.equal(escapeIlikePattern("100%_off"), "100\\%\\_off");
  assert.equal(ilikeContainsPattern("   "), undefined);
});

const databaseUrl = process.env.DATABASE_URL ?? process.env.DATABASE_URL_UNPOOLED;

test(
  "searches the catalog in Thai and English against Postgres",
  { skip: databaseUrl ? false : "DATABASE_URL is not set" },
  async () => {
    const { default: nextEnv } = await import("@next/env");
    nextEnv.loadEnvConfig(process.cwd());
    const url = process.env.DATABASE_URL ?? process.env.DATABASE_URL_UNPOOLED;
    if (!url) throw new Error("DATABASE_URL missing after env load");
    const { Pool } = await import("pg");
    const { ilikeContainsPattern } = await import("./query.ts");
    const pool = new Pool({ connectionString: url });
    try {
      const search = async (query: string) => {
        const pattern = ilikeContainsPattern(query);
        const result = await pool.query(
          `SELECT id FROM products
           WHERE name_th ILIKE $1 ESCAPE '\\'
              OR name_en ILIKE $1 ESCAPE '\\'
              OR description_th ILIKE $1 ESCAPE '\\'
              OR description_en ILIKE $1 ESCAPE '\\'
              OR keywords ILIKE $1 ESCAPE '\\'
              OR similarity(
                name_th || ' ' || name_en || ' ' || description_th || ' ' || description_en || ' ' || keywords,
                $2
              ) > 0.12`,
          [pattern, query],
        );
        return result.rows as { id: string }[];
      };
      const thaiTowel = await search("ผ้าขนหนู");
      const englishTowel = await search("towel");
      const kettle = await search("กาต้มน้ำ");
      assert.ok(thaiTowel.some((product) => product.id === "cotton-bath-towel"));
      assert.ok(englishTowel.some((product) => product.id === "cotton-bath-towel"));
      assert.ok(kettle.some((product) => product.id === "stainless-kettle"));
    } finally {
      await pool.end();
    }
  },
);
