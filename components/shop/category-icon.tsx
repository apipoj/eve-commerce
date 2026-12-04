import {
  Baby,
  BedDouble,
  CookingPot,
  Droplets,
  PenLine,
  SprayCan,
  Umbrella,
  Wheat,
  type LucideIcon,
} from "lucide-react";
import type { CatalogCategory } from "@/lib/catalog/seed-data";

/** One line icon per department, drawn in blueprint on plates and department tiles. */
export const categoryIcon: Record<CatalogCategory, LucideIcon> = {
  home: BedDouble,
  kitchen: CookingPot,
  stationery: PenLine,
  "personal-care": Droplets,
  cleaning: SprayCan,
  grocery: Wheat,
  outdoor: Umbrella,
  baby: Baby,
};

export const categoryBandColor: Record<CatalogCategory, string> = {
  home: "bg-blueprint",
  kitchen: "bg-hivis",
  stationery: "bg-ink",
  "personal-care": "bg-marker",
  cleaning: "bg-success",
  grocery: "bg-hivis-ink",
  outdoor: "bg-soot",
  baby: "bg-graphite",
};
