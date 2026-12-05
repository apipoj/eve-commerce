import { categoryBandColor, categoryIcon } from "@/components/shop/category-icon";
import { categoryCopy } from "@/lib/catalog/category-copy";
import type { CatalogCategory } from "@/lib/catalog/seed-data";
import { departmentCode } from "@/lib/storefront/plate-facts";
import { tr, type Locale } from "@/lib/i18n/locale";
import { cn } from "@/lib/class-names";

function PlateCrops() {
  return (
    <>
      <span aria-hidden className="plate-crop plate-crop-tl" />
      <span aria-hidden className="plate-crop plate-crop-tr" />
      <span aria-hidden className="plate-crop plate-crop-bl" />
      <span aria-hidden className="plate-crop plate-crop-br" />
    </>
  );
}

/**
 * Blueprint Spec Plate for products without a photo. One component for cards,
 * the product page and cart or chat thumbnails: paper with a drafting grid, the
 * category band, a blueprint line icon, an oversized mono SKU and a spec tag.
 */
export function ProductPlate({
  category,
  sku,
  spec,
  label,
  variant = "card",
  className,
  locale = "th",
}: {
  category: CatalogCategory;
  locale?: Locale;
  sku?: string;
  spec?: string;
  /** Accessible name. Without it the plate is decorative (the card heading names the item). */
  label?: string;
  variant?: "card" | "detail" | "compact";
  className?: string;
}) {
  const copy = categoryCopy[category];
  const Icon = categoryIcon[category];
  const bandColor = categoryBandColor[category];
  const code = departmentCode(category);
  const displaySku = sku ?? `${code}-000`;
  const a11y = label ? { role: "img" as const, "aria-label": label } : { "aria-hidden": true as const };

  if (variant === "compact") {
    return (
      <div
        {...a11y}
        className={cn("relative flex aspect-square flex-col overflow-hidden bg-paper text-blueprint", className)}
        data-plate="compact"
      >
        <div aria-hidden className="plate-grid absolute inset-0" />
        <div aria-hidden className={cn("relative h-1 w-full shrink-0", bandColor)} />
        <div aria-hidden className="relative flex flex-1 items-center justify-center">
          <Icon className="size-1/2 max-h-10 max-w-10" strokeWidth={1.25} />
        </div>
        <span
          aria-hidden
          className="relative mx-1 mb-1 self-start bg-ink px-1 py-0.5 font-mono text-xs leading-none font-semibold text-paper tabular-nums"
        >
          {sku ?? code}
        </span>
      </div>
    );
  }

  if (variant === "detail") {
    return (
      <div
        {...a11y}
        className={cn("relative flex aspect-[4/5] flex-col overflow-hidden bg-paper text-blueprint sm:aspect-square", className)}
        data-plate="detail"
      >
        <div aria-hidden className="plate-grid absolute inset-0" />
        <div aria-hidden className={cn("relative h-2 w-full shrink-0", bandColor)} />
        <PlateCrops />

        <div aria-hidden className="relative flex flex-1 flex-col p-6 sm:p-8">
          <div className="flex items-start justify-between gap-2">
            <span className="border border-ink bg-ink px-2 py-1 font-mono text-xs leading-none font-semibold text-paper tabular-nums">
              {displaySku}
            </span>
            {spec ? (
              <span className="border border-blueprint/50 bg-chalk px-2 py-1 font-mono text-xs leading-none font-medium text-graphite tabular-nums">
                {spec}
              </span>
            ) : null}
          </div>

          <div className="flex flex-1 flex-col items-center justify-center gap-3 py-4">
            <Icon className="size-28 sm:size-36" strokeWidth={1} />
            <svg className="h-3 w-40 sm:w-52" fill="none" preserveAspectRatio="none" viewBox="0 0 200 12">
              <line stroke="currentColor" strokeWidth="1" x1="1" x2="1" y1="0" y2="12" />
              <line stroke="currentColor" strokeWidth="1" x1="199" x2="199" y1="0" y2="12" />
              <line stroke="currentColor" strokeDasharray="4 3" strokeWidth="1" x1="1" x2="199" y1="6" y2="6" />
            </svg>
          </div>

          <p className="font-mono text-5xl leading-none font-semibold tracking-tight text-blueprint tabular-nums sm:text-6xl">
            {displaySku}
          </p>
          <div className="mt-4 flex flex-wrap items-center justify-between gap-2 border-t border-blueprint/30 pt-3">
            <span className="text-sm text-soot">
              {tr(locale, `แผ่นแบบสินค้า ${copy.nameTh}`, `Product plate, ${copy.nameEn}`)}
            </span>
            <span className="font-mono text-xs text-graphite">SPEC SHEET / DEMO</span>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div
      {...a11y}
      className={cn("relative aspect-video overflow-hidden bg-paper text-blueprint sm:aspect-[4/3]", className)}
      data-plate="card"
    >
      <div aria-hidden className="plate-grid absolute inset-0" />
      <div aria-hidden className={cn("relative h-1.5 w-full", bandColor)} />
      <PlateCrops />
      <Icon
        aria-hidden
        className="absolute top-1/2 right-3 size-[34%] max-h-24 max-w-24 -translate-y-1/2 sm:right-[10%]"
        strokeWidth={1.25}
      />
      {spec ? (
        <span
          aria-hidden
          className="absolute top-4 left-3 border border-blueprint/50 bg-chalk px-1.5 py-0.5 font-mono text-xs leading-none text-graphite tabular-nums"
        >
          {spec}
        </span>
      ) : null}
      <span
        aria-hidden
        className="absolute bottom-2 left-3 font-mono text-xl leading-none font-semibold tracking-tight text-blueprint tabular-nums sm:bottom-3 sm:text-3xl"
      >
        {displaySku}
      </span>
    </div>
  );
}
