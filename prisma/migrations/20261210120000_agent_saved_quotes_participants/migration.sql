-- כמות משתתפים on agents' saved quotes. Nullable: older rows stay valid.
ALTER TABLE "agent_saved_quotes" ADD COLUMN IF NOT EXISTS "participants" INTEGER;
