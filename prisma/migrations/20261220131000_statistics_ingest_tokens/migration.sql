-- Per-user hashed bearer token for POST /api/statistics/ingest.
-- Production also creates this table on first use so Vercel does not need prisma migrate deploy.
CREATE TABLE IF NOT EXISTS "statistics_ingest_tokens" (
    "user_id" TEXT NOT NULL,
    "token_hash" TEXT NOT NULL,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "statistics_ingest_tokens_pkey" PRIMARY KEY ("user_id")
);

CREATE UNIQUE INDEX IF NOT EXISTS "statistics_ingest_tokens_token_hash_key" ON "statistics_ingest_tokens"("token_hash");

DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_constraint WHERE conname = 'statistics_ingest_tokens_user_id_fkey'
  ) THEN
    ALTER TABLE "statistics_ingest_tokens"
      ADD CONSTRAINT "statistics_ingest_tokens_user_id_fkey"
      FOREIGN KEY ("user_id") REFERENCES "app_users"("id") ON DELETE CASCADE ON UPDATE CASCADE;
  END IF;
END $$;
