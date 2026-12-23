/**
 * Seven private apartments operated by דיפ תיירות מדבר.
 * Facts come from the existing lodging cards and the live Sun and View pages (2026-12-23).
 * Addresses follow Itzik's confirmed list. No nightly rate is published here.
 */
import { SITE_ORIGIN } from "@/lib/agentsSeo";
import type { JsonLd } from "@/lib/seoJsonLd";
import {
  APARTMENT_OPERATOR,
  GOLF_ADDRESS,
  PRIVATE_CHECK_IN,
  PRIVATE_CHECK_OUT,
  SUN_AND_VIEW_POLICY,
  postalAddress,
} from "@/lib/lodgingFacts";

export const APARTMENT_BOOKING_URL =
  "https://frame1.hotelpms.io/BookingFrameClient/hotel/EB2418980DB88F00AB10AC38569A004D/3af284e6-cf5d-4356-b7d2-4250c0dc3b5a/book/rooms?currency=ILS&language=he-IL&rp=SUxT";

const PRIVATE_IMG = "/lodging/img/private";

function imagesOf(slug: string): string[] {
  return Array.from({ length: 5 }, (_, i) => `${PRIVATE_IMG}/${slug}-${i + 1}.webp`);
}

export type ApartmentFaq = { q: string; a: string };
export type ApartmentSection = { h2: string; p: string[] };

export type LodgingApartment = {
  slug: string;
  path: string;
  name: string;
  cardName: string;
  title: string;
  meta: string;
  h1: string;
  guests: string;
  occupancy: number;
  streetAddress: string;
  summary: string;
  bullets: string[];
  parking: string;
  sections: ApartmentSection[];
  faq: ApartmentFaq[];
  images: string[];
  sibling?: { slug: string; name: string };
};

const POLICY_PARAS = [
  `כניסה ${SUN_AND_VIEW_POLICY.checkIn}, יציאה עד ${SUN_AND_VIEW_POLICY.checkOut}. ${SUN_AND_VIEW_POLICY.cancellation} ${SUN_AND_VIEW_POLICY.prepayment}`,
  SUN_AND_VIEW_POLICY.houseRules,
  `המפעיל של הדירה הוא ${APARTMENT_OPERATOR}. המחיר והזמינות מופיעים במערכת ההזמנות. אין כאן מחיר ללילה.`,
];

function apartment(spec: Omit<LodgingApartment, "path" | "images" | "sections" | "faq"> & { intro: string[]; layout: string[]; area: string[]; siblingNote?: string }): LodgingApartment {
  const sections: ApartmentSection[] = [
    { h2: "הדירה במבט ראשון", p: spec.intro },
    { h2: "חלוקה וציוד", p: spec.layout },
    { h2: "כתובת, חניה והגעה", p: spec.area },
    { h2: "כניסה, יציאה וביטול", p: POLICY_PARAS },
  ];
  if (spec.siblingNote) sections.splice(3, 0, { h2: "אותו סוג יחידה בבניין", p: [spec.siblingNote] });
  const faq: ApartmentFaq[] = [
    { q: `כמה אורחים מתאימים ל${spec.name}?`, a: spec.guests.replace("עד ", "עד ") + "." },
    { q: "מה הכתובת?", a: `${spec.streetAddress}, אילת.` },
    { q: "מתי נכנסים ומתי יוצאים?", a: `כניסה ${PRIVATE_CHECK_IN}, יציאה ${PRIVATE_CHECK_OUT}. בדירות האלה חלון הכניסה המפורסם הוא ${SUN_AND_VIEW_POLICY.checkIn}.` },
    { q: "מה מדיניות הביטול?", a: SUN_AND_VIEW_POLICY.cancellation },
  ];
  return {
    slug: spec.slug,
    path: `/lodging/${spec.slug}`,
    name: spec.name,
    cardName: spec.cardName,
    title: spec.title,
    meta: spec.meta,
    h1: spec.h1,
    guests: spec.guests,
    occupancy: spec.occupancy,
    streetAddress: spec.streetAddress,
    summary: spec.summary,
    bullets: spec.bullets,
    parking: spec.parking,
    sections,
    faq,
    images: imagesOf(spec.slug),
    sibling: spec.sibling,
  };
}

