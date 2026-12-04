import { formatThb } from "../catalog/money.ts";
import { productImageSrc } from "../catalog/product-images.ts";
import { categoryCopy } from "../catalog/category-copy.ts";
import { catalogCategories, type CatalogCategory } from "../catalog/seed-data.ts";
import { isCatalogCategory, type CatalogItemLike } from "./catalog-facts.ts";
import { productPath } from "./seo.ts";

export const CATALOG_QUERY_MAX_LENGTH = 64;
export const CATALOG_MAX_RESULTS = 30;

export const CATALOG_RESPONSE_HEADERS = {
  "Cache-Control": "no-store",
  "X-Robots-Tag": "noindex",
} as const;

export type CatalogQuery = { category?: CatalogCategory; q?: string };

export type CatalogQueryResult = { ok: true; value: CatalogQuery } | { ok: false; error: string };

export function parseCatalogQuery(params: URLSearchParams): CatalogQueryResult {
  const value: CatalogQuery = {};

  const category = params.get("category")?.trim();
  if (category) {
    if (!isCatalogCategory(category)) {
      return {
        ok: false,
        error: `Unknown category. Use one of: ${catalogCategories.join(", ")}.`,
      };
    }
    value.category = category;
  }

  const q = params.get("q")?.trim().replace(/\s+/g, " ");
  if (q) value.q = Array.from(q).slice(0, CATALOG_QUERY_MAX_LENGTH).join("");

  return { ok: true, value };
}

export function presentCatalogProduct(product: CatalogItemLike, origin: string) {
  const image = productImageSrc(product.id);
  return {
    id: product.id,
    sku: product.sku,
    nameTh: product.nameTh,
    nameEn: product.nameEn,
    descriptionTh: product.descriptionTh,
    descriptionEn: product.descriptionEn,
    priceSatang: product.priceThbSatang,
    priceThb: formatThb(product.priceThbSatang),
    compareAtPriceThb: product.compareAtThbSatang == null ? null : formatThb(product.compareAtThbSatang),
    stock: product.stock,
    category: product.category,
    categoryNameEn: isCatalogCategory(product.category) ? categoryCopy[product.category].nameEn : product.category,
    url: `${origin}${productPath(product.id)}`,
    urlEn: `${origin}${productPath(product.id, "en")}`,
    image: image ? `${origin}${image}` : null,
  };
}

export function catalogPayload(products: readonly CatalogItemLike[], origin: string, query: CatalogQuery) {
  const items = products.slice(0, CATALOG_MAX_RESULTS).map((product) => presentCatalogProduct(product, origin));
  return {
    demo: true,
    notice: "Demo store: sample products, demo orders and mock payment only. No real charge and nothing ships.",
    currency: "THB",
    query: { category: query.category ?? null, q: query.q ?? null },
    count: items.length,
    products: items,
  };
}
