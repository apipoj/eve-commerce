import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft, CheckCircle2, MessageSquare, XCircle } from "lucide-react";
import { buttonVariants } from "@/components/ui/button";
import { AddToCartButton } from "@/components/shop/add-to-cart-button";
import { DemoStamp } from "@/components/shop/demo-stamp";
import { ProductMedia } from "@/components/shop/product-media";
import { cn } from "@/lib/class-names";
import { formatThb } from "@/lib/catalog/money";
import { asCatalogCategory, categoryCopy } from "@/lib/catalog/category-copy";
import { getProductById } from "@/lib/catalog/store";

export async function generateMetadata({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const product = await getProductById(id);
  if (!product) return { title: "Product" };
  return { title: `${product.nameTh} / ${product.nameEn}` };
}

export default async function ProductPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const product = await getProductById(id);
  if (!product) notFound();
  const category = asCatalogCategory(product.category);
  const copy = categoryCopy[category];
  const inStock = product.stock > 0;
  const priceThb = formatThb(product.priceThbSatang);

  return (
    <article className="mx-auto max-w-7xl px-3 pt-3 pb-12 sm:px-6 sm:pt-5">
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
          href={`/shop?category=${product.category}`}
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
        <div className="lg:col-span-6">
          <div className="relative border border-ink/20 bg-chalk">
            <span aria-hidden className="desk-crop-mark desk-crop-tl" />
            <span aria-hidden className="desk-crop-mark desk-crop-tr" />
            <span aria-hidden className="desk-crop-mark desk-crop-bl" />
            <span aria-hidden className="desk-crop-mark desk-crop-br" />
            <ProductMedia
              alt={product.nameTh}
              category={category}
              className="h-full w-full"
              priceThb={priceThb}
              productId={product.id}
              sizes="(min-width: 1024px) 48vw, 100vw"
              sku={product.sku}
              subtitle={product.nameEn}
              title={product.nameTh}
              variant="detail"
            />
          </div>
        </div>

        <div className="lg:col-span-6">
          <h1 className="font-display text-3xl leading-tight font-bold tracking-tight text-ink sm:text-4xl">
            {product.nameTh}
          </h1>
          <p className="mt-1 text-base text-graphite sm:text-lg">{product.nameEn}</p>

          <div className="mt-5 flex flex-wrap items-baseline justify-between gap-4 border-y border-ink/20 bg-chalk px-4 py-4">
            <div>
              <p className="store-label text-graphite">ราคา</p>
              <p className="mt-0.5 font-mono text-3xl leading-none font-bold text-ink tabular-nums">
                {priceThb}
              </p>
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

          <dl className="mt-6 divide-y divide-ink/15 border-t border-b border-ink/20 text-sm">
            <div className="grid grid-cols-[7.5rem_1fr] gap-3 py-3">
              <dt className="store-label text-graphite">รหัสสินค้า</dt>
              <dd className="font-mono font-medium text-ink tabular-nums">{product.sku}</dd>
            </div>
            <div className="grid grid-cols-[7.5rem_1fr] gap-3 py-3">
              <dt className="store-label text-graphite">หมวดหมู่</dt>
              <dd className="text-ink">
                {copy.nameTh} ({copy.nameEn})
              </dd>
            </div>
            <div className="grid grid-cols-[7.5rem_1fr] gap-3 py-3">
              <dt className="store-label text-graphite">สกุลเงิน</dt>
              <dd className="text-ink">บาท (THB)</dd>
            </div>
          </dl>

          <div className="mt-6">
            <h2 className="store-label text-graphite">รายละเอียดสินค้า</h2>
            <p className="mt-2 text-base leading-relaxed text-ink">{product.descriptionTh}</p>
            <p className="mt-2 text-sm leading-relaxed text-soot">{product.descriptionEn}</p>
          </div>

          <div className="mt-6 border border-ink/20">
            <DemoStamp
              className="border-b-0"
              label="สินค้าตัวอย่างสำหรับการทดสอบเท่านั้น ชำระเงินแบบทดลอง ไม่ตัดเงินจริง"
            />
          </div>

          <div className="mt-6 flex flex-wrap gap-3">
            <Link className={cn(buttonVariants({ variant: "store-outline", size: "store" }))} href="/chat">
              <MessageSquare aria-hidden className="size-4" />
              <span>ถามสินค้านี้ในแชทเว็บ</span>
            </Link>
            <Link className={cn(buttonVariants({ variant: "store-outline", size: "store" }))} href="/shop">
              <ArrowLeft aria-hidden className="size-4" />
              <span>กลับไปหน้าร้าน</span>
            </Link>
          </div>
        </div>
      </div>
    </article>
  );
}