export const LODGING_APARTMENTS: LodgingApartment[] = [
  apartment({
    slug: "hatmarim-13",
    name: "התמרים 13",
    cardName: "התמרים 13 – דירת נופש עם נוף להרים",
    title: "התמרים 13 באילת – דירת נופש עד 8 אורחים | לינה באילת",
    meta: "דירת נופש בהתמרים 13 באילת: כ-100 מ״ר, שני חדרי שינה, מרפסת פרטית עם נוף להרים וחניה פרטית. עד 8 אורחים. הזמנה אונליין.",
    h1: "התמרים 13 באילת: דירת נופש עם מרפסת ונוף להרים",
    guests: "עד 8 אורחים",
    occupancy: 8,
    streetAddress: "התמרים 13",
    summary: "דירת נופש של כ-100 מ״ר בהתמרים 13 באילת, עם שני חדרי שינה, סלון ומרפסת פרטית הצופה להרים.",
    bullets: ["2 חדרי שינה וסלון, 2 מיטות זוגיות ו-2 ספות נפתחות", "מרפסת פרטית עם נוף להרים", "מטבח מאובזר עם מדיח ומכונת אספרסו", "חניה פרטית, מיזוג, Wi-Fi ומכונת כביסה"],
    parking: "חניה פרטית",
    intro: [
      "התמרים 13 היא דירת נופש באילת של כ-100 מ״ר. יש בה שני חדרי שינה, סלון מרווח ומרפסת פרטית עם נוף להרים. הדירה מתאימה לעד 8 אורחים, למשפחה או לחבורה שרוצה מטבח ומרחב משלה.",
      "הכתובת היא התמרים 13, אילת. השם עצמו הוא כתובת הרחוב.",
    ],
    layout: [
      "בחדרים שתי מיטות זוגיות, ובסלון שתי ספות שנפתחות. המטבח מאובזר, כולל מדיח ומכונת אספרסו. יש מיזוג, Wi-Fi ומכונת כביסה.",
      "המרפסת הפרטית היא המקום לשבת בו מול ההרים בלי לצאת מהדירה.",
    ],
    area: [
      "החניה בהתמרים 13 היא חניה פרטית, לפי תיאור הדירה. בשאר היחידות באתר החניה הציבורית היא ברירת המחדל, וכאן נשמרת החניה הפרטית שצוינה ליחידה.",
    ],
  }),
  apartment({
    slug: "golf-residence-3",
    name: "גולף רזידנס 3",
    cardName: "גולף רזידנס 3 – דירת נופש בגן בנימין 12",
    title: "גולף רזידנס 3 באילת – דירת נופש עד 6 אורחים | לינה באילת",
    meta: "גולף רזידנס 3 בגן בנימין 12, אילת: כ-100 מ״ר, שני חדרי שינה, מרפסת פרטית, בריכה וחדר כושר במתחם. עד 6 אורחים.",
    h1: "גולף רזידנס 3 באילת: דירת נופש בגן בנימין 12",
    guests: "עד 6 אורחים",
    occupancy: 6,
    streetAddress: GOLF_ADDRESS.streetAddress,
    summary: "דירת נופש של כ-100 מ״ר בגולף רזידנס, גן בנימין 12 באילת, עם שני חדרי שינה, מרפסת פרטית ובריכה במתחם.",
    bullets: ["2 חדרי שינה ושתי מיטות זוגיות, וספה נפתחת בסלון", "מרפסת פרטית, בריכה וחדר כושר במתחם", "מטבח מאובזר עם מדיח ומכונת אספרסו", "חניה פרטית מקורה, מיזוג, Wi-Fi ומכונת כביסה"],
    parking: "חניה פרטית מקורה",
    intro: [
      "גולף רזידנס 3 היא דירת נופש של כ-100 מ״ר במתחם גולף רזידנס באילת. יש בה שני חדרי שינה, סלון ומרפסת פרטית. הדירה מתאימה לעד 6 אורחים.",
      "הכתובת היא גן בנימין 12, אילת. במתחם יש בריכת שחייה וחדר כושר.",
    ],
    layout: [
      "בשני חדרי השינה מיטה זוגית בכל חדר, ובסלון ספה נפתחת. המטבח מאובזר עם מדיח ומכונת אספרסו. יש מיזוג, Wi-Fi ומכונת כביסה.",
    ],
    area: [
      "בגולף רזידנס 3 יש חניה פרטית מקורה, לפי תיאור הדירה. זו חניה שצוינה ליחידה, לצד ברירת המחדל של חניה ציבורית ביחידות האחרות.",
    ],
  }),
  apartment({
    slug: "golf-residence-5",
    name: "גולף רזידנס 5",
    cardName: "גולף רזידנס 5 – דירת נופש בגן בנימין 12",
    title: "גולף רזידנס 5 באילת – 3 חדרי שינה עד 8 אורחים | לינה באילת",
    meta: "גולף רזידנס 5 בגן בנימין 12, אילת: כ-120 מ״ר, שלושה חדרי שינה, שני חדרי רחצה, מרפסת פרטית, בריכה וחדר כושר. עד 8 אורחים.",
    h1: "גולף רזידנס 5 באילת: דירת נופש עם שלושה חדרי שינה",
    guests: "עד 8 אורחים",
    occupancy: 8,
    streetAddress: GOLF_ADDRESS.streetAddress,
    summary: "דירת נופש של כ-120 מ״ר בגולף רזידנס, גן בנימין 12 באילת, עם שלושה חדרי שינה, שני חדרי רחצה ומרפסת פרטית.",
    bullets: ["3 חדרי שינה עם 3 מיטות זוגיות, וספה נפתחת", "2 חדרי שירותים ומקלחת", "מרפסת פרטית, בריכה וחדר כושר במתחם", "מטבח מאובזר, מכונת כביסה ומייבש, חניה מקורה"],
    parking: "חניה מקורה",
    intro: [
      "גולף רזידנס 5 היא דירת נופש מרווחת של כ-120 מ״ר בגן בנימין 12, אילת. יש בה שלושה חדרי שינה וסלון, מרפסת פרטית, ובמתחם בריכה וחדר כושר. הדירה מתאימה לעד 8 אורחים.",
    ],
    layout: [
      "בשלושת חדרי השינה מיטה זוגית בכל חדר, ובסלון ספה נפתחת. יש שני חדרי רחצה. המטבח מאובזר, ויש מכונת כביסה ומייבש, מיזוג ו-Wi-Fi.",
    ],
    area: [
      "הכתובת היא גן בנימין 12, אילת. החניה שצוינה לדירה היא חניה מקורה.",
    ],
  }),
  apartment({
    slug: "golf-residence-8",
    name: "גולף רזידנס 8",
    cardName: "גולף רזידנס 8 – דירת נופש בגן בנימין 12",
    title: "גולף רזידנס 8 באילת – 3 חדרי שינה עד 7 אורחים | לינה באילת",
    meta: "גולף רזידנס 8 בגן בנימין 12, אילת: כ-120 מ״ר, שלושה חדרי שינה, שני חדרי רחצה, מרפסת פרטית וחניה מקורה. עד 7 אורחים.",
    h1: "גולף רזידנס 8 באילת: דירת נופש עם חניה מקורה",
    guests: "עד 7 אורחים",
    occupancy: 7,
    streetAddress: GOLF_ADDRESS.streetAddress,
    summary: "דירת נופש של כ-120 מ״ר בגולף רזידנס, גן בנימין 12 באילת, עם שלושה חדרי שינה, שני חדרי רחצה ומרפסת פרטית.",
    bullets: ["3 חדרי שינה: 2 מיטות זוגיות ו-3 מיטות יחיד", "2 חדרי שירותים ומקלחות פרטיות", "מרפסת פרטית, בריכה וחדר כושר במתחם", "מטבח מאובזר, מכונת כביסה ומייבש, חניה מקורה"],
    parking: "חניה מקורה",
    intro: [
      "גולף רזידנס 8 היא דירת נופש של כ-120 מ״ר בגן בנימין 12, אילת. יש בה שלושה חדרי שינה, סלון ושני חדרי רחצה, ומרפסת פרטית. הדירה מתאימה לעד 7 אורחים.",
    ],
    layout: [
      "בחדרי השינה שתי מיטות זוגיות ושלוש מיטות יחיד. יש שני חדרי רחצה עם מקלחות פרטיות. המטבח מאובזר, ויש מכונת כביסה ומייבש, מיזוג ו-Wi-Fi. במתחם בריכה וחדר כושר.",
    ],
    area: [
      "הכתובת היא גן בנימין 12, אילת. בגולף רזידנס 8 צוינה חניה מקורה, והפרט הזה נשמר כאן.",
    ],
  }),
  apartment({
    slug: "avnei-hahoshen-3",
    name: "אבני החושן 3",
    cardName: "אבני החושן 3 – דירת נופש עד 9 אורחים",
    title: "אבני החושן 3 באילת – דירת נופש עד 9 אורחים | לינה באילת",
    meta: "דירת נופש באבני החושן 3 באילת: כ-90 מ״ר, שני חדרי שינה, שני חדרי רחצה ומרפסת פרטית. עד 9 אורחים. חניה ציבורית.",
    h1: "אבני החושן 3 באילת: דירת נופש עם מרפסת פרטית",
    guests: "עד 9 אורחים",
    occupancy: 9,
    streetAddress: "אבני החושן 3",
    summary: "דירת נופש של כ-90 מ״ר באבני החושן 3 באילת, עם שני חדרי שינה, שני חדרי רחצה ומרפסת פרטית.",
    bullets: ["2 חדרי שינה, שתי מיטות זוגיות ומיטת יחיד", "2 ספות נפתחות למיטות זוגיות", "2 חדרי שירותים ומקלחת, מרפסת פרטית", "מטבח מאובזר עם מכונת אספרסו, מיזוג, Wi-Fi וחניה ציבורית"],
    parking: "חניה ציבורית",
    intro: [
      "אבני החושן 3 היא דירת נופש של כ-90 מ״ר באילת. יש בה שני חדרי שינה, סלון ושני חדרי רחצה, ומרפסת פרטית. הדירה מתאימה לעד 9 אורחים.",
      "הכתובת היא אבני החושן 3, אילת. השם עצמו הוא כתובת הרחוב.",
    ],
    layout: [
      "בחדרי השינה שתי מיטות זוגיות ומיטת יחיד, ובסלון שתי ספות שנפתחות למיטות זוגיות. יש שני חדרי רחצה. המטבח מאובזר עם מכונת אספרסו, ויש מיזוג ו-Wi-Fi.",
    ],
    area: [
      "החניה ליד אבני החושן 3 היא חניה ציבורית.",
    ],
  }),
  apartment({
    slug: "avnei-hahoshen-38-3",
    name: "אבני החושן 38.3",
    cardName: "אבני החושן 38.3 – דירה 3 בבניין 38",
    title: "אבני החושן 38.3 באילת – דירה 3, עד 8 אורחים | לינה באילת",
    meta: "אבני החושן 38.3 באילת: דירה 3 בבניין 38, אותו סוג יחידה כמו 38.4. כ-90 מ״ר, שני חדרי שינה ושני חדרי רחצה, עד 8 אורחים.",
    h1: "אבני החושן 38.3 באילת: דירה 3 באותו סוג יחידה",
    guests: "עד 8 אורחים",
    occupancy: 8,
    streetAddress: "אבני החושן 38",
    summary: "דירה 3 באבני החושן 38 באילת. אותו סוג יחידה כמו אבני החושן 38.4: כ-90 מ״ר, שני חדרי שינה ושני חדרי רחצה, עד 8 אורחים.",
    bullets: ["דירה 3 בבניין אבני החושן 38", "2 חדרי שינה עם מיטה זוגית בכל אחד", "2 חדרי שירותים ומקלחת פרטיים", "מיזוג, Wi-Fi וחניה ציבורית"],
    parking: "חניה ציבורית",
    sibling: { slug: "avnei-hahoshen-38-4", name: "אבני החושן 38.4" },
    siblingNote: "אבני החושן 38.3 ואבני החושן 38.4 הן אותו סוג יחידה באותו בניין, אבני החושן 38. ההבדל הוא מספר הדירה: כאן דירה 3, ובעמוד השני דירה 4. לכל דירה עמוד נפרד עם מספר הדירה בכותרת, כדי שאפשר יהיה להזמין את הדירה הנכונה.",
    intro: [
      "אבני החושן 38.3 היא דירה 3 בבניין אבני החושן 38 באילת. זה אותו סוג יחידה כמו אבני החושן 38.4: כ-90 מ״ר, שני חדרי שינה, סלון ושני חדרי רחצה. הדירה מתאימה לעד 8 אורחים.",
    ],
    layout: [
      "בכל אחד משני חדרי השינה מיטה זוגית. בסלון שתי ספות שנפתחות למיטה זוגית. יש שני חדרי רחצה פרטיים, מיזוג בכל החדרים, מצעים ומגבות, ו-Wi-Fi.",
    ],
    area: [
      "הכתובת היא אבני החושן 38, דירה 3, אילת. החניה היא חניה ציבורית.",
    ],
  }),
  apartment({
    slug: "avnei-hahoshen-38-4",
    name: "אבני החושן 38.4",
    cardName: "אבני החושן 38.4 – דירה 4 בבניין 38",
    title: "אבני החושן 38.4 באילת – דירה 4, עד 8 אורחים | לינה באילת",
    meta: "אבני החושן 38.4 באילת: דירה 4 בבניין 38, אותו סוג יחידה כמו 38.3. כ-90 מ״ר, שני חדרי שינה ושני חדרי רחצה, עד 8 אורחים.",
    h1: "אבני החושן 38.4 באילת: דירה 4 באותו סוג יחידה",
    guests: "עד 8 אורחים",
    occupancy: 8,
    streetAddress: "אבני החושן 38",
    summary: "דירה 4 באבני החושן 38 באילת. אותו סוג יחידה כמו אבני החושן 38.3: כ-90 מ״ר, שני חדרי שינה ושני חדרי רחצה, עד 8 אורחים.",
    bullets: ["דירה 4 בבניין אבני החושן 38", "2 חדרי שינה עם מיטה זוגית בכל אחד", "2 חדרי שירותים ומקלחת פרטיים", "מיזוג, Wi-Fi וחניה ציבורית"],
    parking: "חניה ציבורית",
    sibling: { slug: "avnei-hahoshen-38-3", name: "אבני החושן 38.3" },
    siblingNote: "אבני החושן 38.4 ואבני החושן 38.3 הן אותו סוג יחידה באותו בניין, אבני החושן 38. ההבדל הוא מספר הדירה: כאן דירה 4, ובעמוד השני דירה 3. לכל דירה עמוד נפרד עם מספר הדירה בכותרת.",
    intro: [
      "אבני החושן 38.4 היא דירה 4 בבניין אבני החושן 38 באילת. זה אותו סוג יחידה כמו אבני החושן 38.3: כ-90 מ״ר, שני חדרי שינה, סלון ושני חדרי רחצה. הדירה מתאימה לעד 8 אורחים.",
    ],
    layout: [
      "בכל אחד משני חדרי השינה מיטה זוגית. בסלון שתי ספות שנפתחות למיטה זוגית. יש שני חדרי רחצה פרטיים, מיזוג בכל החדרים, מצעים ומגבות, ו-Wi-Fi.",
    ],
    area: [
      "הכתובת היא אבני החושן 38, דירה 4, אילת. החניה היא חניה ציבורית.",
    ],
  }),
];

