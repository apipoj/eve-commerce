import Image from "next/image";
import { productImageSrc } from "@/lib/catalog/product-images";
import { ProductPlate } from "@/components/shop/product-plate";
import { cn } from "@/lib/class-names";
import type { CatalogCategory } from "@/lib/catalog/seed-data";

export function ProductMedia({
  productId,
  category,
  alt,
  title,
  subtitle,
  sku,
  priceThb,
  variant = "card",
  className,
  sizes = "(min-width: 1024px) 40vw, 100vw",
}: {
  productId: string;
  category: CatalogCategory;
  alt: string;
  title?: string;
  subtitle?: string;
  sku?: string;
  priceThb?: string;
  variant?: "card" | "detail" | "compact";
  className?: string;
  sizes?: string;
}) {
  const src = productImageSrc(productId);
  if (!src) {
    return (
      <ProductPlate
        category={category}
        className={className}
        priceThb={priceThb}
        sku={sku}
        subtitle={subtitle}
        title={title}
        variant={variant}
      />
    );
  }
  return (
    <div className={cn("relative aspect-square overflow-hidden bg-paper", className)}>
      <Image alt={alt} className="object-cover" fill loading="eager" sizes={sizes} src={src} />
    </div>
  );
}

export function ProductThumb({
  productId,
  category,
  sku,
  alt,
  className,
}: {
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
  return (
    <div className={cn("size-14 shrink-0 overflow-hidden border border-ink/20 sm:size-16", className)}>
      <ProductPlate category={category ?? "home"} className="h-full w-full" sku={sku} variant="compact" />
    </div>
  );
}
