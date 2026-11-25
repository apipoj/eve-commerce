import Link from "next/link";
import { buttonVariants } from "@/components/ui/button";
import { ProductMedia } from "@/components/shop/product-media";
import { formatThb } from "@/lib/catalog/money";
import {
  asCatalogCategory,
  categoryCopy,
  categoryList,
  featuredCategories,
} from "@/lib/catalog/category-copy";
import { catalogCategories, type CatalogCategory } from "@/lib/catalog/seed-data";
import { searchProducts } from "@/lib/catalog/store";
import { cn } from "@/lib/class-names";

export const metadata = {
  title: "Shop",
  description: "Browse a demo catalog of general goods in Thai and English, priced in THB.",
};

const heroTileClass: Record<CatalogCategory, string> = {
  home: "bg-ink text-paper",
  kitchen: "bg-blueprint text-paper",
  stationery: "bg-paper text-ink border-2 border-ink",
  "personal-care": "bg-marker text-ink",
  cleaning: "bg-chalk text-ink border border-rule",
  grocery: "bg-soot text-paper",
  outdoor: "bg-marker text-ink",
  baby: "bg-chalk text-ink border border-rule",
};

function isCategory(value: string): value is CatalogCategory {
  return (catalogCategories as readonly string[]).includes(value);
}

