-- Travel agents' own saved quotes and drafts. Not Itzik's package-quote inbox.
CREATE TABLE IF NOT EXISTS "agent_saved_quotes" (
    "id" TEXT NOT NULL,
    "agent_code" TEXT NOT NULL,
    "status" TEXT NOT NULL DEFAULT 'draft',
    "title" TEXT NOT NULL DEFAULT '',
    "number" TEXT NOT NULL DEFAULT '',
    "client_name" TEXT NOT NULL DEFAULT '',
    "client_phone" TEXT NOT NULL DEFAULT '',
    "client_email" TEXT NOT NULL DEFAULT '',
    "dates" TEXT NOT NULL DEFAULT '',
    "notes" TEXT NOT NULL DEFAULT '',
    "lines" JSONB NOT NULL,
    "agent_name" TEXT NOT NULL DEFAULT '',
    "agent_phone" TEXT NOT NULL DEFAULT '',
    "agent_email" TEXT NOT NULL DEFAULT '',
    "search_text" TEXT NOT NULL DEFAULT '',
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "agent_saved_quotes_pkey" PRIMARY KEY ("id")
);

CREATE INDEX IF NOT EXISTS "agent_saved_quotes_agent_code_updated_at_idx" ON "agent_saved_quotes"("agent_code", "updated_at");
