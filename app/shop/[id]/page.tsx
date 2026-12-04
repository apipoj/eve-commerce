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
import { collectionPath, NOINDEX, productJsonLd, productPath } from "@/lib/storefront/seo";

export async function generateMetadata({ params }: { params: Promise<{ id: string }> }): Promise<Metadata> {
  const { id } = await params;
  const product = await getProductById(id);
  if (!product) return { title: "ไม่พบสินค้า / Product not found", robots: NOINDEX };

  const title = `${product.nameTh} / ${product.nameEn}`;
  const description = `${product.descriptionTh} ${product.descriptionEn} สินค้าตัวอย่าง ชำระเงินแบบทดลอง / Demo item, mock payment.`;
  const canonical = productPath(product.id);
  const image = productImageSrc(product.id);

  return {
    title,
    description,
    alternates: { canonical },
    openGraph: {
      title,
      description,
      url: canonical,
      siteName: "Eve Commerce (demo)",
      locale: "th_TH",
      type: "website",
      ...(image ? { images: [{ url: image, alt: product.nameTh }] } : {}),
    },
  };
}

const specRow = "grid grid-cols-[8rem_1fr] gap-3 py-3";

export default async function ProductPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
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
  });

  return (
    <article
      className="mx-auto max-w-7xl px-3 pt-3 pb-12 sm:px-6 sm:pt-5"
      data-demo-only="true"
      data-price-satang={product.priceThbSatang}
      data-sku={product.sku}
      data-stock={product.stock}
    >
      <JsonLd data={jsonLd} />

      <nav aria-label="เส้นทางหน้า" className="mb-4 flex flex-wrap items-center gap-1 border-b border-ink/15 pb-2 text-sm">
        <Link
          className="inline-flex min-h-11 items-center px-1 text-soot transition-colors hover:text-hivis-ink hover:underline"
          href="/shop"
        >
          หน้าร้าน
        </Link>
        <span aria-hidden className="px-1 text-graphite">
          /
        </span>
        <Link
          className="inline-flex min-h-11 items-center px-1 text-soot transition-colors hover:text-hivis-ink hover:underline"
          href={collectionPath(category)}
        >
          {copy.nameTh}
        </Link>
        <span aria-hidden className="px-1 text-graphite">
          /
        </span>
        <span aria-current="page" className="inline-flex min-h-11 items-center px-1 font-medium text-ink">
          {product.nameTh}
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
              alt={product.nameTh}
              category={category}
              className="h-full w-full"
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
            {product.nameTh}
          </h1>
          <p className="mt-1 text-base text-graphite sm:text-lg" lang="en">
            {product.nameEn}
          </p>

          <div className="mt-5 flex flex-wrap items-baseline justify-between gap-4 border-y border-ink/20 bg-chalk px-4 py-4">
            <div>
              <p className="store-label text-graphite">ราคา</p>
              <SalePrice product={product} />
              <p className="mt-0.5 font-mono text-3xl leading-none font-bold text-ink tabular-nums">{priceThb}</p>
            </div>
            <div className="flex items-center gap-2 text-sm font-semibold">
              {inStock ? (
                <span className="inline-flex items-center gap-1.5 text-success">
                  <CheckCircle2 aria-hidden className="size-4 shrink-0" />
                  <span>มีสินค้า คงเหลือ {product.stock} ชิ้น</span>
                </span>
              ) : (
                <span className="inline-flex items-center gap-1.5 text-destructive">
                  <XCircle aria-hidden className="size-4 shrink-0" />
                  <span>หมดสต็อก</span>
                </span>
              )}
            </div>
          </div>

          <AddToCartButton disabled={!inStock} productId={product.id} stock={product.stock} />

          <div className="mt-3">
            <Link
              className={cn(buttonVariants({ variant: "store-outline", size: "store" }), "w-full sm:w-auto")}
              href={`/chat?product=${encodeURIComponent(product.id)}`}
            >
              <MessageSquare aria-hidden className="size-4" />
              <span>ถามแชทเรื่องสินค้านี้</span>
            </Link>
          </div>

          <div className="mt-6 flex flex-wrap items-center gap-x-3 gap-y-1 border border-ink/20 bg-paper px-3 py-1">
            <DemoStamp compact label="สินค้าตัวอย่าง ชำระเงินแบบทดลอง ไม่ตัดเงินจริง" shortLabel="สินค้าตัวอย่าง ไม่ตัดเงินจริง" />
            <Link
              className="inline-flex min-h-11 items-center text-sm font-semibold text-hivis-ink underline underline-offset-4 hover:text-ink"
              href="/shop/about"
            >
              อ่านกติการ้านทดลอง
            </Link>
          </div>

          <section aria-labelledby="spec-title" className="mt-8">
            <h2 className="font-display text-lg font-bold text-ink" id="spec-title">
              ข้อมูลสินค้า{" "}
              <span className="text-sm font-medium text-graphite" lang="en">
                Specifications
              </span>
            </h2>
            <dl className="mt-2 divide-y divide-ink/15 border-t border-b border-ink/20 text-sm">
              <div className={specRow}>
                <dt className="store-label text-graphite">รหัสสินค้า</dt>
                <dd className="font-mono font-medium text-ink tabular-nums">{product.sku}</dd>
              </div>
              <div className={specRow}>
                <dt className="store-label text-graphite">หมวดหมู่</dt>
                <dd className="text-ink">
                  {copy.nameTh} <span lang="en">({copy.nameEn})</span>
                </dd>
              </div>
              <div className={specRow}>
                <dt className="store-label text-graphite">ราคา</dt>
                <dd className="font-mono font-medium text-ink tabular-nums">{priceThb}</dd>
              </div>
              <div className={specRow}>
                <dt className="store-label text-graphite">สต็อก</dt>
                <dd className="text-ink">{inStock ? `${product.stock} ชิ้น` : "หมดสต็อก"}</dd>
              </div>
              <div className={specRow}>
                <dt className="store-label text-graphite">ประเภทแค็ตตาล็อก</dt>
                <dd className="text-ink">
                  ตัวอย่าง / <span lang="en">Sample</span>
                </dd>
              </div>
            </dl>
          </section>

          <section aria-labelledby="description-title" className="mt-8">
            <h2 className="font-display text-lg font-bold text-ink" id="description-title">
              รายละเอียดสินค้า
            </h2>
            <p className="mt-2 text-base leading-relaxed text-ink">{product.descriptionTh}</p>
            <p className="mt-2 text-sm leading-relaxed text-soot" lang="en">
              {product.descriptionEn}
            </p>
          </section>
        </div>
      </div>

      {pairs.length > 0 ? (
        <section aria-labelledby="pairs-title" className="mt-14 border-t border-ink/20 pt-8">
          <div className="flex flex-wrap items-baseline justify-between gap-2">
            <h2 className="font-display text-2xl font-bold text-ink" id="pairs-title">
              สินค้าที่ใช้คู่กัน
            </h2>
            <p className="text-sm text-graphite" lang="en">
              Pairs well with
            </p>
          </div>
          <ul className="mt-4 grid grid-cols-2 gap-3 sm:gap-4 lg:grid-cols-4">
            {pairs.map((item) => (
              <li className="min-w-0" key={item.id}>
                <ProductCard product={item} />
              </li>
            ))}
          </ul>
        </section>
      ) : null}
    </article>
  );
}
