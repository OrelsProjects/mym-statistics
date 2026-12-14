/**
 * Public "לינה באילת" site (/lodging).
 * Unit facts come from the existing catalogs. Private suites have no nightly rate here.
 * Diver packages keep the prices already published on the club pages.
 */
import { SITE_ORIGIN } from "@/lib/agentsSeo";
import { CATALOG_SHARE_TOKEN, getProductByPath, type Product } from "@/app/(content)/sochnim/catalog";
import { PRIVATE_BOOKING_URL, lodgingUnitById, lodgingUnits } from "@/app/(content)/deepsiam/lodgingUnits";
import { CENTRAL_PARK_PRICE, CENTRAL_PARK_UNITS, centralParkBookingHref } from "@/app/(content)/deepsiam/centralPark";
import { nis } from "@/app/(content)/deepsiam/lodgingReference";
import type { JsonLd } from "@/lib/seoJsonLd";

export const LODGING_PATH = "/lodging";
export const LODGING_CANONICAL = `${SITE_ORIGIN}${LODGING_PATH}`;
export const LODGING_NAME = "לינה באילת";
export const BOOKING_FRAME_URL = PRIVATE_BOOKING_URL;

export const LODGING_TITLE = "לינה באילת | יחידות אירוח, סוויטות והזמנה אונליין";
export const LODGING_DESCRIPTION =
  "לינה באילת: יחידות אירוח וסוויטות לזוגות, למשפחות ולצוללים. סטודיו רקפת, סוויטת גארדן, יחידת אגס וסוויטת משפחה, עם הזמנת לינה אונליין. 054-2444505.";
export const LODGING_OG_DESCRIPTION =
  "יחידות אירוח וסוויטות באילת, לינה לזוגות ולמשפחות, ולינה לצוללים. ההזמנה נפתחת ממערכת ההזמנה של כל יחידה. חוף אלמוג, אילת.";

const PHONE = "+972-54-244-4505";

const SUITES = [
  { id: "2719", path: "/sochnim/accommodation-in-eilat/couples-studio-room-", anchor: "studio-rakefet", matchId: "3005", guests: "עד 4 אורחים" },
  { id: "2720", path: "/sochnim/accommodation-in-eilat/garden-suite", anchor: "garden-suite", matchId: "3008", guests: "עד 6 אורחים" },
  { id: "2721", path: "/sochnim/accommodation-in-eilat/agas", anchor: "agas", matchId: "3009", guests: "עד 3 אורחים" },
  { id: "2722", path: "/sochnim/accommodation-in-eilat/sea-view-family-suite", anchor: "family-rakefet", matchId: "3007", guests: "עד 10 אורחים" },
] as const;

const DIVER_ANCHORS: Record<string, string> = {
  "10ca02d1": "divers-gold",
  "493799e2": "divers-savings",
};

/** Mini Hotel room-type codes from the booking frame config, matched to the Rakefet catalog units. */
const MINI_HOTEL_ROOM: Record<(typeof SUITES)[number]["id"], string> = {
  "2719": "STUDIO",
  "2720": "GARDEN",
  "2721": "AGAS",
  "2722": "SEA_SUITE",
};

/** Hebrew is the frame's main language (`language` query, iso code he-IL). `roomType` filters that unit. */
function miniHotelHref(roomType: string): string {
  return `${PRIVATE_BOOKING_URL}?language=he-IL&roomType=${roomType}`;
}

export type PriceLine = { label: string; value: string };

export type StayCard = {
  id: string;
  anchor: string;
  name: string;
  guests: string;
  summary: string;
  bullets: string[];
  images: string[];
  detailHref: string;
  clubHref: string | null;
  priceLines: PriceLine[];
  priceNote: string;
  buyHref: string | null;
  buyLabel: string | null;
};

