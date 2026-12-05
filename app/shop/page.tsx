import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { buttonVariants } from "@/components/ui/button";
import { CollectionHeader, NoResults } from "@/components/shop/collection-sections";
import { AgentBand, DepartmentIndex, FeaturedShelf, HomeHero, TrustStrip } from "@/components/shop/home-sections";
import { ProductCard } from "@/components/shop/product-card";
import { categoryCopy, categoryList } from "@/lib/catalog/category-copy";
import { productImageSrc } from "@/lib/catalog/product-images";
import type { CatalogCategory } from "@/lib/catalog/seed-data";
import { searchProducts } from "@/lib/catalog/store";
import { departmentStats, isCatalogCategory } from "@/lib/storefront/catalog-facts";
import { collectionScope } from "@/lib/storefront/collection-copy";
import { collectionPath, NOINDEX, pageAlternates } from "@/lib/storefront/seo";
import { getLocale } from "@/lib/i18n/server";
import { localePath, openGraphLocale, tr, type Locale } from "@/lib/i18n/locale";
import { cn } from "@/lib/class-names";

const PAGE_SIZE = 12;
const HERO_PRODUCT_IDS = ["cotton-bath-towel", "ceramic-dinner-plate"];

type SortKey = "default" | "price-asc" | "price-desc";
type RawParam = string | string[] | undefined;
type ShopSearchParams = { category?: RawParam; q?: RawParam; sort?: RawParam; limit?: RawParam };

/** A repeated query parameter arrives as an array; the first value wins. */
function firstParam(value: RawParam): string | undefined {
  return Array.isArray(value) ? value[0] : value;
}

function readParams(raw: ShopSearchParams) {
  return {
    category: firstParam(raw.category),
    q: firstParam(raw.q),
    sort: firstParam(raw.sort),
    limit: firstParam(raw.limit),
  };
}

function parseSort(value?: string): SortKey {
  if (value === "price-asc" || value === "price-desc") return value;
  return "default";
}

function parseCategory(value?: string): CatalogCategory | "" {
  return isCatalogCategory(value) ? value : "";
}

export async function generateMetadata({
  searchParams,
}: {
  searchParams: Promise<ShopSearchParams>;
}): Promise<Metadata> {
  const params = readParams(await searchParams);
  const locale = await getLocale();
  const category = parseCategory(params.category);
  const query = params.q?.trim();
  const alternates = pageAlternates(locale, category ? `/shop?category=${category}` : "/shop");
  const canonical = alternates.canonical;

  const title =
    locale === "en"
      ? category
        ? categoryCopy[category].nameEn
        : "Everyday goods"
      : category
        ? `หมวด${categoryCopy[category].nameTh} / ${categoryCopy[category].nameEn}`
        : "ของใช้ประจำวัน / Everyday goods";
  const description =
    locale === "en"
      ? category
        ? `${collectionScope[category].en} A demo store with mock payment.`
        : "A demo store of 30 everyday goods priced in Thai baht, with mock checkout and a shopping chat that answers in English."
      : category
        ? `${collectionScope[category].th} ${collectionScope[category].en} ร้านค้าตัวอย่าง ชำระเงินแบบทดลอง / Demo store, mock payment.`
        : "ร้านค้าตัวอย่างของใช้ประจำวัน 30 รายการ ราคาเป็นบาท สั่งและชำระเงินแบบทดลอง ไม่ตัดเงินจริง / A demo store of 30 everyday goods in THB with mock checkout and a Thai and English shopping chat.";

  return {
    title,
    description,
    alternates,
    openGraph: {
      title,
      description,
      url: canonical,
      siteName: "Eve Commerce (demo)",
      locale: openGraphLocale(locale),
      type: "website",
      images: [
        {
          url: "/images/products/cotton-bath-towel.webp",
          alt: tr(locale, "ผ้าขนหนูอาบน้ำฝ้าย", "Cotton bath towel"),
        },
      ],
    },
    // Search results stay out of the index whatever the INDEXABLE flag says.
    ...(query ? { robots: NOINDEX } : {}),
  };
}

