// Client-safe plate facts. Generated from seed-data.ts; plate-facts.test.ts keeps it in sync.
// Holds only SKU, spec stamp and department code, never keywords or descriptions.

export const DEPARTMENT_CODES: Record<string, string> = {
  "home": "HG",
  "kitchen": "KT",
  "stationery": "ST",
  "personal-care": "PC",
  "cleaning": "CL",
  "grocery": "GR",
  "outdoor": "OD",
  "baby": "BB",
};

export const PLATE_FACTS: Record<string, { sku: string; spec: string }> = {
  "cotton-bath-towel": { sku: "HG-001", spec: "SAMPLE" },
  "ceramic-dinner-plate": { sku: "KT-001", spec: "SAMPLE" },
  "stainless-kettle": { sku: "KT-002", spec: "1.5 L" },
  "bamboo-cutting-board": { sku: "KT-003", spec: "SAMPLE" },
  "glass-food-container": { sku: "KT-004", spec: "SAMPLE" },
  "wooden-chopstick-set": { sku: "KT-005", spec: "10 PAIRS" },
  "cotton-bed-sheet": { sku: "HG-002", spec: "SAMPLE" },
  "foam-pillow": { sku: "HG-003", spec: "SAMPLE" },
  "desk-led-lamp": { sku: "HG-004", spec: "SAMPLE" },
  "notebook-a5": { sku: "ST-001", spec: "SAMPLE" },
  "ballpoint-pen-pack": { sku: "ST-002", spec: "10 PCS" },
  "office-stapler": { sku: "ST-003", spec: "SAMPLE" },
  "liquid-hand-soap": { sku: "PC-001", spec: "500 ML" },
  "soft-toothbrush": { sku: "PC-002", spec: "SAMPLE" },
  "unscented-shampoo": { sku: "PC-003", spec: "400 ML" },
  "facial-tissue-box": { sku: "PC-004", spec: "SAMPLE" },
  "laundry-detergent": { sku: "CL-001", spec: "1 L" },
  "dishwashing-liquid": { sku: "CL-002", spec: "SAMPLE" },
  "rubber-gloves": { sku: "CL-003", spec: "SAMPLE" },
  "broom-dustpan": { sku: "CL-004", spec: "SAMPLE" },
  "jasmine-rice-5kg": { sku: "GR-001", spec: "5 KG" },
  "instant-oats": { sku: "GR-002", spec: "1 KG" },
  "green-tea-bags": { sku: "GR-003", spec: "25 BAGS" },
  "roasted-peanuts": { sku: "GR-004", spec: "200 G" },
  "compact-umbrella": { sku: "OD-001", spec: "SAMPLE" },
  "canvas-tote": { sku: "OD-002", spec: "SAMPLE" },
  "sports-bottle": { sku: "OD-003", spec: "750 ML" },
  "exercise-mat": { sku: "OD-004", spec: "SAMPLE" },
  "baby-cotton-bib": { sku: "BB-001", spec: "SAMPLE" },
  "reusable-ice-pack": { sku: "HG-005", spec: "SAMPLE" },
};

export function departmentCode(category: string): string {
  return DEPARTMENT_CODES[category] ?? category.slice(0, 2).toUpperCase();
}

export function plateFacts(productId: string): { sku?: string; spec?: string } {
  return PLATE_FACTS[productId] ?? {};
}
