-- Owner's task & reminder diary (יומן משימות).
CREATE TABLE IF NOT EXISTS "diary_items" (
  "id" TEXT NOT NULL,
  "title" TEXT NOT NULL,
  "date" TEXT NOT NULL,
  "time" TEXT,
  "type" TEXT NOT NULL DEFAULT 'reminder',
  "done" BOOLEAN NOT NULL DEFAULT false,
  "notes" TEXT,
  "remind_at" TIMESTAMP(3),
  "source" TEXT,
  "created_by" TEXT,
  "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updated_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT "diary_items_pkey" PRIMARY KEY ("id")
);
CREATE INDEX IF NOT EXISTS "diary_items_date_idx" ON "diary_items"("date");
CREATE INDEX IF NOT EXISTS "diary_items_remind_at_idx" ON "diary_items"("remind_at");
