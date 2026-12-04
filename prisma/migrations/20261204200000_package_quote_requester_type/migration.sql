-- Quote requests: "agent" (valid agent code) | "visitor" (regular visitor, no code). NULL = older rows.
ALTER TABLE "package_quotes" ADD COLUMN IF NOT EXISTS "requester_type" TEXT;
