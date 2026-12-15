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
  /** Empty when the unit has no details page of its own on this site. */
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

/**
 * Private-lodging units listed in the Deep Siam "לינה פרטית" category that are not part of the
 * Rakefet, Agas or Central Park groups. Text is rewritten from the unit pages; photos are
 * resized copies in /lodging/img/private. Every one of these unit pages books through the same
 * Mini Hotel frame (the "הזמן עכשיו" button on deepsiam.co.il).
 */
export const PRIVATE_LODGING_BOOKING_URL =
  "https://frame1.hotelpms.io/BookingFrameClient/hotel/EB2418980DB88F00AB10AC38569A004D/3af284e6-cf5d-4356-b7d2-4250c0dc3b5a/book/rooms?currency=ILS&language=he-IL&rp=SUxT";

const PRIVATE_IMG = "/lodging/img/private";

function privateImages(slug: string, count = 5): string[] {
  return Array.from({ length: count }, (_, i) => `${PRIVATE_IMG}/${slug}-${i + 1}.jpg`);
}

const EXTRA_PRIVATE: { slug: string; name: string; guests: string; summary: string; bullets: string[] }[] = [
  {
    slug: "paradise-1",
    name: "סוויטת פרדייז 1",
    guests: "עד 3 אורחים",
    summary: "סוויטה זוגית על חוף אלמוג, צמודה לשמורת האלמוגים, עם מרפסת גדולה שפונה להרי אדום ונוחה במיוחד לזריחה ולשקיעה.",
    bullets: ["מיטה זוגית מרווחת ומיטה בודדת", "חדר רחצה, טלוויזיה חכמה ומזגן", "Wi-Fi וכניסה פרטית", "גישה נוחה לחוף ולשמורת האלמוגים"],
  },
  {
    slug: "paradise-2",
    name: "סוויטת פרדייז 2",
    guests: "עד 3 אורחים",
    summary: "סוויטה זוגית על קו המים בחוף אלמוג, ליד שמורת האלמוגים. מהמרפסת הגדולה נשקפים הרי אדום, והים נמצא במרחק הליכה קצרה.",
    bullets: ["מיטה זוגית מרווחת ומיטה בודדת", "חדר רחצה, טלוויזיה חכמה ומזגן", "Wi-Fi וכניסה פרטית", "קרובה לחוף, לשמורה ולאטרקציות"],
  },
  {
    slug: "paradise-3",
    name: "סוויטת פרדייז 3",
    guests: "עד 5 אורחים",
    summary: "סוויטה מרווחת ורגועה בחוף אלמוג, ליד שמורת האלמוגים, עם מרפסת שפונה להרי אדום ולים סוף – נעים לקפה של הבוקר ולשקיעה.",
    bullets: ["מיטה זוגית נוחה", "מקרר ופינת קפה", "חדר רחצה, טלוויזיה, מזגן ו-Wi-Fi", "אווירה ביתית וגישה מהירה לחוף"],
  },
  {
    slug: "paradise-4",
    name: "סוויטת פרדייז 4",
    guests: "עד 5 אורחים",
    summary: "סוויטה פרטית בחוף אלמוג, ממש ליד הים ושמורת האלמוגים. המרפסת המרווחת פונה להרי אדום ולים סוף ומתאימה לבוקר רגוע או לשקיעה.",
    bullets: ["מיטה זוגית נוחה", "מקרר ופינת קפה", "חדר רחצה, טלוויזיה, מזגן ו-Wi-Fi", "קרובה לחוף, לשמורה ולאטרקציות"],
  },
  {
    slug: "paradise-5",
    name: "סוויטת פרדייז 5",
    guests: "עד 3 אורחים",
    summary: "סוויטה זוגית על חוף אלמוג הקסום, צמודה לשמורת האלמוגים. המרפסת הגדולה משקיפה אל הרי אדום ומתאימה לצפייה בזריחה ובשקיעה.",
    bullets: ["מיטה זוגית מרווחת ומיטה בודדת", "חדר רחצה, טלוויזיה חכמה ומזגן", "Wi-Fi וכניסה פרטית", "גישה נוחה לחוף ולשמורת האלמוגים"],
  },
  {
    slug: "hatmarim-13",
    name: "התמרים 13 (אדום) – נוף להרים",
    guests: "עד 8 אורחים",
    summary: "דירה של כ-100 מ״ר עם נוף להרים: שני חדרי שינה, סלון מרווח ומרפסת פרטית, עם מטבח מאובזר וחניה פרטית למי שמגיע ברכב.",
    bullets: ["2 חדרי שינה וסלון, 2 מיטות זוגיות ו-2 ספות נפתחות", "מרפסת פרטית עם נוף להרים", "מטבח מאובזר עם מדיח ומכונת אספרסו", "חניה פרטית, מיזוג ומכונת כביסה"],
  },
  {
    slug: "golf-residence-3",
    name: "גולף רזידנס 3",
    guests: "עד 6 אורחים",
    summary: "דירת נופש של כ-100 מ״ר עם שני חדרי שינה, סלון ומרפסת פרטית. במתחם יש בריכה וחדר כושר, ובדירה מטבח מאובזר לשהייה עצמאית.",
    bullets: ["2 חדרי שינה ושתי מיטות זוגיות, וספה נפתחת בסלון", "מרפסת פרטית, בריכה וחדר כושר במתחם", "מטבח מאובזר עם מדיח ומכונת אספרסו", "חניה פרטית מקורה, מיזוג ומכונת כביסה"],
  },
  {
    slug: "golf-residence-5",
    name: "גולף רזידנס 5",
    guests: "עד 8 אורחים",
    summary: "דירת נופש מרווחת של כ-120 מ״ר בגן בנימין 12, עם שלושה חדרי שינה וסלון. מרפסת פרטית בדירה, ובמתחם בריכה וחדר כושר.",
    bullets: ["3 חדרי שינה עם 3 מיטות זוגיות, וספה נפתחת", "2 חדרי שירותים ומקלחת", "מרפסת פרטית, בריכה וחדר כושר במתחם", "מטבח מאובזר, מכונת כביסה ומייבש, חניה מקורה"],
  },
  {
    slug: "golf-residence-8",
    name: "גולף רזידנס 8",
    guests: "עד 7 אורחים",
    summary: "דירת נופש של כ-120 מ״ר עם שלושה חדרי שינה, סלון נעים ושני חדרי רחצה. יש מרפסת פרטית, ובמתחם בריכה וחדר כושר.",
    bullets: ["3 חדרי שינה: 2 מיטות זוגיות ו-3 מיטות יחיד", "2 חדרי שירותים ומקלחות פרטיות", "מרפסת פרטית, בריכה וחדר כושר במתחם", "מטבח מאובזר, מכונת כביסה ומייבש, חניה מקורה"],
  },
  {
    slug: "avnei-hahoshen-3",
    name: "אבני החושן 3",
    guests: "עד 9 אורחים",
    summary: "דירת נופש מעוצבת של כ-90 מ״ר עם שני חדרי שינה, סלון מרווח ושני חדרי רחצה, ומרפסת פרטית לשבת בה בנחת.",
    bullets: ["2 חדרי שינה, שתי מיטות זוגיות ומיטת יחיד", "2 ספות נפתחות למיטות זוגיות", "2 חדרי שירותים ומקלחת, מרפסת פרטית", "מטבח מאובזר עם מכונת אספרסו, מיזוג וחניה ציבורית בחינם"],
  },
  {
    slug: "avnei-hahoshen-38-3",
    name: "אבני החושן 38.3",
    guests: "עד 8 אורחים",
    summary: "דירת נופש עם שני חדרי שינה מרווחים וסלון מרכזי רחב, ושני חדרי רחצה פרטיים ששומרים על הנוחות גם כשהדירה מלאה.",
    bullets: ["2 חדרי שינה עם מיטה זוגית בכל אחד", "2 ספות נפתחות למיטה זוגית בסלון", "2 חדרי שירותים ומקלחת פרטיים", "מיזוג בכל החדרים, מצעים ומגבות כותנה"],
  },
  {
    slug: "avnei-hahoshen-38-4",
    name: "אבני החושן 38.4",
    guests: "עד 8 אורחים",
    summary: "דירת נופש נעימה למשפחה או לחברים, עם שני חדרי שינה מרווחים, סלון מרכזי גדול ושני חדרי רחצה פרטיים, ומיזוג בכל החדרים.",
    bullets: ["2 חדרי שינה עם מיטה זוגית בכל אחד", "2 ספות נפתחות למיטה זוגית בסלון", "2 חדרי שירותים ומקלחת פרטיים", "מיזוג בכל החדרים, מצעים ומגבות כותנה"],
  },
];

export function extraPrivateStays(): StayCard[] {
  return EXTRA_PRIVATE.map(unit => ({
    id: unit.slug,
    anchor: unit.slug,
    name: unit.name,
    guests: unit.guests,
    summary: unit.summary,
    bullets: unit.bullets,
    images: privateImages(unit.slug),
    detailHref: "",
    clubHref: null,
    priceLines: [],
    priceNote: "אין מחיר ללילה שמוצג ליחידה הזו. המחיר והזמינות מופיעים במערכת ההזמנות.",
    buyHref: PRIVATE_LODGING_BOOKING_URL,
    buyLabel: "הזמן עכשיו",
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
  const stays = [...suites(), ...centralParkStays(), ...diverStays(), ...extraPrivateStays()].map(stay => ({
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

function placeNode(stay: StayCard, type: "Suite" | "Room" | "Apartment"): Record<string, unknown> {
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
          ...extraPrivateStays().map(stay => placeNode(stay, "Apartment")),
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
