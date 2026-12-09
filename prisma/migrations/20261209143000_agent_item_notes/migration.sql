-- Last per-item quote note (הערות פריט), one row per catalog product.
CREATE TABLE IF NOT EXISTS "agent_item_notes" (
    "item_id" TEXT NOT NULL,
    "note" TEXT NOT NULL,
    "source_quote_id" TEXT,
    "updated_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "agent_item_notes_pkey" PRIMARY KEY ("item_id")
);

-- Marks the one-time copy from the latest רובין תיירות quote. Absent until that quote is found.
CREATE TABLE IF NOT EXISTS "agent_item_note_seeds" (
    "id" TEXT NOT NULL,
    "quote_id" TEXT,
    "client_name" TEXT NOT NULL DEFAULT '',
    "item_count" INTEGER NOT NULL DEFAULT 0,
    "done_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "agent_item_note_seeds_pkey" PRIMARY KEY ("id")
);
