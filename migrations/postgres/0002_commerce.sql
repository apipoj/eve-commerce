CREATE TABLE IF NOT EXISTS "cart_items" (
  "shopper_id" text NOT NULL,
  "product_id" text NOT NULL REFERENCES "products"("id"),
  "quantity" integer NOT NULL,
  "updated_at" timestamp (3) with time zone DEFAULT now() NOT NULL,
  CONSTRAINT "cart_items_shopper_id_product_id_pk" PRIMARY KEY("shopper_id","product_id")
);

CREATE TABLE IF NOT EXISTS "orders" (
  "id" text PRIMARY KEY,
  "shopper_id" text NOT NULL,
  "status" text NOT NULL,
  "delivery_address" text NOT NULL,
  "total_thb_satang" integer NOT NULL,
  "created_at" timestamp (3) with time zone DEFAULT now() NOT NULL,
  "updated_at" timestamp (3) with time zone DEFAULT now() NOT NULL,
  "paid_at" timestamp (3) with time zone
);

CREATE INDEX IF NOT EXISTS "orders_shopper_id_idx" ON "orders" ("shopper_id");

CREATE TABLE IF NOT EXISTS "order_items" (
  "id" text PRIMARY KEY,
  "order_id" text NOT NULL REFERENCES "orders"("id"),
  "product_id" text NOT NULL,
  "sku" text NOT NULL,
  "name_th" text NOT NULL,
  "name_en" text NOT NULL,
  "quantity" integer NOT NULL,
  "unit_price_thb_satang" integer NOT NULL,
  "line_total_thb_satang" integer NOT NULL
);

CREATE INDEX IF NOT EXISTS "order_items_order_id_idx" ON "order_items" ("order_id");
