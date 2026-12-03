-- Owner-edited prices for the suppliers list, applied over the generated JSON by stable line id.
CREATE TABLE IF NOT EXISTS "supplier_price_overrides" (
  "line_id" TEXT NOT NULL,
  "list_id" TEXT NOT NULL DEFAULT 'suppliers-2026',
  "price" INTEGER NOT NULL,
  "updated_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updated_by" TEXT,
  CONSTRAINT "supplier_price_overrides_pkey" PRIMARY KEY ("line_id")
);

CREATE INDEX IF NOT EXISTS "supplier_price_overrides_list_id_idx" ON "supplier_price_overrides"("list_id");
