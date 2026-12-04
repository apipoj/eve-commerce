import { Tag } from "lucide-react";
import { salePricing } from "@/lib/catalog/pricing";
import { formatThb } from "@/lib/catalog/money";
export function SalePrice({ product }: { product: { priceThbSatang: number; compareAtThbSatang?: number | null; }; }) {
  const sale = salePricing(product);
  if (!sale) return null;
  return <span className="my-1 flex flex-wrap items-center gap-2 text-sm text-graphite"><del className="font-mono tabular-nums" aria-label="ราคาเดิม">{formatThb(sale.originalPriceSatang)}</del><span className="inline-flex items-center gap-1 border border-ink/20 bg-marker px-2 py-1 font-sans text-sm font-medium text-ink"><Tag aria-hidden className="size-4" />ลด {sale.percentOff}%</span></span>;
}
