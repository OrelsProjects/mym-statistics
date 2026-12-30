/**
 * Public "לינה באילת" site (/lodging).
 * Unit facts come from the existing catalogs. Private suites have no nightly rate here.
 * Diver packages keep the prices already published on the club pages.
 */
import { SITE_ORIGIN } from "@/lib/agentsSeo";
import { getProductByPath } from "@/app/(content)/sochnim/catalog";
import { PRIVATE_BOOKING_URL, lodgingUnitById, lodgingUnits } from "@/app/(content)/deepsiam/lodgingUnits";
import { CENTRAL_PARK_PRICE, CENTRAL_PARK_UNITS, centralParkBookingHref } from "@/app/(content)/deepsiam/centralPark";
import { nis } from "@/app/(content)/deepsiam/lodgingReference";
import type { JsonLd } from "@/lib/seoJsonLd";
import {
  AGAS_ADDRESS,
  CENTRAL_PARK_POSTAL,
  DIVER_GOLD,
  DIVER_SAVINGS,
  FAMILY_SUITE_GUESTS,
  GOLF_ADDRESS,
  RAKEFET_ADDRESS,
  APARTMENT_OPERATOR,
  postalAddress,
} from "@/lib/lodgingFacts";
import { LODGING_APARTMENTS } from "@/lib/lodgingApartments";
import { livoBookingPage, livoCodeForApartment } from "@/lib/livoProperties";

export const LODGING_PATH = "/lodging";
export const LODGING_CANONICAL = `${SITE_ORIGIN}${LODGING_PATH}`;
export const LODGING_NAME = "לינה באילת";
export const BOOKING_FRAME_URL = PRIVATE_BOOKING_URL;

export const LODGING_TITLE = "לינה באילת: דירות נופש, סוויטות ויחידות אירוח";
export const LODGING_DESCRIPTION =
  "לינה באילת: דירות נופש, סוויטות ויחידות אירוח לזוגות, למשפחות ולצוללים. 18 אפשרויות לינה, כולל סוויטת משפחה רקפת עד 12 אורחים, עם הזמנה אונליין. 054-2444505.";
export const LODGING_OG_DESCRIPTION = LODGING_DESCRIPTION;

const PHONE = "+972-54-244-4505";

const SUITES = [
  {
    id: "2719",
    path: "/sochnim/couples-studio-rakefet",
    anchor: "studio-rakefet",
    matchId: "3005",
    guests: "עד 4 אורחים",
    cardName: "סטודיו רקפת – יחידה זוגית במשעול רקפת 3",
    detailHref: "/deepsiam/promotions/lina-pratit/couples-studio",
    summary: "סטודיו רקפת במשעול רקפת 3 באילת: יחידת אירוח עד 4 אורחים, עם חצר משותפת ופינת ישיבה בחוץ.",
    bullets: ["עד 4 אורחים", "חצר משותפת", "מיטה זוגית שאפשר להפריד", "Wi-Fi וחניה ציבורית"],
  },
  {
    id: "2720",
    path: "/sochnim/garden-suite",
    anchor: "garden-suite",
    matchId: "3008",
    guests: "עד 6 אורחים",
    cardName: "סוויטת גארדן רקפת – גינה פרטית במשעול רקפת 3",
    detailHref: "/deepsiam/promotions/lina-pratit/rakefet-garden",
    summary: "סוויטת גארדן רקפת במשעול רקפת 3 באילת: עד 6 אורחים, סלון, מטבחון וגינה פרטית הצופה למפרץ.",
    bullets: ["עד 6 אורחים", "גינה פרטית הצופה למפרץ", "בריכת שכשוך ומקלחת חוץ", "Wi-Fi וחניה ציבורית"],
  },
  {
    id: "2721",
    path: "/sochnim/agas-suite-eilat",
    anchor: "agas",
    matchId: "3009",
    guests: "עד 3 אורחים",
    cardName: "יחידת אגס – יחידת אירוח במערב 7",
    detailHref: "/deepsiam/promotions/lina-pratit/agas-place1",
    summary: "יחידת אגס במערב 7 באילת: עד 3 אורחים, חצר פרטית, כחמש דקות נסיעה מהים ומהטיילת.",
    bullets: ["עד 3 אורחים", "חצר פרטית עם פינת ישיבה", "מטבחון ומזגן", "Wi-Fi וחניה ציבורית"],
  },
  {
    id: "2722",
    path: "/sochnim/sea-view-family-suite",
    anchor: "family-rakefet",
    matchId: "3007",
    guests: "עד 12 אורחים",
    cardName: "סוויטת משפחה רקפת – עד 12 אורחים במשעול רקפת 3",
    detailHref: "/deepsiam/promotions/lina-pratit/sea-view-family-suite1",
    summary: "סוויטת משפחה רקפת במשעול רקפת 3 באילת: עד 12 אורחים, כ-65 מ״ר, מרפסת וחלון פנורמי למפרץ.",
    bullets: ["עד 12 אורחים", "כ-65 מ״ר ומרפסת כ-8 מטר", "חלון פנורמי למפרץ", "Wi-Fi וחניה ציבורית"],
  },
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
  /** Livo property code when this unit books in the Livo popup. */
  livoCode?: string | null;
};

