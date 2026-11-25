import { categoryCopy, type CategoryCopy } from "@/lib/catalog/category-copy";
import type { CatalogCategory } from "@/lib/catalog/seed-data";
import { cn } from "@/lib/class-names";

const plateTone: Record<CatalogCategory, string> = {
  home: "bg-ink text-paper",
  kitchen: "bg-blueprint text-paper",
  stationery: "bg-paper text-ink",
  "personal-care": "bg-marker text-ink",
  cleaning: "bg-chalk text-ink",
  grocery: "bg-soot text-paper",
  outdoor: "bg-paper text-ink",
  baby: "bg-chalk text-ink",
};

export function ProductPlate({
  category,
  label,
  title,
  align = "end",
  className,
}: {
  category: CatalogCategory;
  label?: string;
  title?: string;
  align?: "end" | "center";
  className?: string;
}) {
  const copy: CategoryCopy = categoryCopy[category];
  return (
    <div
      className={cn(
        "relative flex aspect-square overflow-hidden p-5",
        align === "center" ? "items-center justify-center text-center" : "items-end",
        plateTone[category],
        className,
      )}
    >
      <div aria-hidden className="plate-grid absolute inset-0" />
      <span className="label-mono absolute top-3 left-3 opacity-70">
        {copy.code} · {copy.index}
      </span>
      <div className="relative">
        <div className="font-display text-3xl leading-none font-bold tracking-tight md:text-5xl">
          {title ?? copy.nameTh}
        </div>
        {label ? <div className="label-mono mt-2 opacity-70">{label}</div> : null}
      </div>
    </div>
  );
}
