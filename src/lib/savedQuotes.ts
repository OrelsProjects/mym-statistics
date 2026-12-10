/** Pure helpers for an agent's saved quotes. No database, no notifications. */

export interface SavedLine {
  key: string;
  itemId: string | null;
  name: string;
  note: string;
  qty: number;
  price: number | null;
}

export interface SavedDraft {
  v: 1;
  number: string;
  createdAt: string;
  title: string;
  client: { name: string; phone: string; email: string };
  agent: { name: string; phone: string; email: string };
  dates: string;
  participants: number | null;
  notes: string;
  lines: SavedLine[];
}

export type SavedStatus = "draft" | "saved";

const clip = (v: unknown, max: number) => (typeof v === "string" ? v.trim().slice(0, max) : "");

function lineOf(raw: unknown): SavedLine | null {
  if (!raw || typeof raw !== "object") return null;
  const r = raw as Record<string, unknown>;
  const name = clip(r.name, 200);
  if (!name) return null;
  const qtyN = Number(r.qty);
  const qty = Number.isFinite(qtyN) ? Math.max(1, Math.min(9999, Math.round(qtyN))) : 1;
  const priceN = r.price == null || r.price === "" ? null : Number(r.price);
  const price = priceN != null && Number.isFinite(priceN) ? Math.max(0, Math.min(1_000_000, Math.round(priceN))) : null;
  return {
    key: clip(r.key, 40) || Math.random().toString(36).slice(2, 10),
    itemId: typeof r.itemId === "string" && r.itemId ? r.itemId.slice(0, 80) : null,
    name,
    note: clip(r.note, 500),
    qty,
    price,
  };
}

/** כמות משתתפים: whole number 1–9999, or null when empty / invalid. */
export function participantsOf(v: unknown): number | null {
  if (v == null || v === "") return null;
  const n = Math.round(Number(v));
  return Number.isFinite(n) && n >= 1 ? Math.min(9999, n) : null;
}

export function sanitizeDraft(raw: unknown, fallbackCreatedAt = new Date().toISOString()): SavedDraft | null {
  if (!raw || typeof raw !== "object") return null;
  const d = raw as Record<string, unknown>;
  const client = (d.client && typeof d.client === "object" ? d.client : {}) as Record<string, unknown>;
  const agent = (d.agent && typeof d.agent === "object" ? d.agent : {}) as Record<string, unknown>;
  const lines = Array.isArray(d.lines) ? d.lines.map(lineOf).filter((l): l is SavedLine => !!l).slice(0, 80) : [];
  return {
    v: 1,
    number: clip(d.number, 40) || "draft",
    createdAt: clip(d.createdAt, 40) || fallbackCreatedAt,
    title: clip(d.title, 120) || "הצעת מחיר",
    client: { name: clip(client.name, 80), phone: clip(client.phone, 30), email: clip(client.email, 120) },
    agent: { name: clip(agent.name, 80), phone: clip(agent.phone, 30), email: clip(agent.email, 120) },
    dates: clip(d.dates, 80),
    participants: participantsOf(d.participants),
    notes: clip(d.notes, 2000),
    lines,
  };
}

const when = (iso: string) => {
  const t = new Date(iso);
  if (Number.isNaN(t.getTime())) return "";
  return t.toLocaleString("he-IL", { timeZone: "Asia/Jerusalem", day: "2-digit", month: "2-digit", year: "numeric", hour: "2-digit", minute: "2-digit" });
};

/** Text the quotes list searches: customer, phone, items, per-item notes, quote notes, dates. */
export function searchBlob(d: SavedDraft, updatedAt?: string): string {
  const parts = [
    d.title,
    d.number,
    d.client.name,
    d.client.phone,
    d.client.email,
    d.dates,
    d.participants != null ? `${d.participants} משתתפים` : "",
    d.notes,
    when(d.createdAt),
    updatedAt ? when(updatedAt) : "",
    ...d.lines.flatMap(l => [l.name, l.note]),
  ];
  return parts.filter(Boolean).join("\n").toLowerCase();
}

export function matchesQuery(blob: string, query: string): boolean {
  const q = query.trim().toLowerCase();
  if (!q) return true;
  return q.split(/\s+/).every(part => blob.includes(part));
}

export function quoteTotal(lines: SavedLine[]): number {
  return lines.reduce((s, l) => s + (l.price == null ? 0 : l.price * l.qty), 0);
}
