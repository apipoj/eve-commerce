import { SalePrice } from "@/components/shop/sale-price";
import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { CheckCircle2, MessageSquare, XCircle } from "lucide-react";
import { buttonVariants } from "@/components/ui/button";
import { JsonLd } from "@/components/seo/json-ld";
import { AddToCartButton } from "@/components/shop/add-to-cart-button";
import { DemoStamp } from "@/components/shop/demo-stamp";
import { ProductCard } from "@/components/shop/product-card";
import { ProductMedia } from "@/components/shop/product-media";
import { cn } from "@/lib/class-names";
import { formatThb } from "@/lib/catalog/money";
import { asCatalogCategory, categoryCopy } from "@/lib/catalog/category-copy";
import { productImageSrc } from "@/lib/catalog/product-images";
import { getProductById, searchProducts } from "@/lib/catalog/store";
import { applicationOrigin } from "@/lib/environment/origin";
import { pairsWellWith } from "@/lib/storefront/catalog-facts";
import { aboutPath, collectionPath, NOINDEX, pageAlternates, productJsonLd, productPath } from "@/lib/storefront/seo";
import { getLocale } from "@/lib/i18n/server";
import { localePath, openGraphLocale, tr } from "@/lib/i18n/locale";

export async function generateMetadata({ params }: { params: Promise<{ id: string }> }): Promise<Metadata> {
  const { id } = await params;
  const locale = await getLocale();
  const product = await getProductById(id);
  if (!product) {
    return { title: tr(locale, "ไม่พบสินค้า / Product not found", "Product not found"), robots: NOINDEX };
  }

  const title = tr(locale, `${product.nameTh} / ${product.nameEn}`, product.nameEn);
  const description = tr(
    locale,
    `${product.descriptionTh} ${product.descriptionEn} สินค้าตัวอย่าง ชำระเงินแบบทดลอง / Demo item, mock payment.`,
    `${product.descriptionEn} Demo item with mock payment.`,
  );
  const alternates = pageAlternates(locale, `/shop/${encodeURIComponent(product.id)}`);
  const canonical = alternates.canonical;
  const image = productImageSrc(product.id);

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
      ...(image ? { images: [{ url: image, alt: tr(locale, product.nameTh, product.nameEn) }] } : {}),
    },
  };
}

const specRow = "grid grid-cols-[8rem_1fr] gap-3 py-3";

