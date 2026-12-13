/**
 * Five Central Park Residence suites ("סנטרל פארק רזידנס").
 * Original Hebrew copy, local photos, no nightly rate.
 * Merged into the Deep Siam catalog so the unit pages, sitemap, JSON-LD and booking list stay in one place.
 */
import raw from "./data/central-park.json";
import type { Block, Product } from "./catalog";

export const CENTRAL_PARK_PRICE = "מחיר באישור מול המועדון";
export const CENTRAL_PARK_CATEGORY = "/deepsiam/promotions/lina-pratit";

export type CentralParkFaq = { q: string; a: string };
export type CentralParkSectionBlock = { h2: string; p: string[] };
export type CentralParkFacts = {
  guests: string;
  bedrooms: string;
  floor: string;
  size: string;
  balconies: string;
};

export type CentralParkUnit = {
  id: string;
  key: string;
  name: string;
  slug: string;
  path: string;
  tab: string;
  shareToken: string;
  title: string;
  meta: string;
  h1: string;
  h2: string;
  card: string;
  facts: CentralParkFacts;
  amenities: string[];
  sections: CentralParkSectionBlock[];
  faq: CentralParkFaq[];
  images: string[];
  source: string;
  guests: string;
};

const data = raw as { address: string; complex: string; units: CentralParkUnit[] };

export const CENTRAL_PARK_ADDRESS = data.address;
export const CENTRAL_PARK_COMPLEX = data.complex;
export const CENTRAL_PARK_UNITS: CentralParkUnit[] = data.units;
export const CENTRAL_PARK_IDS = new Set(CENTRAL_PARK_UNITS.map(unit => unit.id));

export function isCentralParkId(id: string): boolean {
  return CENTRAL_PARK_IDS.has(id);
}

export function isCentralParkPath(path: string): boolean {
  return CENTRAL_PARK_UNITS.some(unit => unit.path === path);
}

export function centralParkByPath(path: string): CentralParkUnit | null {
  return CENTRAL_PARK_UNITS.find(unit => unit.path === path) ?? null;
}

export function centralParkBookingHref(id: string): string {
  return `/deepsiam/lodging-booking?unit=${encodeURIComponent(id)}`;
}

function blocksOf(unit: CentralParkUnit): Block[] {
  const blocks: Block[] = [{ t: "h", text: unit.h2 }];
  for (const amenity of unit.amenities) blocks.push({ t: "li", text: amenity });
  for (const section of unit.sections) {
    blocks.push({ t: "h", text: section.h2 });
    for (const paragraph of section.p) blocks.push({ t: "p", text: paragraph });
  }
  if (unit.faq.length) {
    blocks.push({ t: "h", text: "שאלות נפוצות" });
    for (const faq of unit.faq) {
      blocks.push({ t: "h3", text: faq.q });
      blocks.push({ t: "p", text: faq.a });
    }
  }
  return blocks;
}

/** Catalog products. price stays null — the visible line is CENTRAL_PARK_PRICE, never a number. */
export function centralParkProducts(): Product[] {
  return CENTRAL_PARK_UNITS.map(unit => ({
    id: unit.id,
    name: unit.name,
    source: unit.source,
    path: unit.path,
    price: null,
    short: unit.card,
    note: unit.guests,
    content: blocksOf(unit),
    categories: [CENTRAL_PARK_CATEGORY],
    images: unit.images,
    thumb: unit.images[0] ?? null,
    shareToken: unit.shareToken,
    seo: { seoTitle: unit.title, metaDescription: unit.meta, h1: unit.h1 },
  }));
}