export const LODGING_APARTMENT_SLUGS = LODGING_APARTMENTS.map(unit => unit.slug);

export function lodgingApartmentBySlug(slug: string): LodgingApartment | null {
  return LODGING_APARTMENTS.find(unit => unit.slug === slug) ?? null;
}

export function apartmentJsonLd(unit: LodgingApartment): JsonLd {
  const url = `${SITE_ORIGIN}${unit.path}`;
  return {
    "@context": "https://schema.org",
    "@graph": [
      {
        "@type": "Apartment",
        name: unit.h1,
        url,
        description: unit.meta,
        image: unit.images.map(src => `${SITE_ORIGIN}${src}`),
        occupancy: { "@type": "QuantitativeValue", maxValue: unit.occupancy, unitText: "אורחים" },
        address: postalAddress(unit.streetAddress),
        amenityFeature: [
          { "@type": "LocationFeatureSpecification", name: "Wi-Fi", value: true },
          { "@type": "LocationFeatureSpecification", name: unit.parking, value: true },
        ],
        checkinTime: PRIVATE_CHECK_IN,
        checkoutTime: PRIVATE_CHECK_OUT,
        containedInPlace: {
          "@type": "LodgingBusiness",
          name: APARTMENT_OPERATOR,
          telephone: "+972-54-244-4505",
        },
      },
      {
        "@type": "BreadcrumbList",
        itemListElement: [
          { "@type": "ListItem", position: 1, name: "אטרקציות באילת 360", item: `${SITE_ORIGIN}/` },
          { "@type": "ListItem", position: 2, name: "לינה באילת", item: `${SITE_ORIGIN}/lodging` },
          { "@type": "ListItem", position: 3, name: unit.name, item: url },
        ],
      },
      {
        "@type": "FAQPage",
        mainEntity: unit.faq.map(faq => ({
          "@type": "Question",
          name: faq.q,
          acceptedAnswer: { "@type": "Answer", text: faq.a },
        })),
      },
    ],
  };
}
