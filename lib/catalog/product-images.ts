const productImageIds = [
  "cotton-bath-towel",
  "cotton-bed-sheet",
  "stainless-kettle",
  "glass-food-container",
  "ceramic-dinner-plate",
  "bamboo-cutting-board",
  "notebook-a5",
  "canvas-tote",
] as const;

const productImageIdSet = new Set<string>(productImageIds);

export function productImageSrc(productId: string): string | undefined {
  if (!productImageIdSet.has(productId)) return undefined;
  return `/images/products/${productId}.webp`;
}
