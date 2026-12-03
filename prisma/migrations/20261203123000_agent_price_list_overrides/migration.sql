-- Owner-edited prices for the agents (סוכנים) price list, applied over the generated extract by stable line id.
-- This is not item_prices (Itzik's consumer/client/agent catalog lists).
CREATE TABLE IF NOT EXISTS "agent_price_list_overrides" (
  "line_id" TEXT NOT NULL,
  "list_id" TEXT NOT NULL DEFAULT 'sochnim-2026-11-23',
  "price" TEXT NOT NULL,
  "previous" TEXT,
  "updated_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updated_by" TEXT,
  CONSTRAINT "agent_price_list_overrides_pkey" PRIMARY KEY ("line_id")
);

CREATE INDEX IF NOT EXISTS "agent_price_list_overrides_list_id_idx" ON "agent_price_list_overrides"("list_id");
