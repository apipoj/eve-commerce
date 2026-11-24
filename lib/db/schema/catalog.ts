import { integer, pgTable, text, timestamp } from "drizzle-orm/pg-core";

export const products = pgTable("products", {
  id: text("id").primaryKey(),
  sku: text("sku").notNull().unique(),
  category: text("category").notNull(),
  nameTh: text("name_th").notNull(),
  nameEn: text("name_en").notNull(),
  descriptionTh: text("description_th").notNull(),
  descriptionEn: text("description_en").notNull(),
  keywords: text("keywords").notNull().default(""),
  priceThbSatang: integer("price_thb_satang").notNull(),
  stock: integer("stock").notNull().default(0),
  createdAt: timestamp("created_at", { precision: 3, withTimezone: true }).defaultNow().notNull(),
});