export const LODGING_FAQS: { q: string; a: string }[] = [
  {
    q: "איפה נמצאת הלינה באילת?",
    a: "המועדון נמצא בחוף אלמוג, סמטת טורקיז 2, אילת. סוויטות רקפת והגארדן משויכות למתחם האירוח שליד המועדון. יחידת אגס, לפי תיאור היחידה, נמצאת בשכונת מערב 7, כחמש דקות נסיעה מהים והטיילת. לתיאום: 054-2444505.",
  },
  {
    q: "איך בודקים זמינות ומזמינים לינה?",
    a: "בכל יחידה יש כפתור הזמנה שפותח את מערכת ההזמנה של אותה יחידה. אפשר גם להתקשר ל-054-2444505.",
  },
  {
    q: "יש לינה למשפחות, לזוגות ולצוללים?",
    a: "כן. סוויטת משפחה רקפת מתאימה למשפחות ולקבוצות, עד 10 אורחים לפי תיאור היחידה. יחידה זוגית סטודיו רקפת מתאימה לזוג ולקבוצה קטנה, עד 4 אורחים. יחידת אגס מתאימה עד 3 אורחים, וסוויטת גארדן עד 6. לינת צוללים וחניכי קורס צלילה מוצעת בנפרד, בחבילת זהב ובחבילת חיסכון.",
  },
  {
    q: "האם מוצג מחיר ללילה?",
    a: "ליחידות הפרטיות — סטודיו רקפת, סוויטת גארדן, יחידת אגס וסוויטת משפחה — לא מוצג כאן מחיר ללילה. המחיר והזמינות מופיעים במערכת ההזמנות של היחידה. ללינת הצוללים מופיעים מחירי האתר של חבילת זהב, חבילת חיסכון והמחירון.",
  },
];

const SKIP_BULLET = /^(לינה|גודל|מטבח|סלון|חדר רחצה|מכשירים|חניה|אווירה משפחתית|מיקום|היחידות|מה תמצאו ביחידה|היתרונות של מקום האירוח|נוחיות)$/;

function clip(text: string, max = 170): string {
  const t = text.replace(/\s+/g, " ").trim();
  if (t.length <= max) return t;
  return `${t.slice(0, max - 1).trim()}…`;
}

function uniqueImages(urls: (string | null | undefined)[]): string[] {
  const out: string[] = [];
  for (const url of urls) {
    if (!url || out.includes(url)) continue;
    out.push(url);
    if (out.length >= 5) break;
  }
  return out;
}

function bulletsOf(product: Product): string[] {
  const out: string[] = [];
  for (const block of product.content ?? []) {
    if (block.t === "h") continue;
    const text = block.text.replace(/\s+/g, " ").trim().replace(/[:：]\s*$/, "");
    if (text.length < 8 || text.length > 80 || SKIP_BULLET.test(text)) continue;
    out.push(text);
    if (out.length >= 4) break;
  }
  return out;
}

function publicHref(path: string): string {
  if (path.startsWith("/sochnim/")) return `/c/${CATALOG_SHARE_TOKEN}${path.slice("/sochnim".length)}`;
  return path;
}

function guestsOf(label: string): number | null {
  const match = label.match(/עד\s*(\d+)/);
  if (!match) return null;
  const n = Number(match[1]);
  return Number.isFinite(n) && n > 0 && n < 30 ? n : null;
}

export function suites(): StayCard[] {
  const cards: StayCard[] = [];
  for (const spec of SUITES) {
    const found = getProductByPath(spec.path);
    if (!found || found.id !== spec.id) continue;
    const match = lodgingUnitById(spec.matchId);
    cards.push({
      id: found.id,
      anchor: spec.anchor,
      name: found.name,
      guests: spec.guests,
      summary: clip(found.short || found.about || found.name),
      bullets: bulletsOf(found),
      images: uniqueImages([found.thumb, ...found.images, ...(match?.images ?? [])]),
      detailHref: publicHref(found.path),
      clubHref: match?.path ?? null,
      priceLines: [],
      priceNote: "אין מחיר ללילה שמוצג ליחידה הזו. ההזמנה נפתחת במערכת ההזמנות של היחידה.",
      buyHref: miniHotelHref(MINI_HOTEL_ROOM[spec.id]),
      buyLabel: "הזמינו עכשיו",
    });
  }
  return cards;
}

/** Central Park suites. priceNote is the approval line unless a live nightly price was passed in. */
export function centralParkStays(prices: Record<string, number> = {}): StayCard[] {
  return CENTRAL_PARK_UNITS.map(unit => ({
    id: unit.id,
    anchor: unit.slug,
    name: unit.name,
    guests: unit.guests,
    summary: unit.card,
    bullets: unit.amenities.slice(0, 4),
    images: unit.images.slice(0, 5),
    detailHref: unit.path,
    clubHref: centralParkBookingHref(unit.id),
    priceLines: [],
    priceNote: prices[unit.id] != null ? `החל מ-₪${prices[unit.id].toLocaleString("he-IL")} ללילה` : CENTRAL_PARK_PRICE,
    buyHref: BOOKING_FRAME_URL,
    buyLabel: "לרכישה",
  }));
}

