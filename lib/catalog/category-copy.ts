import { catalogCategories, type CatalogCategory } from "./categories.ts";

export type CategoryCopy = {
  code: string;
  index: string;
  nameTh: string;
  nameEn: string;
};

export const categoryCopy: Record<CatalogCategory, CategoryCopy> = {
  home: { code: "HO", index: "01", nameTh: "ของใช้ในบ้าน", nameEn: "Home" },
  kitchen: { code: "KT", index: "02", nameTh: "ครัว", nameEn: "Kitchen" },
  stationery: { code: "ST", index: "03", nameTh: "เครื่องเขียน", nameEn: "Stationery" },
  "personal-care": { code: "PC", index: "04", nameTh: "ของใช้ส่วนตัว", nameEn: "Personal care" },
  cleaning: { code: "CL", index: "05", nameTh: "ทำความสะอาด", nameEn: "Cleaning" },
  grocery: { code: "GR", index: "06", nameTh: "ของกินของใช้", nameEn: "Grocery" },
  outdoor: { code: "OD", index: "07", nameTh: "กลางแจ้ง", nameEn: "Outdoor" },
  baby: { code: "BB", index: "08", nameTh: "ของใช้เด็ก", nameEn: "Baby" },
};

export const featuredCategories: CatalogCategory[] = ["home", "kitchen", "stationery", "outdoor"];

export function categoryList() {
  return catalogCategories.map((id) => ({ id, ...categoryCopy[id] }));
}

export function asCatalogCategory(value: string): CatalogCategory {
  return catalogCategories.includes(value as CatalogCategory) ? (value as CatalogCategory) : "home";
}
