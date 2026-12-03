-- Price lists per catalog item (1 consumer / 2 client / 3 agent) and agent codes
CREATE TABLE IF NOT EXISTS "item_prices" (
    "item_id" TEXT NOT NULL,
    "consumer" INTEGER,
    "client" INTEGER,
    "agent" INTEGER,
    "updated_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "item_prices_pkey" PRIMARY KEY ("item_id")
);

CREATE TABLE IF NOT EXISTS "agent_codes" (
    "id" TEXT NOT NULL,
    "code" TEXT NOT NULL,
    "list" INTEGER NOT NULL,
    "agent_name" TEXT,
    "notes" TEXT,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "agent_codes_pkey" PRIMARY KEY ("id")
);
CREATE UNIQUE INDEX IF NOT EXISTS "agent_codes_code_key" ON "agent_codes"("code");

ALTER TABLE "package_quotes" ADD COLUMN IF NOT EXISTS "agent_code" TEXT;
ALTER TABLE "package_quotes" ADD COLUMN IF NOT EXISTS "price_list" INTEGER;
