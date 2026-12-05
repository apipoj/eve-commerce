export function salePriceSatang(originalSatang: number, percentOff: number) {
  return Math.max(100, Math.round(originalSatang * (100 - percentOff) / 10000) * 100);
}

export function salePricing(product: { priceThbSatang: number; compareAtThbSatang?: number | null; }) {
  const original = product.compareAtThbSatang;
  if (!original || original <= product.priceThbSatang || product.priceThbSatang < 0) return null;
  return { originalPriceSatang: original, percentOff: Math.round((1 - product.priceThbSatang / original) * 100) };
}