function shopHref({
  locale,
  category,
  query,
  sort,
  limit,
}: {
  locale: Locale;
  category?: string;
  query?: string;
  sort?: SortKey;
  limit?: number;
}) {
  const params = new URLSearchParams();
  if (category) params.set("category", category);
  if (query) params.set("q", query);
  if (sort && sort !== "default") params.set("sort", sort);
  if (limit) params.set("limit", String(limit));
  const qs = params.toString();
  return localePath(locale, qs ? `/shop?${qs}` : "/shop");
}

const chipClass = (active: boolean) =>
  cn(
    "inline-flex min-h-11 shrink-0 items-center border px-3 text-sm font-medium whitespace-nowrap transition-colors",
    active ? "border-ink bg-ink text-paper" : "border-ink/25 bg-chalk text-ink hover:border-ink hover:bg-paper",
  );

export default async function ShopPage({ searchParams }: { searchParams: Promise<ShopSearchParams> }) {
  const params = readParams(await searchParams);
  const locale = await getLocale();
  const query = params.q?.trim() ?? ""; 
  const category = parseCategory(params.category);
  // An unknown category is a missing collection, matching /api/catalog's 400.
  if (params.category && !category) notFound();
  const sort = parseSort(params.sort);
  const isHome = !category && !query;

  const rawItems = await searchProducts({ category: category || undefined, query });
  const sortedItems = [...rawItems].sort((a, b) => {
    if (sort === "price-asc") return a.priceThbSatang - b.priceThbSatang;
    if (sort === "price-desc") return b.priceThbSatang - a.priceThbSatang;
    return 0;
  });

  const requestedLimit = Number(params.limit);
  const limit = Number.isSafeInteger(requestedLimit) ? Math.max(PAGE_SIZE, requestedLimit) : PAGE_SIZE;
  const items = sortedItems.slice(0, limit);
  const nextProduct = sortedItems[items.length];
  const departments = categoryList();
  const hasFilter = Boolean(category || query || sort !== "default");
  const stats = departmentStats(rawItems);

  // Photo-first applies only to the home featured shelf; the grid keeps name order.
  const photographed = isHome ? rawItems.filter((product) => productImageSrc(product.id)) : [];
  const collage = HERO_PRODUCT_IDS.map((id) => photographed.find((product) => product.id === id)).filter(
    (product) => product !== undefined,
  );
  const featured = photographed.filter((product) => !HERO_PRODUCT_IDS.includes(product.id)).slice(0, 4);

  return (
    <div className="mx-auto max-w-7xl px-3 pt-4 pb-10 sm:px-6 sm:pt-6">
      {isHome ? (
        <>
          <HomeHero collage={collage} locale={locale} total={rawItems.length} />
          <TrustStrip locale={locale} />
          <DepartmentIndex locale={locale} stats={stats} />
          <FeaturedShelf locale={locale} products={featured} />
        </>
      ) : category ? (
        <CollectionHeader category={category} locale={locale} stats={stats.get(category)} />
      ) : (
        <section className="border-b border-ink/20 pb-4">
          <h1 className="font-display text-2xl leading-tight font-bold tracking-tight text-ink sm:text-3xl">
            {tr(locale, `ผลการค้นหา “${query}”`, `Search results for “${query}”`)}
          </h1>
          <p className="mt-1 text-sm text-soot sm:text-base">
            {tr(locale, "พบ", "Found")}{" "}
            <span className="font-mono font-semibold text-ink tabular-nums">{sortedItems.length}</span>{" "}
            {tr(locale, "รายการในแคตตาล็อกตัวอย่าง", sortedItems.length === 1 ? "item in the sample catalog" : "items in the sample catalog")}
          </p>
        </section>
      )}

      <section
        aria-labelledby="catalog-title"
        className={cn("scroll-mt-24", isHome ? "mt-12" : "mt-5")}
        id="catalog"
      >
        {isHome ? (
          <div className="mb-4 flex flex-wrap items-baseline justify-between gap-2">
            <h2 className="font-display text-2xl font-bold text-ink" id="catalog-title">
              {tr(locale, "สินค้าทั้งหมด", "All products")}
            </h2>
            {locale === "th" ? (
              <p className="text-sm text-graphite" lang="en">
                Full demo catalog
              </p>
            ) : null}
          </div>
        ) : (
          <h2 className="sr-only" id="catalog-title">
            {tr(locale, "รายการสินค้า", "Product list")}
          </h2>
        )}

        <div aria-label={tr(locale, "ตัวกรองหมวดสินค้าและเรียงลำดับ", "Department filter and sort order")} className="flex flex-col gap-3" role="group">
          <div className="relative min-w-0">
            <nav
              aria-label={tr(locale, "หมวดสินค้า", "Departments")}
              className="scrollbar-hide cat-scroll-fade flex items-center gap-1.5 overflow-x-auto pr-8 pb-1 lg:flex-wrap lg:pr-0 lg:pb-0"
            >
              <Link
                aria-current={!category ? "page" : undefined}
                className={chipClass(!category)}
                href={shopHref({ locale, query, sort })}
              >
                {tr(locale, "ทั้งหมด", "All")}
              </Link>
              {departments.map((department) => (
                <Link
                  aria-current={category === department.id ? "page" : undefined}
                  className={chipClass(category === department.id)}
                  href={shopHref({ locale, category: department.id, query, sort })}
                  key={department.id}
                >
                  {tr(locale, department.nameTh, department.nameEn)}
                </Link>
              ))}
            </nav>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-2 border-t border-ink/10 pt-2.5">
            <div className="flex flex-wrap items-center gap-2">
              <span className="text-sm text-graphite">{tr(locale, "เรียงตาม:", "Sort by:")}</span>
              <div aria-label={tr(locale, "เรียงลำดับสินค้า", "Sort products")} className="flex flex-wrap items-center gap-1" role="group">
                {(
                  [
                    { id: "default", label: tr(locale, "ชื่อสินค้า", "Name") },
                    { id: "price-asc", label: tr(locale, "ราคาต่ำไปสูง", "Price, low to high") },
                    { id: "price-desc", label: tr(locale, "ราคาสูงไปต่ำ", "Price, high to low") },
                  ] as const
                ).map((option) => (
                  <Link
                    aria-current={sort === option.id ? "true" : undefined}
                    className={chipClass(sort === option.id)}
                    href={shopHref({ locale, category, query, sort: option.id })}
                    key={option.id}
                  >
                    {option.label}
                  </Link>
                ))}
              </div>
            </div>
            <div className="flex items-center gap-3">
              <span className="text-sm text-soot">
                {tr(locale, "แสดง", "Showing")}{" "}
                <strong className="font-mono font-bold text-ink tabular-nums">{items.length}</strong>{" "}
                {tr(locale, `จาก ${sortedItems.length} รายการ`, `of ${sortedItems.length}`)}
              </span>
              {hasFilter ? (
                <Link
                  className="inline-flex min-h-11 items-center px-2 text-sm font-semibold text-hivis-ink underline underline-offset-4 hover:text-ink"
                  href={localePath(locale, "/shop")}
                >
                  {tr(locale, "ล้างตัวกรอง", "Clear filters")}
                </Link>
              ) : null}
            </div>
          </div>
        </div>

        <div className="mt-5">
          {items.length === 0 ? (
            <NoResults
              categoryName={category ? tr(locale, categoryCopy[category].nameTh, categoryCopy[category].nameEn) : undefined}
              locale={locale}
              query={query || undefined}
            />
          ) : (
            <ul className="grid grid-cols-2 gap-3 sm:gap-4 md:grid-cols-3 lg:grid-cols-4">
              {items.map((product) => (
                <li className="min-w-0 scroll-mt-24" id={product.id} key={product.id}>
                  <ProductCard locale={locale} product={product} />
                </li>
              ))}
            </ul>
          )}
          {nextProduct ? (
            <div className="mt-5 flex justify-center">
              <Link
                className={buttonVariants({ variant: "store-outline", size: "store" })}
                href={`${shopHref({ locale, category, query, sort, limit: items.length + PAGE_SIZE })}#${encodeURIComponent(nextProduct.id)}`}
              >
                {tr(locale, "ดูสินค้าเพิ่ม", "Show more products")}
              </Link>
            </div>
          ) : null}
        </div>
      </section>

      {isHome ? <AgentBand locale={locale} /> : null}
    </div>
  );
}
