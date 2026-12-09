import prisma from "@/app/api/_db/db";
import { itemNotesFromLines, pickRobinQuote, type RobinCandidate } from "@/lib/itemNotes";
import { sanitizeDraft, type SavedLine } from "@/lib/savedQuotes";

let tablesReady: Promise<void> | null = null;
let robinSeeded = false;
let seedInflight: Promise<void> | null = null;

/** Create the note tables if this deploy has not run the migration yet. */
export function ensureItemNoteTables() {
  tablesReady ??= (async () => {
    await prisma.$executeRawUnsafe(`
      CREATE TABLE IF NOT EXISTS "agent_item_notes" (
        "item_id" TEXT NOT NULL,
        "note" TEXT NOT NULL,
        "source_quote_id" TEXT,
        "updated_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
        CONSTRAINT "agent_item_notes_pkey" PRIMARY KEY ("item_id")
      )`);
    await prisma.$executeRawUnsafe(`
      CREATE TABLE IF NOT EXISTS "agent_item_note_seeds" (
        "id" TEXT NOT NULL,
        "quote_id" TEXT,
        "client_name" TEXT NOT NULL DEFAULT '',
        "item_count" INTEGER NOT NULL DEFAULT 0,
        "done_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
        CONSTRAINT "agent_item_note_seeds_pkey" PRIMARY KEY ("id")
      )`);
  })();
  return tablesReady;
}

async function writeNotes(pairs: { itemId: string; note: string }[], sourceQuoteId: string | null, overwrite: boolean) {
  for (const pair of pairs) {
    if (overwrite) {
      await prisma.$executeRaw`
        INSERT INTO "agent_item_notes" ("item_id", "note", "source_quote_id", "updated_at")
        VALUES (${pair.itemId}, ${pair.note}, ${sourceQuoteId}, CURRENT_TIMESTAMP)
        ON CONFLICT ("item_id") DO UPDATE
        SET "note" = EXCLUDED."note",
            "source_quote_id" = EXCLUDED."source_quote_id",
            "updated_at" = CURRENT_TIMESTAMP`;
    } else {
      await prisma.$executeRaw`
        INSERT INTO "agent_item_notes" ("item_id", "note", "source_quote_id", "updated_at")
        VALUES (${pair.itemId}, ${pair.note}, ${sourceQuoteId}, CURRENT_TIMESTAMP)
        ON CONFLICT ("item_id") DO NOTHING`;
    }
  }
}

/** Latest non-empty note wins. Used when a quote is saved, including draft autosave. */
export async function learnItemNotes(lines: SavedLine[], sourceQuoteId: string | null) {
  await ensureItemNoteTables();
  await writeNotes(itemNotesFromLines(lines), sourceQuoteId, true);
}

/** Record notes that are not stored yet. Does not replace a note already learned. */
export async function fillItemNotes(lines: SavedLine[], sourceQuoteId: string | null) {
  await ensureItemNoteTables();
  await writeNotes(itemNotesFromLines(lines), sourceQuoteId, false);
}

function candidateOf(row: {
  id: string;
  status: string;
  clientName: string;
  title: string;
  updatedAt: Date;
  lines: unknown;
}): RobinCandidate {
  const draft = sanitizeDraft({ lines: row.lines });
  return {
    id: row.id,
    status: row.status,
    clientName: row.clientName,
    title: row.title,
    updatedAt: row.updatedAt.toISOString(),
    lines: draft?.lines ?? [],
  };
}

/**
 * Copy item notes from the latest רובין quote once.
 * If that quote is not in the database yet, leave the marker unset and try again later,
 * so a newer learned note is never overwritten by a late seed.
 */
export async function ensureRobinSeed() {
  await ensureItemNoteTables();
  if (robinSeeded) return;
  const run = (seedInflight ??= (async () => {
    const marked = await prisma.agentItemNoteSeed.findUnique({ where: { id: "robin" } });
    if (marked) {
      robinSeeded = true;
      return;
    }
    const where = {
      OR: [{ clientName: { contains: "רובין" } }, { title: { contains: "רובין" } }],
    };
    const saved = await prisma.agentSavedQuote.findMany({
      where: { ...where, status: "saved" },
      orderBy: { updatedAt: "desc" },
      take: 20,
    });
    const pool = saved.length
      ? saved
      : await prisma.agentSavedQuote.findMany({
          where,
          orderBy: { updatedAt: "desc" },
          take: 20,
        });
    const picked = pickRobinQuote(pool.map(candidateOf));
    if (!picked) return;
    const pairs = itemNotesFromLines(picked.lines);
    await writeNotes(pairs, picked.id, false);
    try {
      await prisma.agentItemNoteSeed.create({
        data: { id: "robin", quoteId: picked.id, clientName: picked.clientName, itemCount: pairs.length },
      });
    } catch {
      const again = await prisma.agentItemNoteSeed.findUnique({ where: { id: "robin" } });
      if (!again) return;
    }
    robinSeeded = true;
  })().finally(() => {
    seedInflight = null;
  }));
  return run;
}

export async function listItemNotes(): Promise<Record<string, string>> {
  await ensureItemNoteTables();
  const rows = await prisma.agentItemNote.findMany();
  const notes: Record<string, string> = {};
  for (const row of rows) notes[row.itemId] = row.note;
  return notes;
}
