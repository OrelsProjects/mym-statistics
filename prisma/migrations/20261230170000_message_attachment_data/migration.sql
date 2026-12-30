-- Store attachment bytes in Postgres when Vercel Blob is not configured.
ALTER TABLE "message_attachments" ADD COLUMN IF NOT EXISTS "data" BYTEA;

CREATE TABLE IF NOT EXISTS "message_attachment_chunks" (
    "upload_id" TEXT NOT NULL,
    "chunk_index" INTEGER NOT NULL,
    "message_id" TEXT NOT NULL,
    "data" BYTEA NOT NULL,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "message_attachment_chunks_pkey" PRIMARY KEY ("upload_id", "chunk_index")
);
