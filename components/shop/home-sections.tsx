import Image from "next/image";
import Link from "next/link";
import { CreditCard, MessageSquare, MessagesSquare, Package, Truck } from "lucide-react";
import { buttonVariants } from "@/components/ui/button";
import { categoryIcon } from "@/components/shop/category-icon";
import { ProductCard, type ProductCardItem } from "@/components/shop/product-card";
import { categoryList } from "@/lib/catalog/category-copy";
import { productImageSrc } from "@/lib/catalog/product-images";
import type { CatalogCategory } from "@/lib/catalog/seed-data";
import type { DepartmentStats } from "@/lib/storefront/catalog-facts";
import { departmentCode } from "@/lib/storefront/plate-facts";
import { collectionPath, productPath } from "@/lib/storefront/seo";
import { localePath, tr, type Locale } from "@/lib/i18n/locale";
import { cn } from "@/lib/class-names";
import { demoShippingNoteEn, demoShippingNoteTh } from "@/lib/commerce/shipping";

export function HomeHero({ total, collage, locale }: { total: number; collage: ProductCardItem[]; locale: Locale }) {
  return (
    <section aria-labelledby="home-hero-title" className="grid items-center gap-6 border-b border-ink/20 pb-8 lg:grid-cols-12 lg:gap-10 lg:pb-10">
      <div className="lg:col-span-6">
        <h1
          className="font-display text-3xl leading-tight font-bold tracking-tight text-balance text-ink sm:text-4xl lg:text-5xl"
          id="home-hero-title"
        >
          {tr(
            locale,
            `ของใช้ประจำวัน ${total} รายการ เลือกจากชั้นวางหรือสั่งผ่านแชท`,
            `${total} everyday home goods. Browse the shelves or shop by chat.`,
          )}
        </h1>
        <p className="mt-3 max-w-xl text-base leading-relaxed text-soot">
          {tr(
            locale,
            "ร้านค้าตัวอย่างสำหรับทดสอบแชทซื้อของ ราคาเป็นบาท สั่งและชำระเงินแบบทดลองได้ครบขั้นตอน ไม่ตัดเงินจริง",
            "A demo store for testing a shopping chat agent. Prices are in Thai baht, and you can place and pay for an order from start to finish with nothing charged.",
          )}
        </p>
        {locale === "th" ? (
          <p className="mt-1 max-w-xl text-sm leading-relaxed text-graphite" lang="en">
            {total} everyday home goods. Browse the shelves or shop by chat. Demo checkout, no real charge.
          </p>
        ) : null}
        <div className="mt-6 flex flex-wrap items-center gap-x-5 gap-y-3">
          <a className={buttonVariants({ variant: "store", size: "store" })} href="#catalog">
            {tr(locale, "เลือกดูสินค้า", "Browse products")}
          </a>
          <Link
            className="inline-flex min-h-11 items-center gap-1.5 text-sm font-semibold text-ink underline underline-offset-4 hover:text-hivis-ink"
            href={localePath(locale, "/chat")}
          >
            <MessageSquare aria-hidden className="size-4" />
            {tr(locale, "ให้แชทช่วยเลือก", "Let the chat help you choose")}
          </Link>
        </div>
      </div>

      {collage.length > 0 ? (
        <ul className="grid grid-cols-2 gap-3 sm:gap-4 lg:col-span-6" aria-label={tr(locale, "สินค้าที่มีรูปถ่าย", "Products with photos")}>
          {collage.map((product, index) => {
            const src = productImageSrc(product.id);
            if (!src) return null;
            return (
              <li className={cn(index === 1 && "sm:mt-10")} key={product.id}>
                <Link
                  className="group relative block border border-ink/20 bg-chalk transition-colors hover:border-ink"
                  data-demo-only="true"
                  data-price-satang={product.priceThbSatang}
                  data-sku={product.sku}
                  data-stock={product.stock}
                  href={productPath(product.id, locale)}
                >
                  <span aria-hidden className="desk-crop-mark desk-crop-tl" />
                  <span aria-hidden className="desk-crop-mark desk-crop-tr" />
                  <span aria-hidden className="desk-crop-mark desk-crop-bl" />
                  <span aria-hidden className="desk-crop-mark desk-crop-br" />
                  <div className="relative aspect-[4/3] overflow-hidden sm:aspect-[4/5]">
                    <Image
                      alt={tr(locale, product.nameTh, product.nameEn)}
                      className="object-cover"
                      fetchPriority={index === 0 ? "high" : undefined}
                      fill
                      loading="eager"
                      sizes="(min-width: 1024px) 24vw, 50vw"
                      src={src}
                    />
                  </div>
                  <span className="absolute bottom-3 left-3 border border-ink bg-ink px-1.5 py-0.5 font-mono text-xs leading-none font-semibold text-paper tabular-nums group-hover:bg-hivis group-hover:text-ink">
                    {product.sku}
                  </span>
                </Link>
              </li>
            );
          })}
        </ul>
      ) : null}
    </section>
  );
}

