ALTER TABLE auth_user ADD COLUMN IF NOT EXISTS role text NOT NULL DEFAULT 'shopper';
--> statement-breakpoint
ALTER TABLE products ADD COLUMN IF NOT EXISTS updated_at timestamptz(3) NOT NULL DEFAULT now();
ALTER TABLE products ADD COLUMN IF NOT EXISTS compare_at_thb_satang integer;
ALTER TABLE orders ADD COLUMN IF NOT EXISTS fulfilled_at timestamptz(3);
ALTER TABLE orders ADD COLUMN IF NOT EXISTS cancelled_at timestamptz(3);
--> statement-breakpoint
CREATE TABLE IF NOT EXISTS owner_audit_log (
  id text PRIMARY KEY,
  actor_id text NOT NULL,
  tool text NOT NULL,
  target_type text NOT NULL,
  target_id text NOT NULL,
  input jsonb NOT NULL,
  before jsonb NOT NULL,
  after jsonb NOT NULL,
  status text NOT NULL,
  interaction_id text,
  created_at timestamptz(3) NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS owner_audit_log_created_idx ON owner_audit_log (created_at DESC);
--> statement-breakpoint
CREATE TABLE IF NOT EXISTS discounts (
  id text PRIMARY KEY,
  scope text NOT NULL,
  product_id text,
  category text,
  percent_off integer NOT NULL,
  label_th text NOT NULL,
  label_en text NOT NULL,
  items jsonb NOT NULL,
  created_by text NOT NULL,
  created_at timestamptz(3) NOT NULL DEFAULT now(),
  ended_at timestamptz(3)
);
DO $$
BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conrelid = 'discounts'::regclass AND conname = 'discounts_scope_check') THEN
    ALTER TABLE discounts ADD CONSTRAINT discounts_scope_check CHECK (
      (scope = 'product' AND product_id IS NOT NULL AND category IS NULL) OR
      (scope = 'category' AND category IS NOT NULL AND product_id IS NULL)
    );
  END IF;
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conrelid = 'discounts'::regclass AND conname = 'discounts_percent_off_check') THEN
    ALTER TABLE discounts ADD CONSTRAINT discounts_percent_off_check CHECK (percent_off BETWEEN 1 AND 70);
  END IF;
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conrelid = 'discounts'::regclass AND conname = 'discounts_product_id_products_id_fk') THEN
    ALTER TABLE discounts ADD CONSTRAINT discounts_product_id_products_id_fk FOREIGN KEY (product_id) REFERENCES products(id);
  END IF;
END $$;
CREATE INDEX IF NOT EXISTS discounts_ended_idx ON discounts (ended_at);
--> statement-breakpoint
CREATE TABLE IF NOT EXISTS auth_demo_owner_limits (
  recipient_key text PRIMARY KEY,
  attempts integer NOT NULL,
  window_ends_at timestamptz(3) NOT NULL
);
