import { SalePrice } from "@/components/shop/sale-price";
import Link from "next/link";
import { ProductMedia } from "@/components/shop/product-media";
import { asCatalogCategory } from "@/lib/catalog/category-copy";
import { formatThb } from "@/lib/catalog/money";
import { productImageSrc } from "@/lib/catalog/product-images";
import { productPath } from "@/lib/storefront/seo";
import { tr, type Locale } from "@/lib/i18n/locale";
import { cn } from "@/lib/class-names";

export type ProductCardItem = {
  id: string;
  sku: string;
  category: string;
  nameTh: string;
  nameEn: string;
  priceThbSatang: number;
  compareAtThbSatang?: number | null;
  stock: number;
};

/** Shared card anatomy for photo and plate products: media, name (Thai pages add the English name), price, stock. */
export function ProductCard({
  product,
  headingLevel = "h3",
  locale,
  sizes = "(min-width: 1024px) 25vw, (min-width: 768px) 33vw, 50vw",
}: {
  product: ProductCardItem;
  headingLevel?: "h2" | "h3";
  locale: Locale;
  sizes?: string;
}) {
  const Heading = headingLevel;
  const category = asCatalogCategory(product.category);
  const inStock = product.stock > 0;
  const hasPhoto = Boolean(productImageSrc(product.id));

  return (
    <Link
      className="group flex h-full flex-col border border-ink/20 bg-chalk transition-colors hover:border-ink hover:bg-paper"
      data-demo-only="true"
      data-price-satang={product.priceThbSatang}
      data-sku={product.sku}
      data-stock={product.stock}
      href={productPath(product.id, locale)}
    >
      <div className="relative border-b border-ink/15">
        <ProductMedia
          alt=""
          category={category}
          locale={locale}
          productId={product.id}
          sizes={sizes}
          sku={product.sku}
          variant="card"
        />
        {hasPhoto ? (
          <span className="absolute top-3 left-3 border border-ink bg-ink px-1.5 py-0.5 font-mono text-xs leading-none font-semibold text-paper tabular-nums">
            {product.sku}
          </span>
        ) : null}
      </div>

      <div className="flex flex-1 flex-col p-3 sm:p-4">
        <Heading className="font-display text-base leading-snug font-bold text-ink transition-colors group-hover:text-hivis-ink sm:text-lg">
          {tr(locale, product.nameTh, product.nameEn)}
        </Heading>
        {locale === "th" ? (
          <p className="mt-0.5 mb-2 line-clamp-1 text-sm text-graphite sm:mb-3" lang="en">
            {product.nameEn}
          </p>
        ) : (
          <div className="mb-2 sm:mb-3" />
        )}
        <SalePrice locale={locale} product={product} />
        <div className="mt-auto flex flex-wrap items-baseline justify-between gap-x-2 border-t border-ink/10 pt-2.5">
          <p className="font-mono text-base font-bold text-ink tabular-nums sm:text-lg">
            {formatThb(product.priceThbSatang)}
          </p>
          <p className={cn("text-sm", inStock ? "text-success" : "text-destructive")}>
            {inStock
              ? tr(locale, `มีสินค้า ${product.stock} ชิ้น`, `${product.stock} in stock`)
              : tr(locale, "หมดสต็อก", "Out of stock")}
          </p>
        </div>
      </div>
    </Link>
  );
}
