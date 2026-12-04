import { catalogCategories, catalogSeedProducts, type CatalogCategory } from "../catalog/seed-data.ts";

export type CatalogItemLike = {
  id: string;
  sku: string;
  category: string;
  nameTh: string;
  nameEn: string;
  descriptionTh: string;
  descriptionEn: string;
  priceThbSatang: number;
  compareAtThbSatang?: number | null;
  stock: number;
};

const seedById = new Map(catalogSeedProducts.map((product) => [product.id, product]));

export function seedProduct(productId: string) {
  return seedById.get(productId);
}

export function isCatalogCategory(value: unknown): value is CatalogCategory {
  return typeof value === "string" && (catalogCategories as readonly string[]).includes(value);
}

/** Department code taken from the SKU prefix, for example HG for home goods. */
export function departmentCode(category: CatalogCategory): string {
  const first = catalogSeedProducts.find((product) => product.category === category);
  return first?.sku.split("-")[0] ?? category.slice(0, 2).toUpperCase();
}

const englishUnit = /(\d+(?:\.\d+)?)\s*(ml|l|kg|g)\b/i;
const thaiCount: Array<[RegExp, string]> = [
  [/(\d+)\s*คู่/, "PAIRS"],
  [/(\d+)\s*ด้าม/, "PCS"],
  [/(\d+)\s*ซอง/, "BAGS"],
];

/** Short spec stamp for a blueprint plate, such as "1.5 L", "500 ML" or "10 PAIRS". */
export function specStamp(product: { nameEn: string; nameTh: string }): string {
  const unit = englishUnit.exec(product.nameEn);
  if (unit?.[1] && unit[2]) return `${unit[1]} ${unit[2].toUpperCase()}`;
  for (const [pattern, label] of thaiCount) {
    const count = pattern.exec(product.nameTh)?.[1];
    if (count) return `${count} ${label}`;
  }
  return "SAMPLE";
}

export type DepartmentStats = { count: number; minSatang: number; maxSatang: number };

export function departmentStats(products: readonly Pick<CatalogItemLike, "category" | "priceThbSatang">[]) {
  const stats = new Map<CatalogCategory, DepartmentStats>();
  for (const product of products) {
    if (!isCatalogCategory(product.category)) continue;
    const current = stats.get(product.category);
    if (!current) {
      stats.set(product.category, {
        count: 1,
        minSatang: product.priceThbSatang,
        maxSatang: product.priceThbSatang,
      });
      continue;
    }
    current.count += 1;
    current.minSatang = Math.min(current.minSatang, product.priceThbSatang);
    current.maxSatang = Math.max(current.maxSatang, product.priceThbSatang);
  }
  return stats;
}

/** Whole baht without decimals, satang kept only when present: ฿49, ฿1.50. */
export function formatThbShort(satang: number): string {
  const whole = satang % 100 === 0;
  return new Intl.NumberFormat("th-TH", {
    currency: "THB",
    style: "currency",
    minimumFractionDigits: whole ? 0 : 2,
    maximumFractionDigits: whole ? 0 : 2,
  }).format(satang / 100);
}

export function formatPriceRange(minSatang: number, maxSatang: number, locale: "th" | "en" = "th"): string {
  if (minSatang === maxSatang) return formatThbShort(minSatang);
  return `${formatThbShort(minSatang)} ${locale === "en" ? "to" : "ถึง"} ${formatThbShort(maxSatang)}`;
}

/** Same category first, then fill from other categories in catalog order, up to `count`. */
export function pairsWellWith<T extends Pick<CatalogItemLike, "id" | "category">>(
  product: Pick<CatalogItemLike, "id" | "category">,
  candidates: readonly T[],
  count = 4,
): T[] {
  const others = candidates.filter((item) => item.id !== product.id);
  const sameCategory = others.filter((item) => item.category === product.category);
  const rank = (category: string) => {
    const index = (catalogCategories as readonly string[]).indexOf(category);
    return index === -1 ? catalogCategories.length : index;
  };
  const fill = others
    .filter((item) => item.category !== product.category)
    .map((item, order) => ({ item, order }))
    .sort((a, b) => rank(a.item.category) - rank(b.item.category) || a.order - b.order)
    .map(({ item }) => item);
  return [...sameCategory, ...fill].slice(0, count);
}