export default async function ShopPage({
  searchParams,
}: {
  searchParams: Promise<{ category?: string; q?: string }>;
}) {
  const params = await searchParams;
  const query = params.q ?? "";
  const category = params.category && isCategory(params.category) ? params.category : "";
  const items = await searchProducts({
    category: category || undefined,
    query,
  });
  const departments = categoryList();
  const browsing = Boolean(query || category);
  const issue = new Date().toISOString().slice(0, 7).replace("-", " / ");

  return (
    <div>
      {browsing ? null : (
        <>
          <section className="relative overflow-hidden">
            <div className="mx-auto max-w-7xl px-4 pt-8 pb-12 sm:px-6 lg:pt-10 lg:pb-16">
              <div className="mb-6 flex items-end justify-between border-b border-rule pb-4">
                <p className="label-mono text-graphite">ISSUE 01 · {issue} · BANGKOK</p>
                <p className="label-mono hidden items-center gap-2 text-graphite md:flex">
                  <span className="inline-block size-1.5 animate-pulse rounded-full bg-hivis" />
                  <span>DEMO CATALOG</span>
                </p>
              </div>

              <div className="grid items-start gap-8 lg:grid-cols-12 lg:gap-12">
                <div className="lg:col-span-7">
                  <p className="label-mono mb-6 text-hivis">สินค้าตัวอย่าง · GENERAL GOODS · TH</p>
                  <h1 className="font-display text-[clamp(2.5rem,6.4vw,5.5rem)] font-bold tracking-tight text-ink">
                    <span className="block leading-[0.95]">ของใช้ทั่วไป</span>
                    <span className="mt-[0.18em] block font-medium leading-[1.2] text-[clamp(1.625rem,4.8vw,3.9rem)] text-graphite italic">
                      in Thai and English,
                    </span>
                    <span className="mt-[0.16em] block leading-[1.15]">
                      <span className="underline-hivis pb-1">เลือกได้จากแชท</span>
                      <span className="text-hivis">.</span>
                    </span>
                  </h1>
                  <p className="mt-6 max-w-xl text-base leading-relaxed text-graphite md:text-lg">
                    แค็ตตาล็อกตัวอย่าง ราคาเป็นบาท ไม่มีแบรนด์จริง และยังไม่รับชำระเงินจริง
                    ถามร้านได้ในแชทเว็บ ทั้งภาษาไทยและอังกฤษ
                  </p>
                  <div className="mt-8 flex flex-wrap items-center gap-3">
                    <Link className={cn(buttonVariants({ variant: "store", size: "store" }))} href="#feed">
                      เลือกซื้อสินค้า →
                    </Link>
                    <Link className={cn(buttonVariants({ variant: "store-outline", size: "store" }))} href="/chat">
                      เปิดแชทเว็บ
                    </Link>
                  </div>
                </div>

                <div className="mt-2 grid grid-cols-2 gap-3 lg:col-span-5 lg:mt-0">
                  {featuredCategories.map((id) => {
                    const copy = categoryCopy[id];
                    return (
                      <Link
                        className={cn(
                          "group relative flex aspect-[4/5] flex-col justify-between overflow-hidden p-5",
                          heroTileClass[id],
                        )}
                        href={`/shop?category=${id}`}
                        key={id}
                      >
                        <span className="label-mono opacity-70">
                          {copy.index} / {copy.code}
                        </span>
                        <div>
                          <div className="font-display text-3xl leading-tight font-bold">
                            {copy.nameTh}
                          </div>
                          <div className="label-mono mt-2 transition-transform group-hover:translate-x-1">
                            VIEW →
                          </div>
                        </div>
                      </Link>
                    );
                  })}
                </div>
              </div>
            </div>
          </section>

          <section className="border-y border-rule bg-chalk">
            <div className="mx-auto grid max-w-7xl grid-cols-2 divide-x divide-ink/10 px-4 py-12 md:grid-cols-4 sm:px-6">
              <Metric index="01 / CATALOG" value="30" detail="รายการสินค้าตัวอย่างในแค็ตตาล็อกนี้" />
              <Metric index="02 / PRICE" value="THB" detail="ทุกรายการคิดราคาเป็นบาท" />
              <Metric index="03 / CHAT" value="TH/EN" detail="ถาม เทียบ และใส่ตะกร้าได้ในแชทเว็บ" />
              <Metric index="04 / PAY" value="DEMO" detail="ชำระเงินแบบทดลอง ไม่เก็บเลขบัตร" />
            </div>
          </section>
        </>
      )}

      <section className="mx-auto max-w-7xl px-4 py-16 sm:px-6 lg:py-20" id="categories">
        <div className="mb-10 flex items-end justify-between border-b border-rule pb-4">
          <div>
            <div className="label-mono mb-2 text-graphite">SECTION 02</div>
            <h2 className="font-display text-3xl leading-none font-bold text-ink md:text-5xl">
              ดัชนีสินค้า <span className="font-medium text-graphite italic">/ Index.</span>
            </h2>
          </div>
          <div className="label-mono hidden text-graphite md:block">08 DEPARTMENTS</div>
        </div>

        <div className="grid grid-cols-2 border-t border-l border-rule md:grid-cols-4">
          {departments.map((department) => {
            const active = category === department.id;
            return (
              <Link
                className={cn(
                  "group relative flex aspect-square flex-col justify-between border-r border-b border-rule p-5 transition-colors",
                  active ? "bg-ink text-paper" : "bg-paper text-ink hover:bg-ink hover:text-paper",
                )}
                href={`/shop?category=${department.id}${query ? `&q=${encodeURIComponent(query)}` : ""}`}
                key={department.id}
              >
                <div className="flex items-start justify-between">
                  <span className={cn("label-mono", active ? "text-paper/60" : "text-graphite group-hover:text-paper/60")}>
                    {department.index}
                  </span>
                  <span className={cn("label-mono", active ? "text-marker" : "text-hivis")}>{department.code}</span>
                </div>
                <div>
                  <div className="font-display text-2xl leading-tight font-bold">{department.nameTh}</div>
                  <div
                    className={cn(
                      "label-mono mt-2",
                      active ? "text-marker opacity-100" : "text-hivis opacity-0 group-hover:opacity-100",
                    )}
                  >
                    ดูทั้งหมด →
                  </div>
                </div>
              </Link>
            );
          })}
        </div>

        {category ? (
          <div className="mt-6 flex items-center justify-between">
            <p className="label-mono text-graphite">FILTERED · {categoryCopy[category].code}</p>
            <Link className="label-mono text-hivis transition-colors hover:text-ink" href={query ? `/shop?q=${encodeURIComponent(query)}` : "/shop"}>
              ล้างตัวกรอง
            </Link>
          </div>
        ) : null}
      </section>

      <section className="border-t border-rule bg-chalk" id="feed">
        <div className="mx-auto max-w-7xl px-4 py-16 sm:px-6 lg:py-20">
          <div className="mb-10 flex items-end justify-between border-b border-rule pb-4">
            <div>
              <div className="label-mono mb-2 text-graphite">SECTION 03</div>
              <h2 className="font-display text-3xl leading-none font-bold text-ink md:text-5xl">
                {category ? (
                  <>
                    เลือกเฉพาะหมวด <span className="text-hivis">{categoryCopy[category].nameTh}</span>
                  </>
                ) : query ? (
                  <>
                    ผลการค้นหา <span className="font-medium text-graphite italic">/ “{query}”</span>
                  </>
                ) : (
                  <>
                    สินค้าทั้งหมด <span className="font-medium text-graphite italic">/ Feed.</span>
                  </>
                )}
              </h2>
            </div>
            <p className="label-mono text-graphite">
              <span className="font-mono font-bold text-ink">{items.length}</span> ITEMS
            </p>
          </div>

          {items.length === 0 ? (
            <div className="border border-rule bg-chalk py-24 text-center">
              <div className="label-mono mb-4 text-graphite">EMPTY FEED</div>
              <p className="font-display mb-4 text-2xl text-ink">ไม่พบสินค้าที่ตรงกับเงื่อนไข</p>
              <p className="mx-auto mb-6 max-w-md text-graphite">ลองคำค้นอื่น หรือกลับไปดูสินค้าทั้งหมดในแค็ตตาล็อก</p>
              <Link className={cn(buttonVariants({ variant: "store", size: "store" }))} href="/shop">
                ดูสินค้าทั้งหมด
              </Link>
            </div>
          ) : (
            <ul className="grid grid-cols-1 gap-px border border-rule bg-ink/10 sm:grid-cols-2 lg:grid-cols-4">
              {items.map((product, index) => (
                <li key={product.id}>
                  <Link className="group flex h-full flex-col bg-chalk transition-colors hover:bg-paper" href={`/shop/${product.id}`}>
                    <div className="relative border-b border-rule-light">
                      <ProductMedia
                        alt={product.nameTh}
                        category={asCatalogCategory(product.category)}
                        productId={product.id}
                        sizes="(min-width: 1024px) 25vw, 50vw"
                      />
                      <span className="label-mono absolute top-3 left-3 bg-ink px-2 py-1 text-paper">
                        {categoryCopy[asCatalogCategory(product.category)].code} · {String(index + 1).padStart(2, "0")}
                      </span>
                      <span className="label-mono absolute right-3 bottom-3 bg-hivis px-2 py-1 text-paper opacity-0 transition-opacity group-hover:opacity-100">
                        VIEW →
                      </span>
                    </div>
                    <div className="flex flex-1 flex-col p-5">
                      <p className="label-mono mb-2 text-graphite">{categoryCopy[asCatalogCategory(product.category)].nameTh}</p>
                      <h3 className="font-display min-h-12 text-lg leading-snug font-semibold text-ink transition-colors group-hover:text-hivis">
                        {product.nameTh}
                      </h3>
                      <p className="mt-1 text-sm text-graphite">{product.nameEn}</p>
                      <div className="mt-auto flex items-baseline justify-between border-t border-rule-light pt-4">
                        <div>
                          <span className="label-mono text-graphite">PRICE</span>
                          <p className="mt-0.5 font-mono text-xl font-semibold text-ink">{formatThb(product.priceThbSatang)}</p>
                        </div>
                        <span className="label-mono text-graphite transition-colors group-hover:text-hivis">ดูสินค้า</span>
                      </div>
                    </div>
                  </Link>
                </li>
              ))}
            </ul>
          )}
        </div>
      </section>

      {browsing ? null : (
        <section className="bg-ink text-paper">
          <div className="relative mx-auto max-w-7xl overflow-hidden px-4 py-20 sm:px-6 lg:py-28">
            <div aria-hidden className="dot-grid-paper pointer-events-none absolute inset-0 opacity-[0.07]" />
            <div className="relative max-w-3xl">
              <p className="label-mono mb-6 text-hivis">WEB CHAT · แชทเว็บ</p>
              <h2 className="font-display text-4xl leading-[0.92] font-bold md:text-6xl">
                ถามสินค้า เทียบราคา
                <br />
                แล้วใส่ตะกร้าได้ในแชท
                <span className="text-hivis">.</span>
              </h2>
              <p className="mt-6 max-w-xl text-base leading-relaxed text-paper/75">
                แชทเว็บใช้บัญชีผู้เยี่ยมชมร่วมกับตะกร้าและออเดอร์บนหน้าร้าน รองรับภาษาไทยและอังกฤษ
                การชำระเงินเป็นแบบทดลองเท่านั้น
              </p>
              <Link className={cn(buttonVariants({ variant: "store", size: "store" }), "mt-8 bg-hivis text-paper hover:bg-paper hover:text-ink")} href="/chat">
                เปิดแชทเว็บ →
              </Link>
            </div>
          </div>
        </section>
      )}
    </div>
  );
}

function Metric({ index, value, detail }: { index: string; value: string; detail: string }) {
  return (
    <div className="px-4 first:pl-0">
      <div className="label-mono mb-2 text-graphite">{index}</div>
      <div className="font-display text-4xl leading-none font-bold text-ink md:text-5xl">
        {value}
        <span className="text-hivis">.</span>
      </div>
      <p className="mt-2 text-sm text-graphite">{detail}</p>
    </div>
  );
}
