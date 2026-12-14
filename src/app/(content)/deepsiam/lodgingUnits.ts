/**
 * Lodging units for the internal booking module.
 * Same catalog the /deepsiam/promotions pages use, after Itzik's edits.
 * Private units are listed without a public nightly rate, matching the promotions pages.
 * The personal/test unit "לינה מיטל איזנברג" is left out.
 */
import { discountPriceOf, getCategory, priceValue, productsOf, type Product } from "./catalog";
import type { LodgingKind, LodgingUnit } from "./lodgingReference";

export type { LodgingKind, LodgingUnit };

export const DIVE_CATEGORY = "/deepsiam/promotions/jacobeilat";
export const PRIVATE_CATEGORY = "/deepsiam/promotions/lina-pratit";

/** Same external frame the private-lodging purchase button on /deepsiam/promotions opens. */
export const PRIVATE_BOOKING_URL =
  "https://frame1.hotelpms.io/BookingFrameClient/hotel/20C6E5743A6C0F557D420F76738BAF43/6373bb8a-5622-4976-87ff-a3717a322943/book/rooms";

const SKIP_LI = /^(לינה|גודל|מטבח|סלון|חדר רחצה|מכשירים|חניה|אווירה משפחתית|מיקום)$/;

function amenitiesOf(p: Product): string[] {
  const out: string[] = [];
  for (const b of p.content ?? []) {
    if (b.t !== "li") continue;
    const text = b.text.replace(/\s+/g, " ").trim().replace(/[:：]\s*$/, "");
    if (text.length < 3 || SKIP_LI.test(text)) continue;
    out.push(text);
  }
  return out;
}

function descriptionOf(p: Product): string[] {
  const out: string[] = [];
  for (const b of p.content ?? []) {
    if (b.t === "li") continue;
    const text = b.text.replace(/\s+/g, " ").trim();
    if (text.length < 12 || text === "למידע המלא") continue;
    out.push(text);
  }
  return out;
}

function packageLabel(name: string): string | null {
  if (name.includes("זהב")) return "חבילת זהב";
  if (name.includes("חיסכון")) return "חבילת חיסכון";
  return null;
}

function wholeShekels(n: number | null): number | null {
  if (n == null || !Number.isFinite(n) || n <= 0) return null;
  return Math.round(n);
}

/** Personal or test lodging that must not appear on the public booking page. */
export function isHiddenLodging(p: Product): boolean {
  return /מיטל|איזנברג/.test(p.name);
}

function toUnit(p: Product, kind: LodgingKind): LodgingUnit {
  const images = (p.images?.length ? p.images : p.thumb ? [p.thumb] : []).filter(Boolean);
  if (kind === "private") {
    return {
      id: p.id,
      kind,
      name: p.name,
      path: p.path,
      note: p.note?.trim() || "יחידת לינה פרטית באילת",
      description: descriptionOf(p),
      images,
      amenities: amenitiesOf(p),
      listPrice: null,
      packagePrice: null,
      packageLabel: null,
      buyUrl: PRIVATE_BOOKING_URL,
      buyLabel: "לרכישה במערכת ההזמנות",
    };
  }
  const label = packageLabel(p.name);
  return {
    id: p.id,
    kind,
    name: p.name,
    path: p.path,
    note: p.note?.trim() || "לינת צוללים באילת",
    description: descriptionOf(p),
    images,
    amenities: amenitiesOf(p),
    listPrice: wholeShekels(priceValue(p.price)),
    packagePrice: label ? wholeShekels(discountPriceOf(p.price, p.id)) : null,
    packageLabel: label,
    buyUrl: p.source ? `${p.source}${p.source.includes("?") ? "&" : "?"}execute=addToCart` : null,
    buyLabel: "לרכישה",
  };
}

function listed(path: string, kind: LodgingKind): LodgingUnit[] {
  const category = getCategory(path);
  if (!category || category.missing) return [];
  return productsOf(category).filter(p => !isHiddenLodging(p)).map(p => toUnit(p, kind));
}

export function lodgingUnits(): LodgingUnit[] {
  return [...listed(DIVE_CATEGORY, "dive"), ...listed(PRIVATE_CATEGORY, "private")];
}

export function lodgingUnitById(id: string): LodgingUnit | null {
  return lodgingUnits().find(u => u.id === id) ?? null;
}
