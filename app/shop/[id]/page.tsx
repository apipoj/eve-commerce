import Link from "next/link";
import { notFound } from "next/navigation";
import { buttonVariants } from "@/components/ui/button";
import { AddToCartButton } from "@/components/shop/add-to-cart-button";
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

  return (
    <article>
      <section className="border-b border-rule">
        <div className="mx-auto max-w-7xl px-4 py-4 sm:px-6">
          <nav aria-label="เส้นทางหน้า" className="flex flex-wrap items-center gap-3 text-sm">
            <Link className="label-mono text-graphite transition-colors hover:text-hivis" href="/shop">
              SHOP
            </Link>
            <span className="label-mono text-concrete">/</span>
            <Link
              className="label-mono text-graphite transition-colors hover:text-hivis"
              href={`/shop?category=${product.category}`}
            >
              {copy.nameTh}
            </Link>
            <span className="label-mono text-concrete">/</span>
            <span className="label-mono text-ink">{product.nameTh}</span>
          </nav>
        </div>
      </section>

      <section className="mx-auto max-w-7xl px-4 py-10 sm:px-6 lg:py-16">
        <div className="grid items-start gap-10 lg:grid-cols-12 lg:gap-14">
          <div className="lg:col-span-7">
            <div className="relative aspect-square overflow-hidden border border-rule bg-paper">
              <ProductMedia
                align="center"
                alt={product.nameTh}
                category={category}
                className="h-full w-full"
                label={product.sku}
                productId={product.id}
                sizes="(min-width: 1024px) 50vw, 100vw"
                title={product.nameTh}
              />
            </div>
          </div>

          <div className="lg:col-span-5">
            <p className="label-mono mb-4 text-hivis">
              ITEM · {copy.code} / {copy.nameTh}
            </p>
            <h1 className="font-display text-[clamp(2rem,3.5vw,3rem)] leading-[0.95] font-bold text-ink">
              {product.nameTh}
            </h1>
            <p className="mt-2 text-lg text-graphite">{product.nameEn}</p>

            <dl className="mt-8 divide-y divide-ink/10 border-t border-b border-rule">
              <Spec label="SKU" value={product.sku} mono />
              <Spec label="CATEGORY" value={`${copy.nameTh} / ${copy.nameEn}`} />
              <div className="grid grid-cols-[7.5rem_1fr] gap-4 py-4">
                <dt className="label-mono text-graphite">STATUS</dt>
                <dd className="label-mono inline-flex items-center gap-2 text-ink">
                  <span className={cn("size-2 rounded-full", inStock ? "bg-hivis" : "bg-graphite")} />
                  <span>{inStock ? `IN STOCK · คงเหลือ ${product.stock}` : "หมดสต็อก"}</span>
                </dd>
              </div>
              <div className="grid grid-cols-[7.5rem_1fr] gap-4 py-4">
                <dt className="label-mono text-graphite">PRICE</dt>
                <dd>
                  <p className="font-mono text-3xl leading-none font-semibold text-ink">
                    {formatThb(product.priceThbSatang)}
                  </p>
                  <p className="label-mono mt-1 text-graphite">ราคาเป็นบาท · THB</p>
                </dd>
              </div>
            </dl>

            <div className="mt-8">
              <div className="label-mono mb-3 text-graphite">DESCRIPTION · รายละเอียด</div>
              <p className="leading-relaxed text-ink">{product.descriptionTh}</p>
              <p className="mt-3 leading-relaxed text-graphite">{product.descriptionEn}</p>
            </div>

            <AddToCartButton disabled={!inStock} productId={product.id} />

            <div className="mt-6">
              <Link className={cn(buttonVariants({ variant: "store-outline", size: "store" }))} href="/shop">
                กลับไปหน้าร้าน
              </Link>
            </div>

            <div className="mt-10 grid grid-cols-2 gap-px border border-rule bg-ink/10">
              <aside className="bg-chalk p-4">
                <div className="label-mono mb-1 text-graphite">01 / CATALOG</div>
                <p className="font-display text-base font-semibold text-ink">สินค้าตัวอย่างเท่านั้น</p>
              </aside>
              <aside className="bg-chalk p-4">
                <div className="label-mono mb-1 text-graphite">02 / PRICE</div>
                <p className="font-display text-base font-semibold text-ink">คิดราคาเป็นบาท</p>
              </aside>
              <aside className="bg-chalk p-4">
                <div className="label-mono mb-1 text-graphite">03 / CHAT</div>
                <p className="font-display text-base font-semibold text-ink">ถามร้านได้ในแชทเว็บ</p>
              </aside>
              <aside className="bg-chalk p-4">
                <div className="label-mono mb-1 text-graphite">04 / PAY</div>
                <p className="font-display text-base font-semibold text-ink">ชำระเงินแบบทดลอง</p>
              </aside>
            </div>
          </div>
        </div>
      </section>
    </article>
  );
}

function Spec({ label, value, mono }: { label: string; value: string; mono?: boolean }) {
  return (
    <div className="grid grid-cols-[7.5rem_1fr] gap-4 py-4">
      <dt className="label-mono text-graphite">{label}</dt>
      <dd className={cn("text-ink", mono && "font-mono")}>{value}</dd>
    </div>
  );
}
