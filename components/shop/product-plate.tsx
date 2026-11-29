import { categoryCopy } from "@/lib/catalog/category-copy";
import type { CatalogCategory } from "@/lib/catalog/seed-data";
import { cn } from "@/lib/class-names";

const categoryBandColor: Record<CatalogCategory, string> = {
  home: "bg-blueprint",
  kitchen: "bg-hivis",
  stationery: "bg-ink",
  "personal-care": "bg-marker",
  cleaning: "bg-success",
  grocery: "bg-hivis-ink",
  outdoor: "bg-soot",
  baby: "bg-graphite",
};

export function ProductPlate({
  category,
  sku,
  variant = "card",
  className,
}: {
  category: CatalogCategory;
  sku?: string;
  variant?: "card" | "detail" | "compact";
  className?: string;
}) {
  const copy = categoryCopy[category];
  const bandColor = categoryBandColor[category];
  const displaySku = sku ?? `${copy.code}-${copy.index}`;

  if (variant === "compact") {
    return (
      <div
        className={cn(
          "relative flex aspect-square flex-col overflow-hidden bg-paper text-ink",
          className,
        )}
      >
        <div aria-hidden className="plate-grid absolute inset-0" />
        <div aria-hidden className={cn("relative h-1 w-full shrink-0", bandColor)} />
        <div className="relative flex flex-1 flex-col justify-between p-1.5">
          <span className="self-start bg-ink px-1 py-0.5 font-mono text-xs leading-none font-semibold text-paper tabular-nums">
            {sku ?? copy.code}
          </span>
        </div>
      </div>
    );
  }

  if (variant === "detail") {
    return (
      <div
        className={cn(
          "relative flex aspect-square flex-col overflow-hidden bg-paper text-ink",
          className,
        )}
      >
        <div aria-hidden className="plate-grid absolute inset-0" />
        <div aria-hidden className={cn("relative h-2 w-full shrink-0", bandColor)} />

        <div className="relative flex flex-1 flex-col justify-between p-6 sm:p-8">
          <div className="flex items-center justify-between gap-2">
            <span className="border border-ink bg-ink px-2 py-1 font-mono text-xs leading-none font-semibold text-paper tabular-nums">
              {displaySku}
            </span>
            <span className="font-mono text-xs font-medium tracking-wider text-graphite uppercase tabular-nums">
              {copy.code} / {copy.index}
            </span>
          </div>

          <div className="my-auto flex justify-center py-6">
            <svg
              aria-hidden
              className="size-16 text-ink/25 sm:size-20"
              fill="none"
              viewBox="0 0 80 80"
            >
              <rect height="64" stroke="currentColor" strokeWidth="1.5" width="64" x="8" y="8" />
              <line stroke="currentColor" strokeDasharray="4 4" strokeWidth="1" x1="8" x2="72" y1="40" y2="40" />
              <line stroke="currentColor" strokeDasharray="4 4" strokeWidth="1" x1="40" x2="40" y1="8" y2="72" />
              <circle cx="40" cy="40" r="10" stroke="currentColor" strokeWidth="1.5" />
            </svg>
          </div>

          <p className="border-t border-ink/15 pt-3 text-sm text-soot">ไม่มีรูปถ่ายสินค้า</p>
        </div>
      </div>
    );
  }

  return (
    <div aria-hidden className={cn("relative aspect-video sm:aspect-[4/3] overflow-hidden bg-paper", className)}>
      <div className="plate-grid absolute inset-0" />
      <div className={cn("relative h-1.5 w-full", bandColor)} />
    </div>
  );
}
