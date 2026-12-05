import { Tag } from "lucide-react";
import { salePricing } from "@/lib/catalog/pricing";
import { formatThb } from "@/lib/catalog/money";
import { tr, type Locale } from "@/lib/i18n/locale";
export function SalePrice({ product, locale = "th" }: { product: { priceThbSatang: number; compareAtThbSatang?: number | null; }; locale?: Locale; }) {
  const sale = salePricing(product);
  if (!sale) return null;
  return <span className="my-1 flex flex-wrap items-center gap-2 text-sm text-graphite"><del className="font-mono tabular-nums" aria-label={tr(locale, "ราคาเดิม", "Original price")}>{formatThb(sale.originalPriceSatang)}</del><span className="inline-flex items-center gap-1 border border-ink/20 bg-marker px-2 py-1 font-sans text-sm font-medium text-ink"><Tag aria-hidden className="size-4" />{tr(locale, `ลด ${sale.percentOff}%`, `${sale.percentOff}% off`)}</span></span>;
}
