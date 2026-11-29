import Link from "next/link";
import { MessageSquare } from "lucide-react";
import { buttonVariants } from "@/components/ui/button";
import { ProductMedia } from "@/components/shop/product-media";
import { formatThb } from "@/lib/catalog/money";
import { productImageSrc } from "@/lib/catalog/product-images";
import { asCatalogCategory, categoryCopy, categoryList } from "@/lib/catalog/category-copy";
import { catalogCategories, type CatalogCategory } from "@/lib/catalog/seed-data";
import { searchProducts } from "@/lib/catalog/store";
import { cn } from "@/lib/class-names";

export const metadata = {
  title: "Shop",
  description: "Browse a demo catalog of general goods in Thai and English, priced in THB.",
};

type SortKey = "default" | "price-asc" | "price-desc";

function isCategory(value: string): value is CatalogCategory {
  return (catalogCategories as readonly string[]).includes(value);
}

function parseSort(value?: string): SortKey {
  if (value === "price-asc" || value === "price-desc") return value;
  return "default";
}

function shopHref({
  category,
  query,
  sort,
}: {
  category?: string;
  query?: string;
  sort?: SortKey;
}) {
  const params = new URLSearchParams();
  if (category) params.set("category", category);
  if (query) params.set("q", query);
  if (sort && sort !== "default") params.set("sort", sort);
  const qs = params.toString();
  return qs ? `/shop?${qs}` : "/shop";
}