const trustCells = [
  {
    icon: Truck,
    th: "จัดส่งแบบทดลอง",
    en: "Mock shipping",
    body: { th: demoShippingNoteTh(), en: demoShippingNoteEn() },
  },
  {
    icon: CreditCard,
    th: "ชำระเงินทดลอง",
    en: "Mock payment",
    body: { th: "ไม่มีช่องกรอกเลขบัตร และไม่ตัดเงินจริง", en: "No card fields and no real charge." },
  },
  {
    icon: MessagesSquare,
    th: "แชทได้ทั้งไทยและอังกฤษ",
    en: "Thai and English chat",
    body: { th: "ถามราคา เทียบสินค้า และใส่ตะกร้าผ่านแชทเว็บ", en: "Ask about prices, compare products and fill your cart in the web chat." },
  },
  {
    icon: Package,
    th: "แคตตาล็อกตัวอย่าง",
    en: "Sample catalog",
    body: { th: "สินค้าเป็นรายการสมมติ สต็อกลดลงเมื่อสั่งทดลอง", en: "Every product is a sample. Stock goes down when you place a demo order." },
  },
] as const;

export function TrustStrip({ locale }: { locale: Locale }) {
  return (
    <section aria-label={tr(locale, "กติการ้านทดลอง", "Demo store rules")} className="mt-6 border border-ink/20 bg-chalk">
      <ul className="grid gap-px bg-ink/15 sm:grid-cols-2 lg:grid-cols-4">
        {trustCells.map(({ icon: Icon, th, en, body }) => (
          <li className="flex gap-3 bg-chalk px-4 py-4" key={en}>
            <Icon aria-hidden className="mt-0.5 size-5 shrink-0 text-blueprint" strokeWidth={1.5} />
            <div className="min-w-0">
              <p className="text-sm font-semibold text-ink">
                {locale === "th" ? (
                  <>
                    {th} <span className="font-normal text-graphite" lang="en">/ {en}</span>
                  </>
                ) : (
                  en
                )}
              </p>
              <p className="mt-0.5 text-sm leading-relaxed text-soot">{tr(locale, body.th, body.en)}</p>
            </div>
          </li>
        ))}
      </ul>
      <div className="flex flex-wrap items-center gap-x-2 border-t border-ink/15 px-4 text-sm text-soot">
        <span>{tr(locale, "อ่านกติกาและคำถามที่พบบ่อยได้ที่", "Read the rules and FAQ on")}</span>
        <Link
          className="inline-flex min-h-11 items-center font-semibold text-hivis-ink underline underline-offset-4 hover:text-ink"
          href={localePath(locale, "/shop/about")}
        >
          {tr(locale, "เกี่ยวกับร้านทดลอง", "the about page")}
        </Link>
      </div>
    </section>
  );
}

