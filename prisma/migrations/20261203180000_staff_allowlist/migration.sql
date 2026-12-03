-- Staff email allowlist: only these addresses (plus OWNER_EMAILS / STAFF_EMAILS) may get or keep staff access.
-- Does not change app_users or item_prices.
CREATE TABLE IF NOT EXISTS "staff_allowlist" (
  "email" TEXT NOT NULL,
  "note" TEXT,
  "source" TEXT,
  "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT "staff_allowlist_pkey" PRIMARY KEY ("email")
);

INSERT INTO "staff_allowlist" ("email", "note", "source")
SELECT lower(trim(email)), 'existing app_users', 'seed'
FROM "app_users"
WHERE email IS NOT NULL AND trim(email) <> ''
ON CONFLICT ("email") DO NOTHING;

INSERT INTO "staff_allowlist" ("email", "note", "source")
VALUES ('i0542444505@gmail.com', 'owner', 'seed')
ON CONFLICT ("email") DO NOTHING;
