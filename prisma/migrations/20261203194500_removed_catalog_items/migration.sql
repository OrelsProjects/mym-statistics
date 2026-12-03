-- Soft-remove flag for agents'-catalog products. Does not delete catalog JSON or modify existing item_prices rows
-- until a product is actually removed (then that one row is archived here and deleted from item_prices).
CREATE TABLE IF NOT EXISTS "removed_catalog_items" (
  "item_id" TEXT NOT NULL,
  "name" TEXT,
  "path" TEXT,
  "share_token" TEXT,
  "consumer" INTEGER,
  "client" INTEGER,
  "agent" INTEGER,
  "removed_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "removed_by" TEXT,
  CONSTRAINT "removed_catalog_items_pkey" PRIMARY KEY ("item_id")
);
