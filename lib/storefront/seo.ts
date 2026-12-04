import type { MetadataRoute } from "next";
import { catalogCategories, type CatalogCategory } from "../catalog/seed-data.ts";
import type { CatalogItemLike } from "./catalog-facts.ts";

/** Paths crawlers may fetch when the INDEXABLE flag is on. Admin paths are never listed. */
export const CRAWLABLE_PATHS = [
  "/shop",
  "/llms.txt",
  "/api/catalog",
  "/_next/static/",
  "/images/",
  // Crawlable on purpose: crawlers must fetch these pages to read their noindex tag.
  "/cart",
  "/pay",
  "/chat",
] as const;

export const NOINDEX = { index: false, follow: false } as const;

export const DEMO_NOTE_TH = "สินค้าตัวอย่างในร้านทดลอง ไม่มีการขายหรือเก็บเงินจริง";
export const DEMO_NOTE_EN = "Demo listing in a test store. Not for real sale.";

const LINE_SEPARATOR = String.fromCharCode(0x2028);
const PARAGRAPH_SEPARATOR = String.fromCharCode(0x2029);

export function parseIndexableFlag(value: string | undefined): boolean {
  return value === "1" || value === "true";
}

export function robotsConfig({ indexable, origin }: { indexable: boolean; origin: string }): MetadataRoute.Robots {
  if (!indexable) {
    return { rules: { userAgent: "*", disallow: "/" } };
  }
  return {
    rules: { userAgent: "*", allow: [...CRAWLABLE_PATHS], disallow: "/" },
    sitemap: `${origin}/sitemap.xml`,
  };
}

/** Robots metadata for public storefront pages. Off means noindex everywhere. */
export function storefrontRobots(indexable: boolean) {
  return indexable ? { index: true, follow: true } : NOINDEX;
}

export function collectionPath(category?: CatalogCategory | "") {
  return category ? `/shop?category=${category}` : "/shop";
}

export function productPath(productId: string) {
  return `/shop/${encodeURIComponent(productId)}`;
}

/** Serialize JSON-LD for a <script> body. Escapes characters that could close the tag. */
export function serializeJsonLd(data: unknown): string {
  return JSON.stringify(data)
    .replaceAll("<", "\\u003c")
    .replaceAll(">", "\\u003e")
    .replaceAll("&", "\\u0026")
    .replaceAll(LINE_SEPARATOR, "\\u2028")
    .replaceAll(PARAGRAPH_SEPARATOR, "\\u2029");
}

/** Schema.org wants a plain decimal string: 19900 satang becomes "199.00". */
export function priceDecimal(satang: number): string {
  return (satang / 100).toFixed(2);
}

export type ProductJsonLdInput = {
  product: CatalogItemLike;
  origin: string;
  categoryNameTh: string;
  categoryNameEn: string;
  imagePath?: string;
};

export function productJsonLd({ product, origin, categoryNameTh, categoryNameEn, imagePath }: ProductJsonLdInput) {
  const url = `${origin}${productPath(product.id)}`;
  const category = catalogCategories.includes(product.category as CatalogCategory)
    ? (product.category as CatalogCategory)
    : undefined;

  const productNode: Record<string, unknown> = {
    "@type": "Product",
    "@id": `${url}#product`,
    name: product.nameTh,
    alternateName: product.nameEn,
    sku: product.sku,
    category: `${categoryNameTh} / ${categoryNameEn}`,
    description: `${product.descriptionTh} ${product.descriptionEn} ${DEMO_NOTE_TH} / ${DEMO_NOTE_EN}`,
    url,
    additionalProperty: [{ "@type": "PropertyValue", name: "catalogType", value: "demo" }],
    offers: {
      "@type": "Offer",
      url,
      price: priceDecimal(product.priceThbSatang),
      priceCurrency: "THB",
      availability: product.stock > 0 ? "https://schema.org/InStock" : "https://schema.org/OutOfStock",
    },
  };
  if (imagePath) productNode.image = [`${origin}${imagePath}`];

  return {
    "@context": "https://schema.org",
    "@graph": [
      productNode,
      {
        "@type": "BreadcrumbList",
        itemListElement: [
          { "@type": "ListItem", position: 1, name: "หน้าร้าน", item: `${origin}/shop` },
          {
            "@type": "ListItem",
            position: 2,
            name: categoryNameTh,
            item: `${origin}${collectionPath(category)}`,
          },
          { "@type": "ListItem", position: 3, name: product.nameTh, item: url },
        ],
      },
    ],
  };
}

export function sitemapEntries(origin: string, productIds: readonly string[]): MetadataRoute.Sitemap {
  return [
    { url: `${origin}/shop`, changeFrequency: "daily", priority: 1 },
    { url: `${origin}/shop/about`, changeFrequency: "monthly", priority: 0.5 },
    ...catalogCategories.map((category) => ({
      url: `${origin}${collectionPath(category)}`,
      changeFrequency: "weekly" as const,
      priority: 0.7,
    })),
    ...productIds.map((id) => ({
      url: `${origin}${productPath(id)}`,
      changeFrequency: "weekly" as const,
      priority: 0.6,
    })),
  ];
}
