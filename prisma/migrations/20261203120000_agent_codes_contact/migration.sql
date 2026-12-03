-- Required agent contact on each code (enforced in the API; columns stay nullable for any older row).
ALTER TABLE "agent_codes" ADD COLUMN IF NOT EXISTS "agent_phone" TEXT;
ALTER TABLE "agent_codes" ADD COLUMN IF NOT EXISTS "agent_email" TEXT;
