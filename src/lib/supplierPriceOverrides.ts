import type { SimplePriceList, SimpleRow } from "@/app/(content)/prices/priceLists";

export const SUPPLIERS_LIST_ID = "suppliers-2026";
export { SUPPLIERS_SHARE_TOKEN } from "@/lib/pricelistShareTokens";

const norm = (s: string) => s.replace(/\s+/g, " ").trim();

/** Price-independent fallback when a generated row has no explicit id. */
export function fallbackLineId(groupTitle: string, row: Pick<SimpleRow, "label" | "text">, index: number): string {
  const base = norm(row.label || row.text || `row-${index}`);
  return `${norm(groupTitle)}__${base}`;
}

export function supplierLineId(groupTitle: string, row: SimpleRow, index: number): string {
  return row.id || fallbackLineId(groupTitle, row, index);
}

export function parseShekelPrice(value: unknown): number | undefined {
  if (value === null || value === "" || value === undefined) return undefined;
  const n = typeof value === "number" ? value : Number(String(value).replace(/[,₪\s]/g, ""));
  return Number.isInteger(n) && n >= 0 && n <= 1_000_000 ? n : undefined;
}

/** Overlay owner-saved prices onto the generated suppliers list. */
export function applySupplierOverrides(list: SimplePriceList, overrides: Map<string, number>): SimplePriceList {
  return {
    ...list,
    groups: list.groups.map(g => ({
      ...g,
      rows: g.rows.map((r, ri) => {
        const id = supplierLineId(g.title, r, ri);
        const row = { ...r, id };
        const price = overrides.get(id);
        if (price == null) return row;
        const label = norm(row.label || row.text);
        return { ...row, label, price: String(price), text: `${label} ${price} שקל` };
      }),
    })),
  };
}

export function allSupplierLineIds(list: SimplePriceList): string[] {
  return list.groups.flatMap(g => g.rows.map((r, ri) => supplierLineId(g.title, r, ri)));
}
