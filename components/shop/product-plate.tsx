import { categoryCopy, type CategoryCopy } from "@/lib/catalog/category-copy";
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
  title,
  priceThb,
  variant = "card",
  className,
}: {
  category: CatalogCategory;
  sku?: string;
  title?: string;
  subtitle?: string;
  priceThb?: string;
  variant?: "card" | "detail" | "compact";
  className?: string;
}) {
  const copy: CategoryCopy = categoryCopy[category];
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
          {priceThb ? (
            <p className="font-mono text-xs leading-tight font-bold text-ink tabular-nums">
              {priceThb}
            </p>
          ) : (
            <p className="font-mono text-xs leading-tight font-bold text-graphite">{copy.code}</p>
          )}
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

          <div className="my-auto flex flex-col items-center py-6 text-center">
            <svg
              aria-hidden
              className="mb-4 size-16 text-ink/25 sm:size-20"
              fill="none"
              viewBox="0 0 80 80"
            >
              <rect height="64" stroke="currentColor" strokeWidth="1.5" width="64" x="8" y="8" />
              <line stroke="currentColor" strokeDasharray="4 4" strokeWidth="1" x1="8" x2="72" y1="40" y2="40" />
              <line stroke="currentColor" strokeDasharray="4 4" strokeWidth="1" x1="40" x2="40" y1="8" y2="72" />
              <circle cx="40" cy="40" r="10" stroke="currentColor" strokeWidth="1.5" />
            </svg>
            <p className="font-display text-2xl leading-snug font-bold text-ink sm:text-3xl">
              {copy.nameTh}
            </p>
            <p className="mt-1 text-base text-graphite">{copy.nameEn}</p>
          </div>

          <div className="flex items-center justify-between gap-2 border-t border-ink/15 pt-3">
            <p className="text-sm text-soot">รายการตัวอย่างในแค็ตตาล็อก (ไม่มีรูปถ่าย)</p>
            <span className="font-mono text-xs font-medium text-graphite tabular-nums">
              {copy.code}
            </span>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div
      className={cn(
        "relative flex aspect-square flex-col overflow-hidden bg-paper text-ink",
        className,
      )}
    >
      <div aria-hidden className="plate-grid absolute inset-0" />
      <div aria-hidden className={cn("relative h-1.5 w-full shrink-0", bandColor)} />

      <div className="relative flex flex-1 flex-col justify-between px-3 pt-1.5 pb-3 sm:pb-3.5">
        <span className="self-start border border-ink bg-ink px-1.5 py-0.5 font-mono text-xs leading-none font-semibold text-paper tabular-nums">
          {displaySku}
        </span>

        <p className="font-display my-auto line-clamp-2 pt-2 text-sm leading-snug font-bold tracking-tight text-ink sm:text-base lg:text-lg">
          {title ?? copy.nameTh}
        </p>

        <div className="mt-2 border-t border-ink/15 pt-2">
          {priceThb ? (
            <p className="font-mono text-base leading-none font-bold text-ink tabular-nums sm:text-xl">
              {priceThb}
            </p>
          ) : (
            <span className="font-mono text-xs font-semibold text-graphite uppercase">
              {copy.code}
            </span>
          )}
        </div>
      </div>
    </div>
  );
}
