import { sql } from "drizzle-orm";
import { check, index, integer, jsonb, pgTable, text, timestamp, uniqueIndex } from "drizzle-orm/pg-core";
import { products } from "./catalog.ts";

export const ownerAuditLog = pgTable("owner_audit_log", {
  id: text("id").primaryKey(),
  actorId: text("actor_id").notNull(),
  tool: text("tool").notNull(),
  targetType: text("target_type").notNull(),
  targetId: text("target_id").notNull(),
  input: jsonb("input").notNull(),
  before: jsonb("before").notNull(),
  after: jsonb("after").notNull(),
  status: text("status").notNull(),
  interactionId: text("interaction_id"),
  createdAt: timestamp("created_at", { precision: 3, withTimezone: true }).defaultNow().notNull(),
}, (t) => [
  index("owner_audit_log_created_idx").on(t.createdAt.desc()),
  // One approved eve call applies at most once (AP4).
  uniqueIndex("owner_audit_log_interaction_id_key").on(t.interactionId).where(sql`${t.interactionId} IS NOT NULL`),
]);

export type DiscountItem = { id: string; originalPriceSatang: number; salePriceSatang: number; };
export const discounts = pgTable("discounts", {
  id: text("id").primaryKey(),
  scope: text("scope", { enum: ["product", "category"] }).notNull(),
  productId: text("product_id").references(() => products.id),
  category: text("category"),
  percentOff: integer("percent_off").notNull(),
  labelTh: text("label_th").notNull(),
  labelEn: text("label_en").notNull(),
  items: jsonb("items").$type<DiscountItem[]>().notNull(),
  createdBy: text("created_by").notNull(),
  createdAt: timestamp("created_at", { precision: 3, withTimezone: true }).defaultNow().notNull(),
  endedAt: timestamp("ended_at", { precision: 3, withTimezone: true }),
}, (t) => [
  check("discounts_percent_off_check", sql`${t.percentOff} BETWEEN 1 AND 70`),
  check("discounts_scope_check", sql`(${t.scope} = 'product' AND ${t.productId} IS NOT NULL AND ${t.category} IS NULL) OR (${t.scope} = 'category' AND ${t.category} IS NOT NULL AND ${t.productId} IS NULL)`),
  index("discounts_ended_idx").on(t.endedAt),
]);

export const demoOwnerLimits = pgTable("auth_demo_owner_limits", {
  recipientKey: text("recipient_key").primaryKey(),
  attempts: integer("attempts").notNull(),
  windowEndsAt: timestamp("window_ends_at", { precision: 3, withTimezone: true }).notNull(),
});
