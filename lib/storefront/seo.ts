import type { MetadataRoute } from "next";
import { catalogCategories, type CatalogCategory } from "../catalog/seed-data.ts";
import type { CatalogItemLike } from "./catalog-facts.ts";
import { localePath, type Locale } from "../i18n/locale.ts";

/** Paths crawlers may fetch when the INDEXABLE flag is on. Admin paths are never listed. */
export const CRAWLABLE_PATHS = [
  "/shop",
  "/en/shop",
  "/llms.txt",
  "/api/catalog",
  "/_next/static/",
  "/images/",
  // Crawlable on purpose: crawlers must fetch these pages to read their noindex tag.
  "/cart",
  "/pay",
  "/chat",
  "/en/cart",
  "/en/pay",
  "/en/chat",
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

export function collectionPath(category?: CatalogCategory | "", locale: Locale = "th") {
  return localePath(locale, category ? `/shop?category=${category}` : "/shop");
}

export function productPath(productId: string, locale: Locale = "th") {
  return localePath(locale, `/shop/${encodeURIComponent(productId)}`);
}

export function aboutPath(locale: Locale = "th") {
  return localePath(locale, "/shop/about");
}

/**
 * canonical and hreflang for a page that exists in both languages. x-default is the Thai URL,
 * which serves crawlers as asked and detects the language for people.
 */
export function pageAlternates(locale: Locale, thaiPath: string) {
  return {
    canonical: localePath(locale, thaiPath),
    languages: {
      th: localePath("th", thaiPath),
      en: localePath("en", thaiPath),
      "x-default": localePath("th", thaiPath),
    },
  };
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
  locale?: Locale;
};

export function productJsonLd({
  product,
  origin,
  categoryNameTh,
  categoryNameEn,
  imagePath,
  locale = "th",
}: ProductJsonLdInput) {
  const en = locale === "en";
  const url = `${origin}${productPath(product.id, locale)}`;
  const category = catalogCategories.includes(product.category as CatalogCategory)
    ? (product.category as CatalogCategory)
    : undefined;

  const productNode: Record<string, unknown> = {
    "@type": "Product",
    "@id": `${url}#product`,
    name: en ? product.nameEn : product.nameTh,
    ...(en ? { inLanguage: "en" } : { alternateName: product.nameEn }),
    sku: product.sku,
    category: en ? categoryNameEn : `${categoryNameTh} / ${categoryNameEn}`,
    description: en
      ? `${product.descriptionEn} ${DEMO_NOTE_EN}`
      : `${product.descriptionTh} ${product.descriptionEn} ${DEMO_NOTE_TH} / ${DEMO_NOTE_EN}`,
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
          { "@type": "ListItem", position: 1, name: en ? "Shop" : "หน้าร้าน", item: `${origin}${collectionPath("", locale)}` },
          {
            "@type": "ListItem",
            position: 2,
            name: en ? categoryNameEn : categoryNameTh,
            item: `${origin}${collectionPath(category, locale)}`,
          },
          { "@type": "ListItem", position: 3, name: en ? product.nameEn : product.nameTh, item: url },
        ],
      },
    ],
  };
}

type SitemapEntry = MetadataRoute.Sitemap[number];

/** One entry per page per language, each listing both languages as alternates. */
export function sitemapEntries(origin: string, productIds: readonly string[]): MetadataRoute.Sitemap {
  const pages: Array<{ path: string; changeFrequency: SitemapEntry["changeFrequency"]; priority: number }> = [
    { path: "/shop", changeFrequency: "daily", priority: 1 },
    { path: "/shop/about", changeFrequency: "monthly", priority: 0.5 },
    ...catalogCategories.map((category) => ({
      path: `/shop?category=${category}`,
      changeFrequency: "weekly" as const,
      priority: 0.7,
    })),
    ...productIds.map((id) => ({
      path: `/shop/${encodeURIComponent(id)}`,
      changeFrequency: "weekly" as const,
      priority: 0.6,
    })),
  ];
  const languages = (path: string) => ({
    th: `${origin}${localePath("th", path)}`,
    en: `${origin}${localePath("en", path)}`,
    "x-default": `${origin}${localePath("th", path)}`,
  });
  return (["th", "en"] as const).flatMap((locale) =>
    pages.map(({ path, changeFrequency, priority }) => ({
      url: `${origin}${localePath(locale, path)}`,
      changeFrequency,
      priority,
      alternates: { languages: languages(path) },
    })),
  );
}
