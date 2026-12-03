-- CreateTable
CREATE TABLE IF NOT EXISTS "package_quotes" (
    "id" TEXT NOT NULL,
    "agent_name" TEXT NOT NULL,
    "agent_phone" TEXT,
    "agent_email" TEXT,
    "format" TEXT NOT NULL,
    "package_url" TEXT NOT NULL,
    "group_type" TEXT,
    "tier" TEXT,
    "people" TEXT,
    "dates" TEXT,
    "days" TEXT,
    "hours" TEXT,
    "item_count" INTEGER NOT NULL,
    "total_fixed" INTEGER NOT NULL,
    "items" JSONB NOT NULL,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "package_quotes_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX IF NOT EXISTS "package_quotes_created_at_idx" ON "package_quotes"("created_at");
