/**
 * Top 94 draft catalog prices. SERVER ONLY — import from catalogPrices/server.ts, never from a client component.
 * Consumer values here match the public catalog price. Agent values are returned only through the
 * authenticated agent-price path. A missing agent price stays null. An item_prices row, when present, wins.
 */
export type Top94Price = { consumer: number | null; agent: number | null };

export const TOP94_PRICES: Record<string, Top94Price> = {
  "top94-adventure-20-49": { consumer: 110, agent: 75 },
  "top94-adventure-50-99": { consumer: 110, agent: 70 },
  "top94-adventure-100": { consumer: 110, agent: 65 },
  "top94-gymboree": { consumer: 40, agent: null },
  "top94-karting-classic": { consumer: 79, agent: null },
  "top94-karting-classic-plus": { consumer: 99, agent: 72 },
  "top94-karting-champion": { consumer: 150, agent: 105 },
  "top94-paintball-100": { consumer: 90, agent: 72 },
  "top94-paintball-150": { consumer: 135, agent: null },
  "top94-gel-1000": { consumer: 75, agent: 60 },
  "top94-gel-2000": { consumer: 100, agent: null },
  "top94-shooting-50": { consumer: 180, agent: null },
  "top94-shooting-25": { consumer: null, agent: 72 },
  "top94-free-shooting": { consumer: 165, agent: null },
  "top94-atv-couple": { consumer: 300, agent: 120 },
  "top94-rzr-couple": { consumer: 450, agent: 120 },
  "top94-rzr-3": { consumer: 500, agent: 120 },
  "top94-rzr-4": { consumer: 600, agent: 120 },
  "top94-odt-20-49": { consumer: 270, agent: 200 },
  "top94-odt-50-99": { consumer: 202.5, agent: 150 },
};
