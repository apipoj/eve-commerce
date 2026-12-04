import Link from "next/link";
import { MessageSquare, SearchX } from "lucide-react";
import { buttonVariants } from "@/components/ui/button";
import { categoryIcon } from "@/components/shop/category-icon";
import { categoryCopy } from "@/lib/catalog/category-copy";
import type { CatalogCategory } from "@/lib/catalog/seed-data";
import { formatPriceRange, type DepartmentStats } from "@/lib/storefront/catalog-facts";
import { departmentCode } from "@/lib/storefront/plate-facts";
import { collectionScope } from "@/lib/storefront/collection-copy";

const crumbLink =
  "inline-flex min-h-11 items-center px-1 text-soot transition-colors hover:text-hivis-ink hover:underline";

export function CollectionHeader({
  category,
  stats,
}: {
  category: CatalogCategory;
  stats?: DepartmentStats;
}) {
  const copy = categoryCopy[category];
  const scope = collectionScope[category];
  const Icon = categoryIcon[category];

  return (
    <section aria-labelledby="collection-title" className="border border-ink/20 bg-chalk">
      <nav aria-label="เส้นทางหน้า" className="flex flex-wrap items-center gap-1 border-b border-ink/15 px-3 text-sm sm:px-5">
        <Link className={crumbLink} href="/shop">
          หน้าร้าน
        </Link>
        <span aria-hidden className="px-1 text-graphite">
          /
        </span>
        <span aria-current="page" className="inline-flex min-h-11 items-center px-1 font-medium text-ink">
          {copy.nameTh}
        </span>
      </nav>

      <div className="flex flex-col gap-4 px-4 py-5 sm:px-5 md:flex-row md:items-end md:justify-between">
        <div className="flex min-w-0 gap-4">
          <div className="hidden size-16 shrink-0 flex-col items-center justify-center border border-blueprint/40 bg-paper text-blueprint sm:flex">
            <Icon aria-hidden className="size-7" strokeWidth={1.25} />
            <span className="mt-1 font-mono text-xs font-semibold tabular-nums">{departmentCode(category)}</span>
          </div>
          <div className="min-w-0">
            <h1
              className="font-display text-2xl leading-tight font-bold tracking-tight text-ink sm:text-3xl"
              id="collection-title"
            >
              หมวด{copy.nameTh}{" "}
              <span className="text-lg font-semibold text-graphite sm:text-xl" lang="en">
                {copy.nameEn}
              </span>
            </h1>
            <p className="mt-1 text-sm text-soot sm:text-base">{scope.th}</p>
            <p className="text-sm text-graphite" lang="en">
              {scope.en}
            </p>
          </div>
        </div>

        <div className="flex shrink-0 flex-wrap items-center gap-x-5 gap-y-1">
          {stats ? (
            <dl className="flex flex-wrap gap-x-5 gap-y-1 text-sm">
              <div className="flex gap-1.5">
                <dt className="text-graphite">จำนวน</dt>
                <dd className="font-semibold text-ink">
                  <span className="font-mono tabular-nums">{stats.count}</span> รายการ
                </dd>
              </div>
              <div className="flex gap-1.5">
                <dt className="text-graphite">ราคา</dt>
                <dd className="font-mono font-semibold text-ink tabular-nums">
                  {formatPriceRange(stats.minSatang, stats.maxSatang)}
                </dd>
              </div>
            </dl>
          ) : null}
          <Link
            className="inline-flex min-h-11 items-center gap-1.5 text-sm font-semibold text-ink underline underline-offset-4 hover:text-hivis-ink"
            href="/chat"
          >
            <MessageSquare aria-hidden className="size-4" />
            ถามแชทเรื่องหมวดนี้
          </Link>
        </div>
      </div>
    </section>
  );
}

export function NoResults({ query, categoryName }: { query?: string; categoryName?: string }) {
  const searching = Boolean(query);
  return (
    <div className="relative border border-ink/25 bg-chalk px-5 py-12 text-center sm:px-8 sm:py-16">
      <span aria-hidden className="desk-crop-mark desk-crop-tl" />
      <span aria-hidden className="desk-crop-mark desk-crop-tr" />
      <span aria-hidden className="desk-crop-mark desk-crop-bl" />
      <span aria-hidden className="desk-crop-mark desk-crop-br" />
      <div className="mx-auto flex size-16 items-center justify-center border border-blueprint/40 bg-paper text-blueprint">
        <SearchX aria-hidden className="size-7" strokeWidth={1.25} />
      </div>
      <h2 className="mt-5 font-display text-2xl font-bold text-ink">
        {searching ? "ไม่พบสินค้าที่ตรงกับคำค้น" : `หมวด${categoryName ?? ""}ยังไม่มีสินค้า`}
      </h2>
      <p className="mx-auto mt-2 max-w-md text-sm leading-relaxed text-soot sm:text-base">
        {searching
          ? "ลองใช้คำที่สั้นลง เช่น ผ้าขนหนู หรือ ครัว หรือเลือกหมวดด้านบน"
          : "เลือกดูหมวดอื่น หรือกลับไปดูสินค้าทั้งหมด"}
      </p>
      <p className="mx-auto mt-1 max-w-md text-sm text-graphite" lang="en">
        {searching
          ? "No matching items. Try a shorter word such as towel or kitchen."
          : "No sample items in this department yet."}
      </p>
      <div className="mt-6 flex flex-wrap items-center justify-center gap-x-5 gap-y-3">
        <Link className={buttonVariants({ variant: "store", size: "store" })} href="/shop">
          ดูสินค้าทั้งหมด
        </Link>
        <Link
          className="inline-flex min-h-11 items-center gap-1.5 text-sm font-semibold text-ink underline underline-offset-4 hover:text-hivis-ink"
          href="/chat"
        >
          <MessageSquare aria-hidden className="size-4" />
          ถามในแชทเว็บ
        </Link>
      </div>
    </div>
  );
}
