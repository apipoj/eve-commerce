import { integer, pgTable, primaryKey, text, timestamp } from "drizzle-orm/pg-core";
import { products } from "./catalog.ts";

export const orderStatuses = ["new", "paid", "fulfilled", "cancelled"] as const;
export type OrderStatus = (typeof orderStatuses)[number];

export const cartItems = pgTable(
  "cart_items",
  {
    shopperId: text("shopper_id").notNull(),
    productId: text("product_id")
      .notNull()
      .references(() => products.id),
    quantity: integer("quantity").notNull(),
    updatedAt: timestamp("updated_at", { precision: 3, withTimezone: true }).defaultNow().notNull(),
  },
  (table) => [primaryKey({ columns: [table.shopperId, table.productId] })],
);

export const orders = pgTable("orders", {
  id: text("id").primaryKey(),
  shopperId: text("shopper_id").notNull(),
  status: text("status").$type<OrderStatus>().notNull(),
  deliveryAddress: text("delivery_address").notNull(),
  totalThbSatang: integer("total_thb_satang").notNull(),
  createdAt: timestamp("created_at", { precision: 3, withTimezone: true }).defaultNow().notNull(),
  updatedAt: timestamp("updated_at", { precision: 3, withTimezone: true }).defaultNow().notNull(),
  fulfilledAt: timestamp("fulfilled_at", { precision: 3, withTimezone: true }),
  cancelledAt: timestamp("cancelled_at", { precision: 3, withTimezone: true }),
  paidAt: timestamp("paid_at", { precision: 3, withTimezone: true }),
});

export const orderItems = pgTable("order_items", {
  id: text("id").primaryKey(),
  orderId: text("order_id")
    .notNull()
    .references(() => orders.id),
  productId: text("product_id").notNull(),
  sku: text("sku").notNull(),
  nameTh: text("name_th").notNull(),
  nameEn: text("name_en").notNull(),
  quantity: integer("quantity").notNull(),
  unitPriceThbSatang: integer("unit_price_thb_satang").notNull(),
  lineTotalThbSatang: integer("line_total_thb_satang").notNull(),
});
