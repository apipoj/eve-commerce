import { categoryCopy, type CategoryCopy } from "@/lib/catalog/category-copy";
import type { CatalogCategory } from "@/lib/catalog/seed-data";
import { cn } from "@/lib/class-names";

type PlateStyle = {
  surface: string;
  band: string;
  muted: string;
  price: string;
  rule: string;
};

const plateStyles: Record<CatalogCategory, PlateStyle> = {
  home: {
    surface: "bg-ink text-paper",
    band: "bg-hivis text-ink",
    muted: "text-paper/80",
    price: "text-marker",
    rule: "border-paper/20",
  },
  kitchen: {
    surface: "bg-blueprint text-paper",
    band: "bg-marker text-ink",
    muted: "text-paper/80",
    price: "text-marker",
    rule: "border-paper/25",
  },
  stationery: {
    surface: "bg-paper text-ink",
    band: "bg-ink text-paper",
    muted: "text-soot",
    price: "text-ink",
    rule: "border-ink/20",
  },
  "personal-care": {
    surface: "bg-marker text-ink",
    band: "bg-ink text-paper",
    muted: "text-ink",
    price: "text-ink",
    rule: "border-ink/25",
  },
  cleaning: {
    surface: "bg-chalk text-ink",
    band: "bg-blueprint text-paper",
    muted: "text-soot",
    price: "text-blueprint",
    rule: "border-ink/20",
  },
  grocery: {
    surface: "bg-soot text-paper",
    band: "bg-marker text-ink",
    muted: "text-paper/80",
    price: "text-marker",
    rule: "border-paper/20",
  },
  outdoor: {
    surface: "bg-chalk text-ink",
    band: "bg-hivis text-ink",
    muted: "text-soot",
    price: "text-ink",
    rule: "border-ink/20",
  },
  baby: {
    surface: "bg-paper text-ink",
    band: "bg-blueprint text-paper",
    muted: "text-soot",
    price: "text-blueprint",
    rule: "border-ink/20",
  },
};

export function ProductPlate({
  category,
  sku,
  title,
  subtitle,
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
  const style = plateStyles[category];

  if (variant === "compact") {
    return (
      <div
        className={cn(
          "relative flex aspect-square flex-col justify-between overflow-hidden p-2",
          style.surface,
          className,
        )}
      >
        <div aria-hidden className="plate-grid absolute inset-0" />
        <span className={cn("relative self-start px-1 py-0.5 font-mono text-xs leading-none font-bold", style.band)}>
          {sku ?? copy.code}
        </span>
        <div className="relative">
          {priceThb ? (
            <p className={cn("font-mono text-xs leading-tight font-bold tabular-nums", style.price)}>
              {priceThb}
            </p>
          ) : (
            <p className="font-mono text-xs leading-tight font-bold">{copy.code}</p>
          )}
        </div>
      </div>
    );
  }

  const isDetail = variant === "detail";

  return (
    <div
      className={cn(
        "relative flex aspect-square flex-col justify-between overflow-hidden",
        style.surface,
        className,
      )}
    >
      <div aria-hidden className="plate-grid absolute inset-0" />

      <div className={cn("relative flex items-center justify-between gap-2 px-3 py-2 sm:px-4", style.band)}>
        <span className="font-mono text-xs leading-none font-bold tracking-wider uppercase tabular-nums">
          {sku ?? `${copy.code}-${copy.index}`}
        </span>
        <span className="inline-flex items-center gap-1.5 font-mono text-xs leading-none font-bold uppercase">
          <span>DEMO</span>
          <svg aria-hidden className="size-3" fill="none" viewBox="0 0 12 12">
            <circle cx="6" cy="6" r="4" stroke="currentColor" strokeWidth="1.75" />
          </svg>
        </span>
      </div>

      <div className={cn("relative flex flex-1 flex-col justify-between", isDetail ? "p-6 sm:p-8" : "p-3 sm:p-4")}>
        <div>
          <p className={cn("store-label", style.muted)}>{copy.nameTh}</p>
          <p
            className={cn(
              "font-display mt-1 font-bold tracking-tight",
              isDetail
                ? "text-3xl leading-snug sm:text-4xl"
                : "line-clamp-3 text-base leading-snug sm:text-xl",
            )}
          >
            {title ?? copy.nameTh}
          </p>
          {isDetail && subtitle ? (
            <p className={cn("mt-2 text-base", style.muted)}>{subtitle}</p>
          ) : null}
        </div>

        <div className={cn("mt-3 flex items-baseline justify-between gap-2 border-t pt-2.5", style.rule)}>
          {priceThb ? (
            <p
              className={cn(
                "font-mono font-bold tabular-nums",
                isDetail ? "text-3xl sm:text-4xl" : "text-lg sm:text-2xl",
                style.price,
              )}
            >
              {priceThb}
            </p>
          ) : (
            <span className={cn("font-mono text-xs font-semibold uppercase", style.muted)}>
              {copy.code}
            </span>
          )}
          <span className={cn("font-mono text-xs font-medium uppercase", style.muted)}>THB</span>
        </div>
      </div>
    </div>
  );
}
