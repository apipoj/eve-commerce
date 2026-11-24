import { inArray } from "drizzle-orm";
import { db } from "@/lib/db";
import { products } from "@/lib/db/schema/catalog";

export async function compareProducts(productIds: string[]) {
  const unique = [...new Set(productIds.map((id) => id.trim()).filter(Boolean))];
  if (unique.length < 2 || unique.length > 4) {
    return {
      ok: false as const,
      message: "Compare 2 to 4 product IDs.",
    };
  }
  const rows = await db.select().from(products).where(inArray(products.id, unique));
  const byId = new Map(rows.map((row) => [row.id, row]));
  const missing = unique.filter((id) => !byId.has(id));
  return {
    ok: true as const,
    missing,
    products: unique.flatMap((id) => {
      const product = byId.get(id);
      return product
        ? [
            {
              id: product.id,
              sku: product.sku,
              category: product.category,
              nameTh: product.nameTh,
              nameEn: product.nameEn,
              descriptionTh: product.descriptionTh,
              descriptionEn: product.descriptionEn,
              priceThbSatang: product.priceThbSatang,
              stock: product.stock,
            },
          ]
        : [];
    }),
  };
}