export default async function ProductPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const locale = await getLocale();
  const [product, catalog] = await Promise.all([getProductById(id), searchProducts({ limit: 30 })]);
  if (!product) notFound();

  const category = asCatalogCategory(product.category);
  const copy = categoryCopy[category];
  const inStock = product.stock > 0;
  const priceThb = formatThb(product.priceThbSatang);
  const pairs = pairsWellWith(product, catalog, 4);
  const jsonLd = productJsonLd({
    product,
    origin: applicationOrigin(),
    categoryNameTh: copy.nameTh,
    categoryNameEn: copy.nameEn,
    imagePath: productImageSrc(product.id),
    locale,
  });
  const productName = tr(locale, product.nameTh, product.nameEn);

  return (
    <article
      className="mx-auto max-w-7xl px-3 pt-3 pb-12 sm:px-6 sm:pt-5"
      data-demo-only="true"
      data-price-satang={product.priceThbSatang}
      data-sku={product.sku}
      data-stock={product.stock}
    >
      <JsonLd data={jsonLd} />

      <nav aria-label={tr(locale, "เส้นทางหน้า", "Breadcrumb")} className="mb-4 flex flex-wrap items-center gap-1 border-b border-ink/15 pb-2 text-sm">
        <Link
          className="inline-flex min-h-11 items-center px-1 text-soot transition-colors hover:text-hivis-ink hover:underline"
          href={localePath(locale, "/shop")}
        >
          {tr(locale, "หน้าร้าน", "Shop")}
        </Link>
        <span aria-hidden className="px-1 text-graphite">
          /
        </span>
        <Link
          className="inline-flex min-h-11 items-center px-1 text-soot transition-colors hover:text-hivis-ink hover:underline"
          href={collectionPath(category, locale)}
        >
          {tr(locale, copy.nameTh, copy.nameEn)}
        </Link>
        <span aria-hidden className="px-1 text-graphite">
          /
        </span>
        <span aria-current="page" className="inline-flex min-h-11 items-center px-1 font-medium text-ink">
          {productName}
        </span>
      </nav>

      <div className="grid items-start gap-8 lg:grid-cols-12 lg:gap-12">
        <div className="lg:sticky lg:top-24 lg:col-span-6">
          <div className="relative border border-ink/20 bg-chalk">
            <span aria-hidden className="desk-crop-mark desk-crop-tl" />
            <span aria-hidden className="desk-crop-mark desk-crop-tr" />
            <span aria-hidden className="desk-crop-mark desk-crop-bl" />
            <span aria-hidden className="desk-crop-mark desk-crop-br" />
            <ProductMedia
              alt={productName}
              category={category}
              className="h-full w-full"
              locale={locale}
              priority
              productId={product.id}
              sizes="(min-width: 1024px) 48vw, 100vw"
              sku={product.sku}
              variant="detail"
            />
          </div>
        </div>

        <div className="lg:col-span-6">
          <h1 className="font-display text-3xl leading-tight font-bold tracking-tight text-ink sm:text-4xl">
            {productName}
          </h1>
          {locale === "th" ? (
            <p className="mt-1 text-base text-graphite sm:text-lg" lang="en">
              {product.nameEn}
            </p>
          ) : null}

          <div className="mt-5 flex flex-wrap items-baseline justify-between gap-4 border-y border-ink/20 bg-chalk px-4 py-4">
            <div>
              <p className="store-label text-graphite">{tr(locale, "ราคา", "Price")}</p>
              <SalePrice locale={locale} product={product} />
              <p className="mt-0.5 font-mono text-3xl leading-none font-bold text-ink tabular-nums">{priceThb}</p>
            </div>
            <div className="flex items-center gap-2 text-sm font-semibold">
              {inStock ? (
                <span className="inline-flex items-center gap-1.5 text-success">
                  <CheckCircle2 aria-hidden className="size-4 shrink-0" />
                  <span>{tr(locale, `มีสินค้า คงเหลือ ${product.stock} ชิ้น`, `In stock, ${product.stock} left`)}</span>
                </span>
              ) : (
                <span className="inline-flex items-center gap-1.5 text-destructive">
                  <XCircle aria-hidden className="size-4 shrink-0" />
                  <span>{tr(locale, "หมดสต็อก", "Out of stock")}</span>
                </span>
              )}
            </div>
          </div>

          <AddToCartButton disabled={!inStock} locale={locale} productId={product.id} stock={product.stock} />

          <div className="mt-3">
            <Link
              className={cn(buttonVariants({ variant: "store-outline", size: "store" }), "w-full sm:w-auto")}
              href={`${localePath(locale, "/chat")}?product=${encodeURIComponent(product.id)}`}
            >
              <MessageSquare aria-hidden className="size-4" />
              <span>{tr(locale, "ถามแชทเรื่องสินค้านี้", "Ask the chat about this product")}</span>
            </Link>
          </div>

          <div className="mt-6 flex flex-wrap items-center gap-x-3 gap-y-1 border border-ink/20 bg-paper px-3 py-1">
            <DemoStamp
              compact
              label={tr(locale, "สินค้าตัวอย่าง ชำระเงินแบบทดลอง ไม่ตัดเงินจริง", "Sample product. Mock payment, no real charge.")}
              shortLabel={tr(locale, "สินค้าตัวอย่าง ไม่ตัดเงินจริง", "Sample, no real charge")}
            />
            <Link
              className="inline-flex min-h-11 items-center text-sm font-semibold text-hivis-ink underline underline-offset-4 hover:text-ink"
              href={aboutPath(locale)}
            >
              {tr(locale, "อ่านกติการ้านทดลอง", "Read the demo store rules")}
            </Link>
          </div>

          <section aria-labelledby="spec-title" className="mt-8">
            <h2 className="font-display text-lg font-bold text-ink" id="spec-title">
              {tr(locale, "ข้อมูลสินค้า", "Specifications")}{" "}
              {locale === "th" ? (
                <span className="text-sm font-medium text-graphite" lang="en">
                  Specifications
                </span>
              ) : null}
            </h2>
            <dl className="mt-2 divide-y divide-ink/15 border-t border-b border-ink/20 text-sm">
              <div className={specRow}>
                <dt className="store-label text-graphite">{tr(locale, "รหัสสินค้า", "SKU")}</dt>
                <dd className="font-mono font-medium text-ink tabular-nums">{product.sku}</dd>
              </div>
              <div className={specRow}>
                <dt className="store-label text-graphite">{tr(locale, "หมวดหมู่", "Department")}</dt>
                <dd className="text-ink">
                  {locale === "th" ? (
                    <>
                      {copy.nameTh} <span lang="en">({copy.nameEn})</span>
                    </>
                  ) : (
                    copy.nameEn
                  )}
                </dd>
              </div>
              <div className={specRow}>
                <dt className="store-label text-graphite">{tr(locale, "ราคา", "Price")}</dt>
                <dd className="font-mono font-medium text-ink tabular-nums">{priceThb}</dd>
              </div>
              <div className={specRow}>
                <dt className="store-label text-graphite">{tr(locale, "สต็อก", "Stock")}</dt>
                <dd className="text-ink">
                  {inStock ? tr(locale, `${product.stock} ชิ้น`, `${product.stock} ${product.stock === 1 ? "unit" : "units"}`) : tr(locale, "หมดสต็อก", "Out of stock")}
                </dd>
              </div>
              <div className={specRow}>
                <dt className="store-label text-graphite">{tr(locale, "ประเภทแคตตาล็อก", "Catalog type")}</dt>
                <dd className="text-ink">
                  {locale === "th" ? (
                    <>
                      ตัวอย่าง / <span lang="en">Sample</span>
                    </>
                  ) : (
                    "Sample"
                  )}
                </dd>
              </div>
            </dl>
          </section>

          <section aria-labelledby="description-title" className="mt-8">
            <h2 className="font-display text-lg font-bold text-ink" id="description-title">
              {tr(locale, "รายละเอียดสินค้า", "Description")}
            </h2>
            <p className="mt-2 text-base leading-relaxed text-ink">{tr(locale, product.descriptionTh, product.descriptionEn)}</p>
            {locale === "th" ? (
              <p className="mt-2 text-sm leading-relaxed text-soot" lang="en">
                {product.descriptionEn}
              </p>
            ) : null}
          </section>
        </div>
      </div>

      {pairs.length > 0 ? (
        <section aria-labelledby="pairs-title" className="mt-14 border-t border-ink/20 pt-8">
          <div className="flex flex-wrap items-baseline justify-between gap-2">
            <h2 className="font-display text-2xl font-bold text-ink" id="pairs-title">
              {tr(locale, "สินค้าที่ใช้คู่กัน", "Pairs well with")}
            </h2>
            {locale === "th" ? (
              <p className="text-sm text-graphite" lang="en">
                Pairs well with
              </p>
            ) : null}
          </div>
          <ul className="mt-4 grid grid-cols-2 gap-3 sm:gap-4 lg:grid-cols-4">
            {pairs.map((item) => (
              <li className="min-w-0" key={item.id}>
                <ProductCard locale={locale} product={item} />
              </li>
            ))}
          </ul>
        </section>
      ) : null}
    </article>
  );
}
