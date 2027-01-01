-- Supplier pricelist body. Production also creates this table at runtime.
CREATE TABLE IF NOT EXISTS "supplier_price_catalog" (
    "id" TEXT NOT NULL,
    "payload" JSONB NOT NULL,
    "updated_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_by" TEXT,
    CONSTRAINT "supplier_price_catalog_pkey" PRIMARY KEY ("id")
);
