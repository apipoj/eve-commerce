export const catalogCategories = [
  "home",
  "kitchen",
  "stationery",
  "personal-care",
  "cleaning",
  "grocery",
  "outdoor",
  "baby",
] as const;

export type CatalogCategory = (typeof catalogCategories)[number];
