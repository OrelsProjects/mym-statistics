-- Agent login: bind a code to the agent's Google account (one account per code) and track last login.
ALTER TABLE "agent_codes" ADD COLUMN IF NOT EXISTS "google_email" TEXT;
ALTER TABLE "agent_codes" ADD COLUMN IF NOT EXISTS "google_name" TEXT;
ALTER TABLE "agent_codes" ADD COLUMN IF NOT EXISTS "google_photo" TEXT;
ALTER TABLE "agent_codes" ADD COLUMN IF NOT EXISTS "linked_at" TIMESTAMP(3);
ALTER TABLE "agent_codes" ADD COLUMN IF NOT EXISTS "last_login_at" TIMESTAMP(3);
CREATE UNIQUE INDEX IF NOT EXISTS "agent_codes_google_email_key" ON "agent_codes"("google_email");