export const LODGING_FAQS: { q: string; a: string }[] = [
  {
    q: "איפה נמצאת הלינה באילת?",
    a: "יחידות רקפת — סטודיו, גארדן וסוויטת משפחה — נמצאות במשעול רקפת 3, אילת. יחידת אגס נמצאת במערב 7, אילת. סוויטות סנטרל פארק רזידנס נמצאות בגן בנימין 20, אילת. גולף רזידנס 3, 5 ו-8 נמצאות בגן בנימין 12, אילת. התמרים 13, אבני החושן 3, אבני החושן 38.3 ואבני החושן 38.4 נושאות את כתובת הרחוב בשם היחידה. לינת הצוללים נמצאת במשעול רקפת 3, אילת. לתיאום: 054-2444505.",
  },
  {
    q: "איך בודקים זמינות ומזמינים לינה?",
    a: "בכל יחידה יש כפתור הזמנה שפותח את מערכת ההזמנה של אותה יחידה. אפשר גם להתקשר ל-054-2444505.",
  },
  {
    q: "יש לינה למשפחות, לזוגות ולצוללים?",
    a: "כן. סוויטת משפחה רקפת מתאימה למשפחות ולקבוצות, עד 12 אורחים. סטודיו רקפת מתאים עד 4 אורחים. יחידת אגס מתאימה עד 3 אורחים, וסוויטת גארדן רקפת עד 6. יש גם דירות נופש בהתמרים, בגולף רזידנס ובאבני החושן, וסוויטות בסנטרל פארק רזידנס. לינת צוללים וחניכי קורס צלילה מוצעת בנפרד, בחבילת זהב ובחבילת חיסכון.",
  },
  {
    q: "האם מוצג מחיר ללילה?",
    a: "ליחידות רקפת, לאגס ולשבע דירות הנופש המחיר ללילה משתנה לפי התאריך ומופיע בקישור ההזמנה. בסוויטות סנטרל פארק רזידנס מופיע מחיר התחלתי כשהוא זמין. ללינת הצוללים: חבילת זהב 196 ₪ ללילה, ובמהלך קורס צלילה 98 ₪ ללילה; חבילת חיסכון 196 ₪ ללילה, ובמהלך קורס צלילה 149 ₪ ללילה.",
  },
  {
    q: "מתי נכנסים ומתי יוצאים?",
    a: "הכניסה ב-15:00 והיציאה ב-11:00, כולל סוויטות סנטרל פארק רזידנס, ויש Wi-Fi. החניה היא חניה ציבורית, אלא אם ליחידה צוינה חניה פרטית או מקורה.",
  },
];

