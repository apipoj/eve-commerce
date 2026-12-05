import { isOwnerPrincipal } from "@/lib/admin/identity";
import { defineDynamic, defineTool } from "eve/tools";
import { z } from "zod";
import { compareProducts } from "@/lib/catalog/compare";
import { formatThb } from "@/lib/catalog/money";
import { catalogCategories } from "@/lib/catalog/seed-data";
import { getProductById, searchProducts } from "@/lib/catalog/store";

function present(product: {
  id: string;
  sku: string;
  category: string;
  nameTh: string;
  nameEn: string;
  descriptionTh: string;
  descriptionEn: string;
  priceThbSatang: number;
  stock: number;
}) {
  return {
    id: product.id,
    sku: product.sku,
    category: product.category,
    nameTh: product.nameTh,
    nameEn: product.nameEn,
    descriptionTh: product.descriptionTh,
    descriptionEn: product.descriptionEn,
    priceThb: formatThb(product.priceThbSatang),
    priceThbSatang: product.priceThbSatang,
    stock: product.stock,
  };
}

export const catalog_search = defineTool({
  description:
    "Search the first-party Thai and English general-goods catalog. Prices are in Thai baht. Use Thai or English keywords. Optional category filters: home, kitchen, stationery, personal-care, cleaning, grocery, outdoor, baby.",
  inputSchema: z.strictObject({
    query: z.string().trim().max(200).default(""),
    category: z.enum(catalogCategories).optional(),
    limit: z.number().int().min(1).max(30).default(8),
  }),
  async execute({ query, category, limit }) {
    const products = await searchProducts({ query, category, limit });
    return {
      count: products.length,
      products: products.map((product) => {
        const { descriptionTh, descriptionEn, ...summary } = present(product);
        return summary;
      }),
    };
  },
});

export const catalog_compare = defineTool({
  description:
    "Compare 2 to 4 first-party catalog products side by side. Pass product IDs from catalog_search.",
  inputSchema: z.strictObject({
    productIds: z.array(z.string().trim().min(1)).min(2).max(4),
  }),
  async execute({ productIds }) {
    const result = await compareProducts(productIds);
    if (!result.ok) return result;
    return {
      ok: true,
      missing: result.missing,
      products: result.products.map(present),
    };
  },
});

export const catalog_get = defineTool({
  description: "Get one first-party catalog product by ID, including Thai and English names, THB price, and stock.",
  inputSchema: z.strictObject({
    productId: z.string().trim().min(1),
  }),
  async execute({ productId }) {
    const product = await getProductById(productId);
    if (!product) return { ok: false as const, message: "That product is not in the catalog." };
    return { ok: true as const, product: present(product) };
  },
});

export default defineDynamic((ctx) => {
  if (isOwnerPrincipal(ctx.session.auth.current ?? ctx.session.auth.initiator)) return null;
  return {
    "catalog-search": catalog_search,
    "catalog-compare": catalog_compare,
    "catalog-get": catalog_get,
  };
});