export function DepartmentIndex({ stats, locale }: { stats: Map<CatalogCategory, DepartmentStats>; locale: Locale }) {
  const departments = categoryList();
  return (
    <section aria-labelledby="departments-title" className="mt-10">
      <div className="flex flex-wrap items-baseline justify-between gap-2">
        <h2 className="font-display text-2xl font-bold text-ink" id="departments-title">
          {tr(locale, "เลือกดูตามหมวดหมู่", "Shop by department")}
        </h2>
        {locale === "th" ? (
          <p className="text-sm text-graphite" lang="en">
            Shop by department
          </p>
        ) : null}
      </div>
      <ul className="scrollbar-hide cat-scroll-fade mt-4 flex gap-3 overflow-x-auto pr-8 pb-1 lg:grid lg:grid-cols-4 lg:overflow-visible lg:pr-0 lg:pb-0">
        {departments.map((department) => {
          const Icon = categoryIcon[department.id];
          const count = stats.get(department.id)?.count ?? 0;
          return (
            <li className="w-44 shrink-0 lg:w-auto" key={department.id}>
              <Link
                className="group flex h-full min-h-28 flex-col justify-between gap-3 border border-ink/20 bg-chalk p-4 transition-colors hover:border-ink hover:bg-paper"
                href={collectionPath(department.id, locale)}
              >
                <div className="flex items-start justify-between gap-2">
                  <span className="font-mono text-sm font-semibold text-blueprint tabular-nums">
                    {departmentCode(department.id)}
                  </span>
                  <Icon aria-hidden className="size-6 text-blueprint" strokeWidth={1.25} />
                </div>
                <div>
                  <p className="font-display text-base leading-snug font-bold text-ink group-hover:text-hivis-ink">
                    {tr(locale, department.nameTh, department.nameEn)}
                  </p>
                  <p className="flex items-baseline justify-between gap-2 text-sm text-graphite">
                    {locale === "th" ? <span lang="en">{department.nameEn}</span> : <span />}
                    <span className="shrink-0">{tr(locale, `${count} รายการ`, `${count} ${count === 1 ? "item" : "items"}`)}</span>
                  </p>
                </div>
              </Link>
            </li>
          );
        })}
      </ul>
    </section>
  );
}

export function FeaturedShelf({ products, locale }: { products: ProductCardItem[]; locale: Locale }) {
  if (products.length === 0) return null;
  return (
    <section aria-labelledby="featured-title" className="mt-10">
      <div className="flex flex-wrap items-baseline justify-between gap-2">
        <h2 className="font-display text-2xl font-bold text-ink" id="featured-title">
          {tr(locale, "คัดของใช้ประจำวัน", "Everyday picks")}
        </h2>
        {locale === "th" ? (
          <p className="text-sm text-graphite" lang="en">
            Everyday picks
          </p>
        ) : null}
      </div>
      <ul className="mt-4 grid grid-cols-2 gap-3 sm:gap-4 lg:grid-cols-4">
        {products.map((product) => (
          <li className="min-w-0" key={product.id}>
            <ProductCard locale={locale} product={product} />
          </li>
        ))}
      </ul>
    </section>
  );
}

export function AgentBand({ locale }: { locale: Locale }) {
  return (
    <section aria-labelledby="agent-band-title" className="mt-14 border-2 border-ink bg-ink text-paper">
      <div className="flex flex-col gap-5 px-5 py-8 sm:px-8 md:flex-row md:items-center md:justify-between">
        <div className="max-w-2xl">
          <h2 className="font-display text-2xl leading-tight font-bold text-paper" id="agent-band-title">
            {tr(locale, "ไม่แน่ใจว่าจะเลือกชิ้นไหน ให้แชทช่วยจัดตะกร้า", "Not sure what to pick? Let the chat fill your cart.")}
          </h2>
          <p className="mt-2 text-sm leading-relaxed text-paper/85">
            {tr(
              locale,
              "บอกสิ่งที่ต้องการเป็นภาษาไทยหรืออังกฤษ แชทจะค้นสินค้า เทียบราคา และใส่ตะกร้าให้ ออเดอร์ทั้งหมดเป็นแบบทดลอง",
              "Tell the chat what you need. It finds products, compares prices and adds them to your cart. Every order is a demo.",
            )}
          </p>
          {locale === "th" ? (
            <p className="mt-1 text-sm text-paper/80" lang="en">
              Not sure what to pick? Ask the chat agent in Thai or English.
            </p>
          ) : null}
        </div>
        <Link
          className={cn(buttonVariants({ variant: "store-accent", size: "store" }), "shrink-0 border-hivis")}
          href={localePath(locale, "/chat")}
        >
          <MessageSquare aria-hidden className="size-4" />
          <span>{tr(locale, "เปิดแชทเว็บ", "Open web chat")}</span>
        </Link>
      </div>
    </section>
  );
}
