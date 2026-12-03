-- Allowlist for the /messages page and the APIs it uses. Does not change app_users, staff_allowlist, or item_prices.
CREATE TABLE IF NOT EXISTS "messages_allowlist" (
  "email" TEXT NOT NULL,
  "note" TEXT,
  "source" TEXT,
  "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT "messages_allowlist_pkey" PRIMARY KEY ("email")
);

INSERT INTO "messages_allowlist" ("email", "note", "source")
VALUES ('i0542444505@gmail.com', 'owner', 'seed')
ON CONFLICT ("email") DO NOTHING;
