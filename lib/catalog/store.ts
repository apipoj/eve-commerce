import { and, eq, or, sql } from "drizzle-orm";
import { db } from "@/lib/db";
import { products } from "@/lib/db/schema/catalog";
import { ilikeContainsPattern, normalizeSearchQuery } from "@/lib/catalog/query";
import type { CatalogCategory } from "@/lib/catalog/seed-data";

export type ProductSearchInput = {
  category?: CatalogCategory | string;
  limit?: number;
  query?: string;
};

export async function listProducts(limit = 60) {
  return db.select().from(products).orderBy(products.nameEn).limit(limit);
}

export async function getProductById(id: string) {
  const rows = await db.select().from(products).where(eq(products.id, id)).limit(1);
  return rows[0];
}

export async function searchProducts({ query = "", category, limit = 30 }: ProductSearchInput = {}) {
  const pattern = ilikeContainsPattern(query);
  const filters = [];

  if (category) filters.push(eq(products.category, category));

  if (pattern) {
    const document = sql`(${products.nameTh} || ' ' || ${products.nameEn} || ' ' || ${products.descriptionTh} || ' ' || ${products.descriptionEn} || ' ' || ${products.keywords})`;
    filters.push(
      or(
        sql`${products.nameTh} ILIKE ${pattern} ESCAPE '\\'`,
        sql`${products.nameEn} ILIKE ${pattern} ESCAPE '\\'`,
        sql`${products.descriptionTh} ILIKE ${pattern} ESCAPE '\\'`,
        sql`${products.descriptionEn} ILIKE ${pattern} ESCAPE '\\'`,
        sql`${products.keywords} ILIKE ${pattern} ESCAPE '\\'`,
        sql`similarity(${document}, ${normalizeSearchQuery(query)}) > 0.12`,
      ),
    );
  }

  const where = filters.length === 0 ? undefined : filters.length === 1 ? filters[0] : and(...filters);
  const rows = where
    ? await db.select().from(products).where(where).orderBy(products.nameEn).limit(limit)
    : await db.select().from(products).orderBy(products.nameEn).limit(limit);
  return rows;
}