function uniqueImages(urls: (string | null | undefined)[]): string[] {
  const out: string[] = [];
  for (const url of urls) {
    if (!url || out.includes(url)) continue;
    out.push(url);
    if (out.length >= 5) break;
  }
  return out;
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
    const clubImages = match?.images ?? [];
    cards.push({
      id: found.id,
      anchor: spec.anchor,
      name: spec.cardName,
      guests: spec.guests,
      summary: spec.summary,
      bullets: [...spec.bullets],
      images: uniqueImages(clubImages.length ? clubImages : [found.thumb, ...found.images]),
      detailHref: spec.detailHref,
      clubHref: match?.path ?? null,
      priceLines: [],
      priceNote: "המחיר ללילה משתנה לפי התאריך ומופיע בקישור ההזמנה.",
      buyHref: miniHotelHref(MINI_HOTEL_ROOM[spec.id]),
      buyLabel: "הזמינו עכשיו",
    });
  }
  return cards;
}

const CENTRAL_PARK_CARD_NAMES: Record<string, string> = {
  "cp-garden": "סוויטת גארדן סנטרל פארק רזידנס – קומת קרקע",
  "cp-royal": "סוויטת Royal סנטרל פארק רזידנס – שתי מרפסות",
  "cp-tulip": "סוויטת Tulip סנטרל פארק רזידנס – קומה עליונה",
  "cp-royal-tulip": "סוויטת Royal Tulip סנטרל פארק רזידנס – סוויטת הדגל",
  "cp-prime": "סוויטת Prime סנטרל פארק רזידנס – דירת נופש",
};

