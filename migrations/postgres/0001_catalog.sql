CREATE EXTENSION IF NOT EXISTS pg_trgm;

CREATE TABLE IF NOT EXISTS "products" (
  "id" text PRIMARY KEY,
  "sku" text NOT NULL UNIQUE,
  "category" text NOT NULL,
  "name_th" text NOT NULL,
  "name_en" text NOT NULL,
  "description_th" text NOT NULL,
  "description_en" text NOT NULL,
  "keywords" text NOT NULL DEFAULT '',
  "price_thb_satang" integer NOT NULL,
  "stock" integer NOT NULL DEFAULT 0,
  "created_at" timestamp (3) with time zone DEFAULT now() NOT NULL
);

CREATE INDEX IF NOT EXISTS "products_category_idx" ON "products" ("category");

CREATE INDEX IF NOT EXISTS "products_search_trgm_idx" ON "products" USING gin (
  (
    "name_th" || ' ' || "name_en" || ' ' || "description_th" || ' ' || "description_en" || ' ' || "keywords"
  ) gin_trgm_ops
);
