/**
 * Public cancellation-policy copy and the Eilat attraction names already published
 * in the 054 attractions catalog. Names come from the catalog; none are invented.
 */
import { getCategory, productsOf, type Category } from "@/app/(content)/sochnim/catalog";

export const CANCELLATION_PHONE = "054-2444505";
export const CANCELLATION_EMAIL = "i0542444505@gmail.com";
export const CANCELLATION_PAGE = "https://www.0542444505.com/cancellation-policy";

export const COMPANY_FOOTER =
  "דיפ תיירות מדבר וים בע״מ | ח.פ. 515267763 | חוף אלמוג, סמטת טורקיז 2, אילת | טל׳ 054-2444505 | אתר deepsiam.co.il";

const ATTRACTION_SECTIONS = [
  "/sochnim/marine-activity",
  "/sochnim/desert-trips",
  "/sochnim/workshops",
  "/sochnim/desert-and-sea-packages",
  "/sochnim/beach-events-and-parties",
  "/sochnim/food-and-beverage",
] as const;

/** Catalog items whose published copy names another operator or supplier. */
const THIRD_PARTY_PATHS = new Set([
  "/sochnim/desert-bike-tours",
  "/sochnim/beach-bar-3-hours-up-to-50-people",
  "/sochnim/beach-bar-3-hours-over-50-people",
  "/sochnim/beach-bar-4-hours-up-to-50-people",
  "/sochnim/beach-bar-4-hours-over-50-people",
  "/sochnim/barbis-restaurant-meal",
  "/sochnim/omers-restaurant-meal",
  "/sochnim/omers-express-seaside",
]);

/** Daily activities named in the company policy, matched to catalog paths. */
const COMPANY_DAILY_PATHS = new Set([
  "/sochnim/intro-dive-eilat",
  "/sochnim/guided-snorkeling-0-10-participants",
  "/sochnim/guided-snorkeling-11-40-participants",
  "/sochnim/guided-snorkeling-for-over-40-participants",
  "/sochnim/yacht-cruise-in-the-gulf-of-eilat",
  "/sochnim/water-sports-package",
  "/sochnim/sup-yoga-eilat",
  "/sochnim/sup-eilat-gulf",
  "/sochnim/windsurfing-eilat",
  "/sochnim/water-skiing-eilat",
  "/sochnim/parasailing-eilat",
  "/sochnim/hasake-eilat",
  "/sochnim/jet-ski-eilat",
  "/sochnim/kayak-eilat",
  "/sochnim/banana-boat-eilat",
  "/sochnim/tube-ride-eilat",
  "/sochnim/self-drive-boats-eilat",
  "/sochnim/jeep-tour-eilat-90-min",
  "/sochnim/jeep-tour-eilat-4-hours",
  "/sochnim/jeep-tour-eilat-full-day",
  "/sochnim/jeep-tour-flamingo-pools-arava",
  "/sochnim/jeep-tour-timna-park",
  "/sochnim/razer-tour-eilat",
  "/sochnim/jeep-tour-with-live-bar",
  "/sochnim/one-hour-jeep-tour-in-eilat",
  "/sochnim/mount-amir-nahal-amir",
  "/sochnim/gevei-atek-hike",
  "/sochnim/meishar-seifim",
  "/sochnim/mount-shahmon-nahal-yael",
  "/sochnim/nahal-gesheron-to-mount-tzfahot",
  "/sochnim/mount-tzfahot-hike",
  "/sochnim/mount-tzfahot-jeep-climb",
  "/sochnim/nahal-gesheron-hike",
  "/sochnim/shahorat-canyon-jeep-hike",
  "/sochnim/red-canyon-jeep-hike",
  "/sochnim/amram-pillars-hike",
  "/sochnim/red-canyon-hike",
  "/sochnim/shahorat-canyon-loop",
  "/sochnim/nahal-gesheron-loop",
  "/sochnim/eilat-conquest-route",
  "/sochnim/nahal-gesheron-mountain-drive",
  "/sochnim/red-canyon-eilat",
  "/sochnim/star-gazing-eilat-mountains",
]);

export type AttractionName = { name: string; path: string };

function walk(category: Category, into: AttractionName[]) {
  for (const product of productsOf(category)) {
    const name = product.name.replace(/\s+/g, " ").trim();
    if (name) into.push({ name, path: product.path });
  }
  for (const sub of category.subs ?? []) {
    const child = getCategory(sub.path);
    if (child) walk(child, into);
  }
}

export function catalogAttractions(): AttractionName[] {
  const out: AttractionName[] = [];
  const seen = new Set<string>();
  for (const path of ATTRACTION_SECTIONS) {
    const category = getCategory(path);
    if (!category) continue;
    const rows: AttractionName[] = [];
    walk(category, rows);
    for (const row of rows) {
      if (seen.has(row.path)) continue;
      seen.add(row.path);
      out.push(row);
    }
  }
  return out;
}

export function companyDailyAttractions(): AttractionName[] {
  return catalogAttractions().filter(item => COMPANY_DAILY_PATHS.has(item.path));
}

export function thirdPartyAttractions(): AttractionName[] {
  return catalogAttractions().filter(item => THIRD_PARTY_PATHS.has(item.path));
}

export function otherCatalogAttractions(): AttractionName[] {
  return catalogAttractions().filter(
    item => !COMPANY_DAILY_PATHS.has(item.path) && !THIRD_PARTY_PATHS.has(item.path),
  );
}
