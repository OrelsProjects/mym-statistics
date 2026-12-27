/**
 * Prices and names the welcome chat is allowed to say.
 * Taken from the public Deep Siam catalog the site already shows. No agent prices.
 */
import { discountPriceOf, fmtDiscountPrice, PRODUCTS } from "@/app/(content)/deepsiam/catalog";
import type { ActivityKey } from "./publicAvailability";
import { englishNameForProduct } from "./englishCopy";
import type { ChatLocale } from "./locale";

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

export function priceLine(id: string, locale: ChatLocale = "he"): string | null {
  const product = BY_ID.get(id);
  if (!product?.price) return null;
  const discount = discountPriceOf(product.price, product.id);
  const name = locale === "en" ? englishNameForProduct(id, product.name) : product.name;
  const eligible = discount != null
    ? locale === "en"
      ? ` (Discount eligible ${fmtDiscountPrice(discount)})`
      : ` (זכאי הנחה ${ltr(fmtDiscountPrice(discount))})`
    : "";
  const amount = locale === "en" ? money(product.price) : ltr(money(product.price));
  return `${name}: ${amount}${eligible}`;
}

export function priceLines(activity: ActivityKey, locale: ChatLocale = "he"): string[] {
  return PRICE_IDS[activity].map(id => priceLine(id, locale)).filter((line): line is string => Boolean(line));
}

/** Short catalog block for the model. Only lines that exist in the catalog. */
export function catalogBrief(locale: ChatLocale = "he"): string {
  const ids = ["1186", "1187", "804", "1214", "805", "801", "802", "803"];
  return ids.map(id => priceLine(id, locale)).filter((line): line is string => Boolean(line)).join("\n");
}
