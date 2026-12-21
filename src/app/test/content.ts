import { getProductByPath } from "@/app/(content)/sochnim/catalog";
import { attractionHref } from "@/lib/homePage";
import { extraPrivateStays, suites } from "@/lib/lodgingSite";

/**
 * Products shown on the preview homepage. Links come from the catalog, and names too unless
 * a clearer one is set here; the one-line pitch and the photo are chosen by hand.
 * Prices are left out on purpose: the catalog applies live price overrides that this page does not read.
 */
type Pick = { path: string; name?: string; line: string; image: string; focus?: string };

export type Feature = { id: string; name: string; line: string; image: string; focus?: string; href: string };

const DESERT: Pick[] = [
  {
    path: "/sochnim/desert-trips/lawyers-two-hour-jeep-tour-in-eilat360",
    line: "עולים במעלה אילת הישן עד לתצפית בגובה 800 מטר, שממנה רואים את ישראל, מצרים, ירדן וסעודיה.",
    image: "/sochnim/dt-img/5d14c0efdde946.webp",
    focus: "45% 60%",
  },
  {
    path: "/sochnim/desert-trips/lawyers-star-obzer360",
    line: "שעה וחצי עם טלסקופים, הרחק מאורות העיר.",
    image: "/sochnim/img/f5ae34ba865675.webp",
    focus: "75% 60%",
  },
  {
    path: "/sochnim/desert-trips/jeep-tour-timna-park",
    line: "יום בשטח בין עמודי אבן החול של תמנע.",
    image: "/sochnim/img/4c488081073c97.webp",
  },
];

const SHORE: Pick[] = [
  {
    path: "/sochnim/marine-activity/yacht-cruise-in-the-gulf-of-eilat",
    line: "הפלגה במפרץ, לזוגות, למשפחות ולחגיגות.",
    image: "/sochnim/img/aa53a337b2caee.webp",
    focus: "50% 35%",
  },
  {
    path: "/sochnim/marine-activity/guided-snorkeling-0-10-participants",
    name: "שנורקלינג מודרך, עד 10 משתתפים",
    line: "קבוצה קטנה ומדריך שמכיר את השונית.",
    image: "/sochnim/img/f8455ce62232fb.webp",
  },
  {
    path: "/sochnim/marine-activity/water-sports-package",
    line: "אבובים, סקוטרים ושייט, בחבילה אחת.",
    image: "/sochnim/dt-img/973502c54e2bc8.webp",
  },
];

function resolve(picks: Pick[], removed: ReadonlySet<string>): Feature[] {
  return picks.flatMap(({ path, name, ...rest }) => {
    const product = getProductByPath(path);
    if (!product || removed.has(product.id)) return [];
    return [{ ...rest, id: product.id, name: name ?? product.name, href: attractionHref(product.path) }];
  });
}

export const desertFeatures = (removed: ReadonlySet<string>) => resolve(DESERT, removed);
export const shoreFeatures = (removed: ReadonlySet<string>) => resolve(SHORE, removed);

const STAY_ANCHORS = ["hatmarim-13", "family-rakefet", "garden-suite", "golf-residence-8"];

export function featuredStays() {
  const all = [...suites(), ...extraPrivateStays()];
  return STAY_ANCHORS.flatMap(anchor => {
    const stay = all.find(s => s.anchor === anchor);
    return stay && stay.images[0] ? [{ id: stay.id, name: stay.name, guests: stay.guests, image: stay.images[0], href: `/lodging#${anchor}` }] : [];
  });
}

export const INTRO_DIVE_HREF = "/deepsiam/scuba-diving/diving-with-instructor/Introductory";

/** From the short intro-dive product page. */
export const INTRO_DIVE_FACTS = [
  { value: "8+", label: "גיל מינימלי" },
  { value: "25 דק׳", label: "מתחת למים" },
  { value: "שעתיים", label: "בערך, כולל תדריך וציוד" },
];

export const DIVE_LINKS = [
  { name: "קורס צלילה", line: "מהצלילה הראשונה ועד רישיון", href: "/deepsiam/diving-school" },
  { name: "צלילה מודרכת", line: "לבעלי רישיון, עם או בלי ציוד", href: "/deepsiam/scuba-diving/diving-with-instructor/guided" },
  { name: "צלילת רענון", line: "כשעבר זמן מהצלילה האחרונה", href: "/deepsiam/scuba-diving/diving-with-instructor/refresh-dives" },
  { name: "השכרת ציוד", line: "לצלילה אחת או ליום שלם", href: "/deepsiam/scuba-diving/equipment-for-rent" },
  { name: "ביטוח צלילה", line: "ליומיים, לחמישה ימים או לשנה", href: "/deepsiam/insurance" },
  { name: "חנות ציוד", line: "מסכות, חליפות, סנפירים ומחשבי צלילה", href: "/deepsiam/equipment" },
];
