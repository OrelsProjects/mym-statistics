/**
 * Inline price editing on the agents' catalog (staff only). Pure logic, no Next/Prisma imports, so it is unit-tested.
 * Saves ONE field (consumer = list 1, agent = list 3) of an item_prices row and never touches the client list (list 2).
 */
export type InlineField = "consumer" | "agent";
export type PriceRow = { consumer: number | null; client: number | null; agent: number | null };

export type InlineSaveDeps = {
  /** owner/staff check; returns a ready 401/403 status when the caller is not staff */
  authorize: () => Promise<{ ok: true; userId: string } | { ok: false; status: 401 | 403 }>;
  isCatalogItem: (id: string) => boolean;
  isRemoved: (id: string) => Promise<boolean>;
  findRow: (id: string) => Promise<PriceRow | null>;
  saveRow: (id: string, row: PriceRow) => Promise<void>;
  deleteRow: (id: string) => Promise<void>;
  afterSave: () => void | Promise<void>;
};

export type InlineSaveResult = { status: number; body: Record<string, unknown> };

/** whole shekels 0..1,000,000; "" / null = clear (fall back to the catalog price); undefined = invalid */
export function parseInlinePrice(v: unknown): number | null | undefined {
  if (v === null || v === "") return null;
  if (v === undefined) return undefined;
  const n = typeof v === "number" ? v : Number(String(v).replace(/[,₪\s]/g, ""));
  return Number.isInteger(n) && n >= 0 && n <= 1_000_000 ? n : undefined;
}

export async function handleInlinePriceSave(body: unknown, deps: InlineSaveDeps): Promise<InlineSaveResult> {
  const auth = await deps.authorize();
  if (!auth.ok) return { status: auth.status, body: { error: auth.status === 401 ? "Unauthorized" : "Forbidden" } };
  const b = body && typeof body === "object" ? (body as Record<string, unknown>) : null;
  const itemId = typeof b?.itemId === "string" ? b.itemId : "";
  if (!itemId || !deps.isCatalogItem(itemId) || (await deps.isRemoved(itemId))) return { status: 400, body: { error: "item" } };
  const field = b?.field;
  if (field !== "consumer" && field !== "agent") return { status: 400, body: { error: "field" } };
  const value = parseInlinePrice(b?.value);
  if (value === undefined) return { status: 400, body: { error: "price" } };
  const cur = (await deps.findRow(itemId)) ?? { consumer: null, client: null, agent: null };
  const next: PriceRow = { ...cur, [field]: value };
  if (next.consumer == null && next.client == null && next.agent == null) await deps.deleteRow(itemId);
  else await deps.saveRow(itemId, next);
  await deps.afterSave();
  return { status: 200, body: { ok: true, itemId, field, value, consumer: next.consumer, agent: next.agent } };
}