export default async function ShopPage({
  searchParams,
}: {
  searchParams: Promise<{ category?: string; q?: string; sort?: string }>;
}) {
  const params = await searchParams;
  const query = params.q?.trim() ?? "";
  const category = params.category && isCategory(params.category) ? params.category : "";
  const sort = parseSort(params.sort);
  const rawItems = await searchProducts({
    category: category || undefined,
    query,
  });

  const items = [...rawItems].sort((a, b) => {
    if (sort === "price-asc") return a.priceThbSatang - b.priceThbSatang;
    if (sort === "price-desc") return b.priceThbSatang - a.priceThbSatang;
    return 0;
  });

  const departments = categoryList();
  const hasFilter = Boolean(category || query || sort !== "default");

  return (
    <div className="mx-auto max-w-7xl px-3 pt-4 pb-10 sm:px-6 sm:pt-6">
      <section className="flex flex-col gap-3 border-b border-ink/20 pb-4 md:flex-row md:items-end md:justify-between">
        <div className="min-w-0">
          <h1 className="font-display text-2xl leading-tight font-bold tracking-tight text-ink sm:text-3xl">
            {category ? (
              <>หมวด{categoryCopy[category].nameTh}</>
            ) : query ? (
              <>ผลการค้นหา “{query}”</>
            ) : (
              <>ของใช้ทั่วไป</>
            )}
          </h1>
          <p className="mt-1 text-sm text-soot sm:text-base">
            แค็ตตาล็อกสินค้าตัวอย่าง ราคาเป็นบาท ถามและใส่ตะกร้าได้ในแชทเว็บ
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <span className="text-sm font-medium text-soot">
            แสดง <strong className="font-mono font-bold text-ink tabular-nums">{items.length}</strong> รายการ
          </span>
          <Link
            className={cn(buttonVariants({ variant: "store-outline", size: "store" }), "hidden sm:inline-flex")}
            href="/chat"
          >
            <MessageSquare aria-hidden className="size-4" />
            <span>ถามร้านในแชทเว็บ</span>
          </Link>
        </div>
      </section>

      <section aria-label="ตัวกรองหมวดสินค้าและเรียงลำดับ" className="mt-4 flex flex-col gap-3">
        <div className="relative min-w-0">
          <nav
            aria-label="หมวดสินค้า"
            className="scrollbar-hide cat-scroll-fade flex items-center gap-1.5 overflow-x-auto pr-8 pb-1 lg:flex-wrap lg:pr-0 lg:pb-0"
          >
            <Link
              aria-current={!category ? "page" : undefined}
              className={cn(
                "inline-flex min-h-11 shrink-0 items-center border px-3 text-sm font-medium whitespace-nowrap transition-colors",
                !category
                  ? "border-ink bg-ink text-paper"
                  : "border-ink/25 bg-chalk text-ink hover:border-ink hover:bg-paper",
              )}
              href={shopHref({ query, sort })}
            >
              ทั้งหมด
            </Link>
            {departments.map((department) => {
              const active = category === department.id;
              return (
                <Link
                  aria-current={active ? "page" : undefined}
                  className={cn(
                    "inline-flex min-h-11 shrink-0 items-center border px-3 text-sm font-medium whitespace-nowrap transition-colors",
                    active
                      ? "border-ink bg-ink text-paper"
                      : "border-ink/25 bg-chalk text-ink hover:border-ink hover:bg-paper",
                  )}
                  href={shopHref({ category: department.id, query, sort })}
                  key={department.id}
                >
                  {department.nameTh}
                </Link>
              );
            })}
          </nav>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-2 border-t border-ink/10 pt-2.5">
          <div className="flex flex-wrap items-center gap-2">
            <span className="text-sm text-graphite">เรียงตาม:</span>
            <div className="flex items-center gap-1" role="group" aria-label="เรียงลำดับสินค้า">
              {(
                [
                  { id: "default", label: "ชื่อสินค้า" },
                  { id: "price-asc", label: "ราคาต่ำไปสูง" },
                  { id: "price-desc", label: "ราคาสูงไปต่ำ" },
                ] as const
              ).map((option) => {
                const active = sort === option.id;
                return (
                  <Link
                    aria-current={active ? "true" : undefined}
                    className={cn(
                      "inline-flex min-h-11 items-center border px-3 text-sm font-medium whitespace-nowrap transition-colors",
                      active
                        ? "border-blueprint bg-blueprint text-paper"
                        : "border-ink/20 bg-chalk text-ink hover:border-ink",
                    )}
                    href={shopHref({ category, query, sort: option.id })}
                    key={option.id}
                  >
                    {option.label}
                  </Link>
                );
              })}
            </div>
          </div>
          {hasFilter ? (
            <Link
              className="inline-flex min-h-11 items-center px-2 text-sm font-semibold text-hivis-ink underline underline-offset-4 hover:text-ink"
              href="/shop"
            >
              ล้างตัวกรอง
            </Link>
          ) : null}
        </div>
      </section>

      <section aria-label="รายการสินค้า" className="mt-5" id="feed">
        {items.length === 0 ? (
          <div className="border border-dashed border-ink/30 bg-chalk px-6 py-16 text-center">
            <h2 className="font-display text-2xl font-bold text-ink">ไม่พบสินค้าที่ตรงกับคำค้น</h2>
            <p className="mx-auto mt-2 max-w-md text-sm text-soot sm:text-base">
              ลองค้นหาด้วยคำอื่น หรือดูสินค้าทั้งหมดในแค็ตตาล็อกตัวอย่าง
            </p>
            <div className="mt-6 flex flex-wrap justify-center gap-3">
              <Link className={cn(buttonVariants({ variant: "store", size: "store" }))} href="/shop">
                ดูสินค้าทั้งหมด
              </Link>
              <Link className={cn(buttonVariants({ variant: "store-outline", size: "store" }))} href="/chat">
                ถามร้านในแชทเว็บ
              </Link>
            </div>
          </div>
        ) : (
          <ul className="grid grid-cols-2 gap-3 sm:gap-4 md:grid-cols-3 lg:grid-cols-4">
            {items.map((product) => {
              const cat = asCatalogCategory(product.category);
              const catCopy = categoryCopy[cat];
              const hasPhoto = Boolean(productImageSrc(product.id));
              const priceThb = formatThb(product.priceThbSatang);
              const inStock = product.stock > 0;

              return (
                <li className="min-w-0" key={product.id}>
                  <Link
                    className="group flex h-full flex-col border border-ink/20 bg-chalk transition-colors hover:border-ink hover:bg-paper"
                    href={`/shop/${product.id}`}
                  >
                    <div className="relative border-b border-ink/15">
                      <ProductMedia
                        alt={product.nameTh}
                        category={cat}
                        priceThb={priceThb}
                        productId={product.id}
                        sizes="(min-width: 1024px) 25vw, (min-width: 768px) 33vw, 50vw"
                        sku={product.sku}
                        subtitle={product.nameEn}
                        title={product.nameTh}
                        variant="card"
                      />
                      {hasPhoto ? (
                        <span className="absolute top-2 left-2 border border-ink bg-ink px-1.5 py-0.5 font-mono text-xs leading-none font-semibold text-paper tabular-nums">
                          {product.sku}
                        </span>
                      ) : null}
                    </div>

                    {hasPhoto ? (
                      <div className="flex flex-1 flex-col p-3 sm:p-4">
                        <p className="store-label text-graphite">{catCopy.nameTh}</p>
                        <h2 className="font-display mt-0.5 line-clamp-2 text-base leading-snug font-bold text-ink transition-colors group-hover:text-hivis-ink sm:text-lg">
                          {product.nameTh}
                        </h2>
                        <p className="mt-0.5 line-clamp-1 text-sm text-graphite">{product.nameEn}</p>
                        <div className="mt-auto flex flex-wrap items-baseline justify-between gap-2 border-t border-ink/10 pt-3">
                          <p className="font-mono text-base font-bold text-ink tabular-nums sm:text-lg">
                            {priceThb}
                          </p>
                          <span className={cn("text-sm", inStock ? "text-success" : "text-destructive")}>
                            {inStock ? `มีสินค้า ${product.stock}` : "หมดสต็อก"}
                          </span>
                        </div>
                      </div>
                    ) : (
                      <div className="flex flex-1 flex-col justify-between p-3 sm:p-4">
                        <div>
                          <h2 className="sr-only">{product.nameTh}</h2>
                          <p className="line-clamp-2 text-sm font-medium text-ink transition-colors group-hover:text-hivis-ink">
                            {product.nameEn}
                          </p>
                        </div>
                        <div className="mt-3 flex flex-wrap items-baseline justify-between gap-2 border-t border-ink/10 pt-2.5">
                          <span className={cn("text-sm", inStock ? "text-success" : "text-destructive")}>
                            {inStock ? `มีสินค้า ${product.stock}` : "หมดสต็อก"}
                          </span>
                          <span className="text-sm font-medium text-soot transition-colors group-hover:text-hivis-ink">
                            ดูสินค้า
                          </span>
                        </div>
                      </div>
                    )}
                  </Link>
                </li>
              );
            })}
          </ul>
        )}
      </section>
    </div>
  );
}