/** Central Park suites. priceNote is the approval line unless a live nightly price was passed in. */
export function centralParkStays(prices: Record<string, number> = {}): StayCard[] {
  return CENTRAL_PARK_UNITS.map(unit => ({
    id: unit.id,
    anchor: unit.slug,
    name: CENTRAL_PARK_CARD_NAMES[unit.id] ?? `${unit.name} רזידנס`,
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

export function extraPrivateStays(): StayCard[] {
  return LODGING_APARTMENTS.map(unit => {
    const livoCode = livoCodeForApartment(unit.slug);
    return {
      id: unit.slug,
      anchor: unit.slug,
      name: unit.cardName,
      guests: unit.guests,
      summary: unit.summary,
      bullets: unit.bullets,
      images: unit.images,
      detailHref: unit.path,
      clubHref: null,
      priceLines: [],
      priceNote: "המחיר ללילה משתנה לפי התאריך ומופיע בקישור ההזמנה.",
      buyHref: livoCode ? livoBookingPage(livoCode) : null,
      buyLabel: "הזמן עכשיו",
      livoCode,
    };
  });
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
      const gold = unit.id === "10ca02d1";
      return {
        id: unit.id,
        anchor: DIVER_ANCHORS[unit.id] ?? unit.id,
        name: gold ? "לינת צוללים זהב – חבילת זהב באילת" : "לינת צוללים חיסכון – חבילת חיסכון באילת",
        guests: "לינת צוללים",
        summary: gold
          ? `לינת צוללים זהב במשעול רקפת 3, אילת: מחירון ${DIVER_GOLD.list} ₪ ללילה, ובמהלך קורס צלילה ${DIVER_GOLD.course} ₪ ללילה.`
          : `לינת צוללים חיסכון במשעול רקפת 3, אילת: מחירון ${DIVER_SAVINGS.list} ₪ ללילה, ובמהלך קורס צלילה ${DIVER_SAVINGS.course} ₪ ללילה.`,
        bullets: unit.amenities.slice(0, 4),
        images: uniqueImages(unit.images),
        detailHref: unit.path,
        clubHref: null,
        priceLines,
        priceNote: "המחיר ללילה מופיע כאן. הסכום הסופי והזמינות יאושרו מול המועדון.",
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
    href: stay.detailHref || `${LODGING_PATH}#${stay.anchor}`,
  }));
  return [
    {
      id: "site",
      name: LODGING_NAME,
      short: "דירות נופש, סוויטות ויחידות אירוח באילת, לינה למשפחות עד 12 אורחים, לינה לצוללים והזמנה אונליין",
      cat,
      href: LODGING_PATH,
    },
    ...stays,
  ];
}

function stayAddress(stay: StayCard) {
  if (stay.id === "2721") return postalAddress(AGAS_ADDRESS.streetAddress);
  if (stay.id.startsWith("cp-")) return postalAddress(CENTRAL_PARK_POSTAL.streetAddress, CENTRAL_PARK_POSTAL.postalCode);
  if (stay.id.startsWith("golf-residence-")) return postalAddress(GOLF_ADDRESS.streetAddress);
  if (stay.id === "hatmarim-13") return postalAddress("התמרים 13");
  if (stay.id === "avnei-hahoshen-3") return postalAddress("אבני החושן 3");
  if (stay.id === "avnei-hahoshen-38-3" || stay.id === "avnei-hahoshen-38-4") return postalAddress("אבני החושן 38");
  if (stay.id === "10ca02d1" || stay.id === "493799e2") return postalAddress(RAKEFET_ADDRESS.streetAddress);
  return postalAddress(RAKEFET_ADDRESS.streetAddress);
}

function placeNode(stay: StayCard, type: "Suite" | "Room" | "Apartment"): Record<string, unknown> {
  const node: Record<string, unknown> = {
    "@type": type,
    name: stay.name,
    url: stay.detailHref ? `${SITE_ORIGIN}${stay.detailHref}` : `${LODGING_CANONICAL}#${stay.anchor}`,
    description: stay.summary,
    address: stayAddress(stay),
  };
  if (stay.id !== "10ca02d1" && stay.id !== "493799e2") {
    node.checkinTime = "15:00";
    node.checkoutTime = "11:00";
  }
  const guests = guestsOf(stay.guests);
  if (guests) node.occupancy = { "@type": "QuantitativeValue", maxValue: guests, unitText: "אורחים" };
  if (stay.images[0]) {
    node.image = stay.images[0].startsWith("http") ? stay.images[0] : `${SITE_ORIGIN}${stay.images[0]}`;
  }
  return node;
}

function diverOffers(stay: StayCard) {
  const gold = stay.id === "10ca02d1";
  const url = `${SITE_ORIGIN}${stay.detailHref}`;
  return [
    {
      "@type": "Offer",
      name: "מחירון ללילה",
      price: gold ? DIVER_GOLD.list : DIVER_SAVINGS.list,
      priceCurrency: "ILS",
      url,
    },
    {
      "@type": "Offer",
      name: "במהלך קורס צלילה",
      price: gold ? DIVER_GOLD.course : DIVER_SAVINGS.course,
      priceCurrency: "ILS",
      url,
    },
  ];
}

/** CollectionPage + ItemList. Club street address stays on divers' lodging only. No date-level availability. */
export function lodgingJsonLd(prices: Record<string, number> = {}): JsonLd {
  const places = [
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
    ...diverStays().map(stay => {
      const node = placeNode(stay, "Room");
      node.offers = diverOffers(stay);
      return node;
    }),
    ...extraPrivateStays().map(stay => placeNode(stay, "Apartment")),
  ];
  return {
    "@context": "https://schema.org",
    "@graph": [
      {
        "@type": "CollectionPage",
        name: LODGING_NAME,
        url: LODGING_CANONICAL,
        description: LODGING_DESCRIPTION,
        publisher: {
          "@type": "Organization",
          name: APARTMENT_OPERATOR,
          telephone: PHONE,
        },
        mainEntity: {
          "@type": "ItemList",
          numberOfItems: places.length,
          itemListElement: places.map((place, i) => ({
            "@type": "ListItem",
            position: i + 1,
            item: place,
          })),
        },
      },
      {
        "@type": "LodgingBusiness",
        name: "לינת צוללים",
        url: `${LODGING_CANONICAL}#divers`,
        telephone: PHONE,
        address: postalAddress(RAKEFET_ADDRESS.streetAddress),
        containsPlace: diverStays().map(stay => {
          const node = placeNode(stay, "Room");
          node.offers = diverOffers(stay);
          return node;
        }),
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

export { FAMILY_SUITE_GUESTS };
