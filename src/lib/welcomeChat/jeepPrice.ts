/**
 * Chat-only consumer prices for jeep tours.
 * Catalog card prices in catalog.json are not the consumer prices.
 * Amounts come from the public consumer list and the published SEO/FAQ copy.
 * Every amount is per jeep, up to 7 people.
 */

export const JEEP_PRICE_UNIT = "לג'יפ (עד 7 אנשים)";

export type JeepConsumer = {
  id: string;
  path: string;
  name: string;
  duration: string;
  consumer: number;
  source: string;
};

/** Authoritative consumer per-jeep prices used by the welcome chat only. */
export const JEEP_CONSUMER_PRICES: JeepConsumer[] = [
  { id: "3486", path: "/sochnim/one-hour-jeep-tour-in-eilat", name: "טיול ג׳יפים של שעה באילת", duration: "שעה", consumer: 1001, source: "seo-overrides.json, product-faqs.json, live consumer-prices" },
  { id: "3236", path: "/sochnim/jeep-tour-eilat-90-min", name: "טיול ג'יפים באילת שעה וחצי", duration: "שעה וחצי", consumer: 1990, source: "seo-overrides.json, product-faqs.json, live consumer-prices" },
  { id: "3235", path: "/sochnim/eilat-conquest-route", name: "תוואי מבצע כיבוש אילת", duration: "כשעתיים", consumer: 2156, source: "seo-overrides.json, live consumer-prices" },
  { id: "3485", path: "/sochnim/jeep-tour-with-live-bar", name: "מסלול חי בר בג׳יפים", duration: "3 שעות", consumer: 3500, source: "seo-overrides.json, live consumer-prices" },
  { id: "3237", path: "/sochnim/jeep-tour-eilat-4-hours", name: "טיול ג'יפים באילת 4 שעות", duration: "4 שעות", consumer: 3500, source: "seo-overrides.json, product-faqs.json, live consumer-prices" },
  { id: "3239", path: "/sochnim/jeep-tour-flamingo-pools-arava", name: "טיול ג'יפים לבריכות הפלמינגו", duration: "בריכות הפלמינגו", consumer: 2156, source: "seo-overrides.json, product-faqs.json, live consumer-prices" },
  { id: "3241", path: "/sochnim/jeep-tour-timna-park", name: "טיול ג׳יפים לפארק תמנע", duration: "פארק תמנע", consumer: 3500, source: "seo-overrides.json, product-faqs.json, live consumer-prices" },
  { id: "3238", path: "/sochnim/jeep-tour-eilat-full-day", name: "טיול ג'יפים יום שלם באילת", duration: "יום שלם", consumer: 9800, source: "seo-overrides.json, product-faqs.json, live consumer-prices" },
  { id: "dt6337", path: "/sochnim/red-canyon-jeep-hike", name: "אטרקציה בקניון האדום הכוללת טיול ג’יפים ומסלול הליכה בקניון האדום", duration: "4 שעות", consumer: 210, source: "live consumer-prices, retiredCatalogItems RED_CANYON_JEEP_HIKE_CONSUMER" },
];

const BY_ID = new Map(JEEP_CONSUMER_PRICES.map(item => [item.id, item]));
const BY_PATH = new Map(JEEP_CONSUMER_PRICES.map(item => [item.path, item]));

const JEEP_PRODUCT = /ג['׳']?יפ|jeep|כיבוש אילת|eilat-conquest-route/i;

export function isJeepProduct(text: string): boolean {
  return JEEP_PRODUCT.test(text);
}

export function jeepConsumerOf(idOrPath: string): JeepConsumer | null {
  return BY_ID.get(idOrPath) ?? BY_PATH.get(idOrPath) ?? null;
}

export function formatConsumerAmount(amount: number): string {
  return `₪${amount.toLocaleString("en-US")}`;
}

/** Format a consumer jeep amount. Never leave לאדם on a jeep price. */
export function formatJeepPrice(price: string | number): string {
  const amount = typeof price === "number"
    ? formatConsumerAmount(price)
    : price
      .replace(/לאדם/g, "")
      .replace(/לג['׳']יפ(?:\s*\(עד 7 אנשים\))?/g, "")
      .replace(/\.00$/, "")
      .replace(/\s+/g, " ")
      .trim();
  const withShekel = amount.startsWith("₪") ? amount : `₪${amount}`;
  return `${withShekel} ${JEEP_PRICE_UNIT}`;
}

export function jeepConsumerPrice(idOrPath: string): string | null {
  const item = jeepConsumerOf(idOrPath);
  return item ? formatJeepPrice(item.consumer) : null;
}

/** Rewrite published jeep copy so a retrieved snippet cannot say the price is per person. */
export function rewriteJeepPriceCopy(text: string): string {
  return text.replace(/לאדם/g, JEEP_PRICE_UNIT);
}
