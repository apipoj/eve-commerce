const productImageIds = [
  "baby-cotton-bib",
  "ballpoint-pen-pack",
  "bamboo-cutting-board",
  "broom-dustpan",
  "canvas-tote",
  "ceramic-dinner-plate",
  "compact-umbrella",
  "cotton-bath-towel",
  "cotton-bed-sheet",
  "desk-led-lamp",
  "dishwashing-liquid",
  "exercise-mat",
  "facial-tissue-box",
  "foam-pillow",
  "glass-food-container",
  "green-tea-bags",
  "instant-oats",
  "jasmine-rice-5kg",
  "laundry-detergent",
  "liquid-hand-soap",
  "notebook-a5",
  "office-stapler",
  "reusable-ice-pack",
  "roasted-peanuts",
  "rubber-gloves",
  "soft-toothbrush",
  "sports-bottle",
  "stainless-kettle",
  "unscented-shampoo",
  "wooden-chopstick-set",
] as const;

const productImageIdSet = new Set<string>(productImageIds);

export function productImageSrc(productId: string): string | undefined {
  if (!productImageIdSet.has(productId)) return undefined;
  return `/images/products/${productId}.webp`;
}