export function diverStays(): StayCard[] {
  return lodgingUnits()
    .filter(unit => unit.kind === "dive")
    .map(unit => {
      const priceLines: PriceLine[] = [];
      if (unit.packagePrice != null && unit.packageLabel) {
        priceLines.push({ label: `${unit.packageLabel} ללילה`, value: nis(unit.packagePrice) });
      }
      if (unit.listPrice != null) priceLines.push({ label: "מחירון ללילה", value: nis(unit.listPrice) });
      return {
        id: unit.id,
        anchor: DIVER_ANCHORS[unit.id] ?? unit.id,
        name: unit.name.replace(/\s+/g, " ").trim(),
        guests: "לינת צוללים",
        summary: clip(unit.note || "לינה לצוללים ולחניכי קורס צלילה באילת"),
        bullets: unit.amenities.slice(0, 4),
        images: uniqueImages(unit.images),
        detailHref: unit.path,
        clubHref: null,
        priceLines,
        priceNote: "מחיר ללילה מהאתר. הסכום הסופי והזמינות יאושרו מול המועדון.",
        buyHref: unit.buyUrl,
        buyLabel: unit.buyLabel,
      };
    });
}

export function lodgingCoverImages(): string[] {
  return suites().map(stay => stay.images[0]).filter((src): src is string => !!src);
}

export function lodgingSearchHits(): { id: string; name: string; short: string; cat: string; href: string }[] {
  const cat = LODGING_NAME;
  const stays = [...suites(), ...centralParkStays(), ...diverStays()].map(stay => ({
    id: stay.id,
    name: stay.name,
    short: stay.summary,
    cat,
    href: `${LODGING_PATH}#${stay.anchor}`,
  }));
  return [
    {
      id: "site",
      name: LODGING_NAME,
      short: "יחידות אירוח באילת, סוויטות למשפחות, לינה לזוגות, לינה לצוללים והזמנת לינה אונליין",
      cat,
      href: LODGING_PATH,
    },
    ...stays,
  ];
}

function placeNode(stay: StayCard, type: "Suite" | "Room"): Record<string, unknown> {
  const node: Record<string, unknown> = {
    "@type": type,
    name: stay.name,
    url: `${LODGING_CANONICAL}#${stay.anchor}`,
    description: stay.summary,
  };
  const guests = guestsOf(stay.guests);
  if (guests) node.occupancy = { "@type": "QuantitativeValue", maxValue: guests, unitText: "אורחים" };
  if (stay.images[0]) {
    node.image = stay.images[0].startsWith("http") ? stay.images[0] : `${SITE_ORIGIN}${stay.images[0]}`;
  }
  return node;
}

/** LodgingBusiness + breadcrumbs + FAQ. A Central Park suite gets an Offer only when a live nightly price was passed in. */
export function lodgingJsonLd(prices: Record<string, number> = {}): JsonLd {
  return {
    "@context": "https://schema.org",
    "@graph": [
      {
        "@type": "LodgingBusiness",
        name: LODGING_NAME,
        url: LODGING_CANONICAL,
        description: LODGING_DESCRIPTION,
        telephone: PHONE,
        image: lodgingCoverImages().map(src => (src.startsWith("http") ? src : `${SITE_ORIGIN}${src}`)),
        address: {
          "@type": "PostalAddress",
          streetAddress: "חוף אלמוג, סמטת טורקיז 2",
          addressLocality: "אילת",
          addressCountry: "IL",
        },
        containsPlace: [
          ...suites().map(stay => placeNode(stay, "Suite")),
          ...centralParkStays().map(stay => {
          const node = placeNode(stay, "Suite");
          const shekels = prices[stay.id];
          if (shekels != null) {
            node.offers = {
              "@type": "Offer",
              price: shekels,
              priceCurrency: "ILS",
              url: `${SITE_ORIGIN}${stay.detailHref}`,
            };
          }
          return node;
        }),
          ...diverStays().map(stay => placeNode(stay, "Room")),
        ],
      },
      {
        "@type": "BreadcrumbList",
        itemListElement: [
          { "@type": "ListItem", position: 1, name: "אטרקציות באילת 360", item: `${SITE_ORIGIN}/` },
          { "@type": "ListItem", position: 2, name: LODGING_NAME, item: LODGING_CANONICAL },
        ],
      },
      {
        "@type": "FAQPage",
        mainEntity: LODGING_FAQS.map(faq => ({
          "@type": "Question",
          name: faq.q,
          acceptedAnswer: { "@type": "Answer", text: faq.a },
        })),
      },
    ],
  };
}
