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
  label,
  align,
  className,
  sizes = "(min-width: 1024px) 40vw, 100vw",
}: {
  productId: string;
  category: CatalogCategory;
  alt: string;
  title?: string;
  label?: string;
  align?: "end" | "center";
  className?: string;
  sizes?: string;
}) {
  const src = productImageSrc(productId);
  if (!src) {
    return (
      <ProductPlate align={align} category={category} className={className} label={label} title={title} />
    );
  }
  return (
    <div className={cn("relative aspect-square overflow-hidden bg-paper", className)}>
      <Image alt={alt} className="object-cover" fill sizes={sizes} src={src} />
    </div>
  );
}

export function ProductThumb({
  productId,
  alt,
  className,
}: {
  productId: string;
  alt: string;
  className?: string;
}) {
  const src = productImageSrc(productId);
  return (
    <div className={cn("relative size-16 shrink-0 overflow-hidden border border-rule bg-chalk", className)}>
      {src ? <Image alt={alt} className="object-cover" fill sizes="64px" src={src} /> : null}
    </div>
  );
}
