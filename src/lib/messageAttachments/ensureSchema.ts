import prisma from "@/app/api/_db/db";

let ready: Promise<void> | null = null;

/**
 * Create message attachment tables/columns on first use.
 * Safe to run concurrently: every statement is IF NOT EXISTS, and a failed
 * race is retried on the next call.
 */
export function ensureMessageAttachmentsSchema(): Promise<void> {
  if (!ready) {
    ready = bootstrap().catch(error => {
      ready = null;
      throw error;
    });
  }
  return ready;
}

async function bootstrap(): Promise<void> {
  await execIgnoreExists(`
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
    )
  `);
  await execIgnoreExists(`ALTER TABLE "message_attachments" ADD COLUMN IF NOT EXISTS "data" BYTEA`);
  await execIgnoreExists(
    `CREATE INDEX IF NOT EXISTS "message_attachments_message_id_sort_order_idx" ON "message_attachments"("message_id", "sort_order")`,
  );
  await execIgnoreExists(`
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
  `);
  await execIgnoreExists(`
    CREATE TABLE IF NOT EXISTS "message_attachment_chunks" (
      "upload_id" TEXT NOT NULL,
      "chunk_index" INTEGER NOT NULL,
      "message_id" TEXT NOT NULL,
      "data" BYTEA NOT NULL,
      "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
      CONSTRAINT "message_attachment_chunks_pkey" PRIMARY KEY ("upload_id", "chunk_index")
    )
  `);
}

async function execIgnoreExists(sql: string): Promise<void> {
  try {
    await prisma.$executeRawUnsafe(sql);
  } catch (error: any) {
    const message = String(error?.message || error);
    if (/already exists|duplicate/i.test(message)) return;
    throw error;
  }
}
