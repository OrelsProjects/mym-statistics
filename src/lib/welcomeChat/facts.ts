/**
 * Prices and names the welcome chat is allowed to say.
 * Taken from the public Deep Siam catalog the site already shows. No agent prices.
 */
import { discountPriceOf, fmtDiscountPrice, PRODUCTS } from "@/app/(content)/deepsiam/catalog";
import type { ActivityKey } from "./publicAvailability";

const BY_ID = new Map(PRODUCTS.map(product => [product.id, product]));

/** Extra products quoted next to the availability representative. */
export const PRICE_IDS: Record<ActivityKey, string[]> = {
  intro: ["1186", "1187"],
  guided: ["804", "1214"],
  refresher: ["801", "802"],
};

function money(price: string): string {
  return price.replace(/\.00$/, "");
}

/** Keep ₪ amounts in left-to-right order inside a Hebrew sentence. */
const ltr = (value: string) => `\u2066${value}\u2069`;

export function priceLine(id: string): string | null {
  const product = BY_ID.get(id);
  if (!product?.price) return null;
  const discount = discountPriceOf(product.price, product.id);
  const eligible = discount != null ? ` (זכאי הנחה ${ltr(fmtDiscountPrice(discount))})` : "";
  return `${product.name}: ${ltr(money(product.price))}${eligible}`;
}

export function priceLines(activity: ActivityKey): string[] {
  return PRICE_IDS[activity].map(priceLine).filter((line): line is string => Boolean(line));
}

/** Short catalog block for the model. Only lines that exist in the catalog. */
export function catalogBrief(): string {
  const ids = ["1186", "1187", "804", "1214", "805", "801", "802", "803"];
  return ids.map(priceLine).filter((line): line is string => Boolean(line)).join("\n");
}
