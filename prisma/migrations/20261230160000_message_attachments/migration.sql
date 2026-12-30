-- Permanent PDF and image attachments on ready-made WhatsApp messages.
CREATE TABLE IF NOT EXISTS "message_attachments" (
    "id" TEXT NOT NULL,
    "message_id" TEXT NOT NULL,
    "kind" TEXT NOT NULL,
    "url" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "size" INTEGER NOT NULL,
    "mime" TEXT NOT NULL,
    "sort_order" INTEGER NOT NULL DEFAULT 0,
    "data" BYTEA,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "message_attachments_pkey" PRIMARY KEY ("id")
);

ALTER TABLE "message_attachments" ADD COLUMN IF NOT EXISTS "data" BYTEA;

CREATE INDEX IF NOT EXISTS "message_attachments_message_id_sort_order_idx" ON "message_attachments"("message_id", "sort_order");

CREATE TABLE IF NOT EXISTS "message_attachment_chunks" (
    "upload_id" TEXT NOT NULL,
    "chunk_index" INTEGER NOT NULL,
    "message_id" TEXT NOT NULL,
    "data" BYTEA NOT NULL,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "message_attachment_chunks_pkey" PRIMARY KEY ("upload_id", "chunk_index")
);

DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_constraint WHERE conname = 'message_attachments_message_id_fkey'
  ) THEN
    ALTER TABLE "message_attachments"
      ADD CONSTRAINT "message_attachments_message_id_fkey"
      FOREIGN KEY ("message_id") REFERENCES "messages"("id")
      ON DELETE CASCADE ON UPDATE CASCADE;
  END IF;
END $$;
