import Image from "next/image";
import { productImageSrc } from "@/lib/catalog/product-images";
import { ProductPlate } from "@/components/shop/product-plate";
import { cn } from "@/lib/class-names";
import type { CatalogCategory } from "@/lib/catalog/seed-data";

export function ProductMedia({
  productId,
  category,
  alt,
  sku,
  variant = "card",
  className,
  sizes = "(min-width: 1024px) 40vw, 100vw",
}: {
  productId: string;
  category: CatalogCategory;
  alt: string;
  sku?: string;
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
        sku={sku}
        variant={variant}
      />
    );
  }
  return (
    <div className={cn("relative overflow-hidden bg-paper", variant === "card" ? "aspect-video sm:aspect-[4/3]" : "aspect-square", className)}>
      <Image alt={alt} className="object-cover" fill loading={variant === "detail" ? "eager" : "lazy"} sizes={sizes} src={src} />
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
