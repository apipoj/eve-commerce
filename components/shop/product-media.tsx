import Image from "next/image";
import { productImageSrc } from "@/lib/catalog/product-images";
import { ProductPlate } from "@/components/shop/product-plate";
import { asCatalogCategory } from "@/lib/catalog/category-copy";
import { plateFacts as lookupPlateFacts } from "@/lib/storefront/plate-facts";
import { cn } from "@/lib/class-names";
import type { CatalogCategory } from "@/lib/catalog/seed-data";
import { tr, type Locale } from "@/lib/i18n/locale";

function plateFacts(productId: string, sku?: string) {
  const known = lookupPlateFacts(productId);
  return { sku: sku ?? known.sku, spec: known.spec };
}

/** Product photo when one exists, otherwise the Blueprint Spec Plate. */
export function ProductMedia({
  productId,
  category,
  alt,
  sku,
  variant = "card",
  className,
  sizes = "(min-width: 1024px) 40vw, 100vw",
  priority = false,
  locale = "th",
}: {
  locale?: Locale;
  productId: string;
  category: CatalogCategory;
  /** Photo alt text, also the plate's accessible name. Empty means decorative. */
  alt: string;
  sku?: string;
  variant?: "card" | "detail" | "compact";
  className?: string;
  sizes?: string;
  priority?: boolean;
}) {
  const src = productImageSrc(productId);
  if (!src) {
    const facts = plateFacts(productId, sku);
    return (
      <ProductPlate
        category={category}
        className={className}
        label={
          alt
            ? tr(
                locale,
                `แผ่นแบบสินค้า ${alt}${facts.sku ? ` รหัส ${facts.sku}` : ""}`,
                `Product plate for ${alt}${facts.sku ? `, SKU ${facts.sku}` : ""}`,
              )
            : undefined
        }
        locale={locale}
        sku={facts.sku}
        spec={facts.spec}
        variant={variant}
      />
    );
  }
  return (
    <div
      className={cn(
        "relative overflow-hidden bg-paper",
        variant === "card" ? "aspect-video sm:aspect-[4/3]" : "aspect-square",
        className,
      )}
    >
      <Image
        alt={alt}
        className="object-cover"
        fetchPriority={priority ? "high" : undefined}
        fill
        loading={priority || variant === "detail" ? "eager" : "lazy"}
        sizes={sizes}
        src={src}
      />
    </div>
  );
}

export function ProductThumb({
  productId,
  category,
  sku,
  alt,
  className,
  locale = "th",
}: {
  locale?: Locale;
  productId: string;
  category?: CatalogCategory;
  sku?: string;
  alt: string;
  className?: string;
}) {
  const src = productImageSrc(productId);
  if (src) {
    return (
      <div className={cn("relative size-14 shrink-0 overflow-hidden border border-ink/20 bg-chalk sm:size-16", className)}>
        <Image alt={alt} className="object-cover" fill sizes="64px" src={src} />
      </div>
    );
  }
  const facts = plateFacts(productId, sku);
  return (
    <div className={cn("size-14 shrink-0 overflow-hidden border border-ink/20 sm:size-16", className)}>
      <ProductPlate
        category={category ?? asCatalogCategory("home")}
        className="h-full w-full"
        label={alt ? tr(locale, `แผ่นแบบสินค้า ${alt}`, `Product plate for ${alt}`) : undefined}
        locale={locale}
        sku={facts.sku}
        variant="compact"
      />
    </div>
  );
}
