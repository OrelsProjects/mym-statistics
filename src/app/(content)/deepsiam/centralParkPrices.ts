/**
 * Live nightly prices for the five Central Park suites.
 * Read-only GET of each unit's public deepsiam.co.il page. A price is used only when
 * that page states "החל מ-₪… ללילה". Anything else (including a pending-approval
 * placeholder, or the page's JSON-LD range) is ignored so we never show a number
 * the source itself does not publish as the nightly rate.
 */
import { CENTRAL_PARK_PRICE, CENTRAL_PARK_UNITS } from "./centralPark";

/** How long a successful public-page read may be reused. */
export const CENTRAL_PARK_PRICE_REVALIDATE_SECONDS = 900;

const NIGHTLY = /החל מ-₪\s*(\d{2,5})\s*ללילה/;

export function nightlyShekelsFromPublicHtml(html: string): number | null {
  const match = html.match(NIGHTLY);
  if (!match) return null;
  const shekels = Number(match[1]);
  return Number.isInteger(shekels) && shekels > 0 ? shekels : null;
}

export function centralParkPriceText(shekels: number | null | undefined): string {
  if (shekels == null) return CENTRAL_PARK_PRICE;
  return `החל מ-₪${shekels.toLocaleString("he-IL")} ללילה`;
}

/** Unit id → whole shekels. Missing key means the source had no usable nightly price. */
export async function centralParkNightlyPrices(): Promise<Record<string, number>> {
  const pairs = await Promise.all(CENTRAL_PARK_UNITS.map(async unit => {
    try {
      const response = await fetch(unit.source, {
        method: "GET",
        headers: { Accept: "text/html" },
        next: { revalidate: CENTRAL_PARK_PRICE_REVALIDATE_SECONDS },
      });
      if (!response.ok) return [unit.id, null] as const;
      const shekels = nightlyShekelsFromPublicHtml(await response.text());
      return [unit.id, shekels] as const;
    } catch {
      return [unit.id, null] as const;
    }
  }));
  const prices: Record<string, number> = {};
  for (const [id, shekels] of pairs) {
    if (shekels != null) prices[id] = shekels;
  }
  return prices;
}
