import type { PriceItem, PriceList } from "@/app/(content)/prices/priceLists";

export const AGENTS_LIST_ID = "sochnim-2026-11-23";
export { AGENTS_SHARE_TOKEN } from "@/lib/pricelistShareTokens";

/** Stable id for one price cell: unique product link + column + line. */
export function agentPriceLineId(item: Pick<PriceItem, "link" | "name">, col: number, line: number): string {
  const path = (item.link || item.name).replace(/^https?:\/\/[^/]+/i, "");
  return `${path}::${col}::${line}`;
}

/** Whole shekels or up to two decimals, as already used in this extract. */
export function parseListPrice(value: unknown): string | undefined {
  if (value === null || value === "" || value === undefined) return undefined;
  const raw = String(value).replace(/[,₪\s]/g, "");
  if (!/^\d+(\.\d{1,2})?$/.test(raw)) return undefined;
  const n = Number(raw);
  if (!Number.isFinite(n) || n < 0 || n > 1_000_000) return undefined;
  if (Number.isInteger(n)) return String(n);
  return raw.replace(/(\.\d*?)0+$/, "$1").replace(/\.$/, "");
}

export function allAgentPriceLineIds(list: PriceList): string[] {
  const ids: string[] = [];
  for (const c of list.categories) {
    for (const s of c.sections) {
      for (const item of s.items) {
        item.prices.forEach((lines, col) => {
          lines.forEach((_, line) => ids.push(agentPriceLineId(item, col, line)));
        });
      }
    }
  }
  return ids;
}

function cloneList(list: PriceList): PriceList {
  return {
    ...list,
    categories: list.categories.map(c => ({
      ...c,
      sections: c.sections.map(s => ({
        ...s,
        items: s.items.map(i => ({
          ...i,
          prices: i.prices.map(col => [...col]),
          min: [...i.min],
          details: [...i.details],
          notes: [...i.notes],
        })),
      })),
    })),
  };
}

/** Overlay owner-saved prices onto the generated agents list. */
export function applyAgentPriceOverrides(list: PriceList, overrides: Map<string, string>): PriceList {
  const next = cloneList(list);
  for (const c of next.categories) {
    for (const s of c.sections) {
      for (const item of s.items) {
        item.prices.forEach((lines, col) => {
          lines.forEach((_, line) => {
            const id = agentPriceLineId(item, col, line);
            const price = overrides.get(id);
            if (price != null) lines[line] = price;
          });
        });
      }
    }
  }
  return next;
}

export function setAgentPriceOnList(list: PriceList, lineId: string, price: string): PriceList {
  const next = cloneList(list);
  for (const c of next.categories) {
    for (const s of c.sections) {
      for (const item of s.items) {
        item.prices.forEach((lines, col) => {
          lines.forEach((_, line) => {
            if (agentPriceLineId(item, col, line) === lineId) lines[line] = price;
          });
        });
      }
    }
  }
  return next;
}

export function originalAgentPrice(list: PriceList, lineId: string): string | undefined {
  for (const c of list.categories) {
    for (const s of c.sections) {
      for (const item of s.items) {
        for (let col = 0; col < item.prices.length; col++) {
          const lines = item.prices[col];
          for (let line = 0; line < lines.length; line++) {
            if (agentPriceLineId(item, col, line) === lineId) return lines[line];
          }
        }
      }
    }
  }
  return undefined;
}
