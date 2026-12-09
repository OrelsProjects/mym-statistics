/**
 * Memory of the last הערות פריט for a catalog product.
 * Pure helpers: no database. The store is global per item id (see agent-quotes/itemNoteStore).
 */
import type { SavedLine } from "./savedQuotes";

/** Client name fragment for רובין תיירות. */
export const ROBIN_MARK = "רובין";

export interface NotePair {
  itemId: string;
  note: string;
}

export interface RobinCandidate {
  id: string;
  status: string;
  clientName: string;
  title: string;
  updatedAt: string;
  lines: SavedLine[];
}

export function mentionsRobin(clientName: string, title = ""): boolean {
  return clientName.includes(ROBIN_MARK) || title.includes(ROBIN_MARK);
}

/**
 * The quote to seed from: the most recently updated saved quote for רובין.
 * If none is marked saved, the most recently updated matching draft.
 */
export function pickRobinQuote<T extends RobinCandidate>(rows: T[]): T | null {
  const hits = rows.filter(r => mentionsRobin(r.clientName, r.title));
  const saved = hits.filter(r => r.status === "saved");
  const pool = saved.length ? saved : hits;
  let best: T | null = null;
  for (const row of pool) {
    if (!best || row.updatedAt > best.updatedAt) best = row;
  }
  return best;
}

/** Non-empty notes keyed by catalog item id. A later line for the same item wins. */
export function itemNotesFromLines(lines: SavedLine[]): NotePair[] {
  const map = new Map<string, string>();
  for (const line of lines) {
    const itemId = (line.itemId || "").trim().slice(0, 80);
    const note = (line.note || "").trim().slice(0, 500);
    if (!itemId || !note) continue;
    map.set(itemId, note);
  }
  return Array.from(map.entries()).map(([itemId, note]) => ({ itemId, note }));
}

/**
 * Note to put on a line that was just added.
 * A note already on the line, or one the user has edited, stays.
 */
export function prefillNote(current: string, stored: string | undefined, touched: boolean): string {
  if (touched) return current;
  if (current.trim()) return current;
  const next = stored?.trim() ?? "";
  return next || current;
}
