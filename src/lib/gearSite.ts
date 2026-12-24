/**
 * Public "ציוד צלילה" category (/diving-equipment), the fourth main category on the 054 homepage.
 *
 * Products, prices, photos and the "זכאי הנחה" price come from the Deep Siam catalog already copied
 * into this site from the public Scuba Cloud pages (deepsiam.co.il), with the same helpers the
 * /deepsiam shop pages use, so prices and purchase links match them exactly.
 * Texts are our own SEO wording, not copied from the source.
 */
import { SITE_ORIGIN } from "@/lib/agentsSeo";
import {
  CATALOG,
  discountPriceOf,
  fmtDiscountPrice,
  getCategory,
  type Category,
  type Product,
} from "@/app/(content)/deepsiam/catalog";
import seoOverrides from "@/app/(content)/deepsiam/data/seo-overrides.json";
import type { JsonLd } from "@/lib/seoJsonLd";
import { productBrandName } from "@/lib/productBrand";

export const GEAR_PATH = "/diving-equipment";
export const GEAR_CANONICAL = `${SITE_ORIGIN}${GEAR_PATH}`;
export const GEAR_NAME = "ציוד צלילה";
export const GEAR_TITLE = "ציוד צלילה באילת | חנות ציוד צלילה, מחירים והשכרת ציוד";
export const GEAR_DESCRIPTION =
  "ציוד צלילה באילת בחנות של מועדון דיפ סיאם: מסכות, סנפירים, חליפות, מאזני ציפה, ווסתים, מחשבי צלילה ואביזרים, עם מחיר וזכאי הנחה לכל מוצר, וגם השכרת ציוד צלילה. 054-2444505.";
export const GEAR_OG_DESCRIPTION =
  "חנות ציוד צלילה באילת: מסכות, סנפירים, חליפות, מאזנים, ווסתים ומחשבים של מותגים מובילים, לצד השכרת ציוד צלילה. חוף אלמוג, אילת.";

const PHONE = "+972-54-244-4505";

type SeoProducts = Record<string, { short?: string }>;
const SEO_PRODUCTS = (seoOverrides as unknown as { products: SeoProducts }).products;

export type GearGroup = {
  slug: string;
  title: string;
  /** Short SEO line under the group title. */
  blurb: string;
  /** Category paths whose products (and sub-categories) belong to this group. */
  sources: string[];
  image: string | null;
  rental?: boolean;
};

export const GEAR_GROUPS: GearGroup[] = [
  {
    slug: "masks",
    title: "מסכות צלילה ושנורקלים",
    blurb: "מסכות צלילה, שנורקלים, סטים לשנירקול, אביזרים למסכות ומשקפי שחייה.",
    sources: ["/deepsiam/equipment/masks"],
    image: "/deepsiam/img/6039683854b666.webp",
  },
  {
    slug: "fins",
    title: "סנפירים",
    blurb: "סנפירים לצלילה ולשנירקול, מדגמי פנאי ועד סנפירים לצלילה טכנית.",
    sources: ["/deepsiam/equipment/fins"],
    image: "/deepsiam/img/1c300400b0d4c2.webp",
  },
  {
    slug: "diving-suits",
    title: "חליפות צלילה",
    blurb: "חליפות רטובות לגברים, לנשים ולילדים, וחליפות חצי יבשות.",
    sources: ["/deepsiam/equipment/diving-suits"],
    image: "/deepsiam/img/38d91cc7b0539d.webp",
  },
  {
    slug: "bcd",
    title: "מאזני ציפה",
    blurb: "מאזני ציפה (BCD), גב פלטה, כנפיים וחלקים למאזן.",
    sources: ["/deepsiam/equipment/bcd"],
    image: "/deepsiam/img/3a5741f35cbeb4.webp",
  },
  {
    slug: "regulators",
    title: "ווסתי צלילה",
    blurb: "ווסתים, דרגות ראשונות ושניות, אוקטופוסים ומערכות נשימה.",
    sources: ["/deepsiam/equipment/breathing-systems"],
    image: "/deepsiam/img/7afa37b707fdca.webp",
  },
  {
    slug: "computers",
    title: "מחשבי צלילה",
    blurb: "מחשבי צלילה ושעוני צלילה למעקב אחרי עומק, זמן ופרופיל הצלילה.",
    sources: ["/deepsiam/equipment/computers"],
    image: "/deepsiam/img/ce7006d4808ab6.webp",
  },
  {
    slug: "boots-and-clothing",
    title: "נעלי צלילה וביגוד תרמי",
    blurb: "נעלי צלילה, כפפות, כובעי ניאופרן, גרביים וביגוד תרמי לצוללים.",
    sources: ["/deepsiam/equipment/clothing", "/deepsiam/equipment"],
    image: "/deepsiam/img/cd1eb5ed2f5a34.webp",
  },
  {
    slug: "cameras",
    title: "מצלמות ומארזי סמארטפון",
    blurb: "מצלמות לצילום תת־ימי, מארזים לסמארטפון ואביזרי צילום.",
    sources: ["/deepsiam/equipment/GoPlus"],
    image: "/deepsiam/img/281cf73b7ed98c.webp",
  },
  {
    slug: "bags",
    title: "תיקים לציוד צלילה",
    blurb: "תיקים, תרמילים ומזוודות לנשיאת ציוד צלילה.",
    sources: ["/deepsiam/equipment/bags"],
    image: "/deepsiam/img/9ce48f9063d58e.webp",
  },
  {
    slug: "weights",
    title: "משקולות",
    blurb: "משקולות, חגורות משקולות וכיסי משקולות לאיזון בצלילה.",
    sources: ["/deepsiam/equipment/weights"],
    image: "/deepsiam/img/78f258b05c23cd.webp",
  },
  {
    slug: "accessories",
    title: "אביזרי צלילה",
    blurb: "פנסים, סכינים, מצפנים, מצופי סימון, מחברות תת־ימיות, צנרת ואביזרים נוספים.",
    sources: ["/deepsiam/equipment/instruments"],
    image: "/deepsiam/img/e1cc4c8c5280ed.webp",
  },
  {
    slug: "tanks",
    title: "מכלים וברזים",
    blurb: "מכלי צלילה, ברזים ואביזרים למכלים.",
    sources: ["/deepsiam/equipment/TANK"],
    image: "/deepsiam/img/982430e6d4c110.webp",
  },
  {
    slug: "sidemount",
    title: "ציוד סיידמאונט",
    blurb: "ציוד ואביזרים לצלילת סיידמאונט.",
    sources: ["/deepsiam/equipment/sidemount"],
    image: "/deepsiam/img/3475bbfc531edc.webp",
  },
  {
    slug: "rebreathers",
    title: "מערכות סגורות",
    blurb: "מערכות נשימה סגורות (CCR), אביזרים, אנלייזרים וסנסורים.",
    sources: ["/deepsiam/equipment/CCR"],
    image: null,
  },
  {
    slug: "scooters",
    title: "סקוטרים תת־ימיים",
    blurb: "סקוטרים תת־ימיים (DPV) ואביזרים לסקוטר.",
    sources: ["/deepsiam/equipment/DPV"],
    image: "/deepsiam/img/90a7e146a71c0c.webp",
  },
  {
    slug: "regulator-service-kits",
    title: "קיטים לטיפול בווסתים",
    blurb: "קיטים לטיפול בווסתים וחלקי חילוף לפי יצרן.",
    sources: ["/deepsiam/equipment/KIT"],
    image: null,
  },
  {
    slug: "equipment-rental",
    title: "השכרת ציוד צלילה",
    blurb: "השכרת סט ציוד מלא, פריטים בודדים, מכלים, נייטרוקס וסקוטרים.",
    sources: ["/deepsiam/scuba-diving/equipment-for-rent"],
    image: "/deepsiam/img/8416b613fabd11.webp",
    rental: true,
  },
];

/** Placeholder names in the club catalog (cancelled items), not real products. */
const PLACEHOLDER_NAMES = new Set(["בטל", "בוטל", "לבטל"]);

function isRealProduct(p: Product): boolean {
  return !PLACEHOLDER_NAMES.has(p.name.trim());
}

function collect(path: string, out: Product[], includeSelfOnly = false) {
  const c: Category | undefined = getCategory(path);
  if (!c || c.missing) return;
  for (const id of c.products) {
    const p = CATALOG.products[id];
    if (p && isRealProduct(p) && !out.includes(p)) out.push(p);
  }
  if (includeSelfOnly) return;
  for (const s of c.subs) collect(s.path, out);
}

export function groupProducts(group: GearGroup): Product[] {
  const out: Product[] = [];
  for (const src of group.sources) {
    // "/deepsiam/equipment" itself holds only items placed directly on the shop root.
    collect(src, out, src === "/deepsiam/equipment");
  }
  return out;
}

export const groupPath = (group: GearGroup) => `${GEAR_PATH}/${group.slug}`;
export const groupBySlug = (slug: string) => GEAR_GROUPS.find(g => g.slug === slug) ?? null;

const isLogo = (src: string | null | undefined) => !src || /logo/i.test(src);

/** Product photo; null when the catalog only has the club logo as a placeholder. */
export function productImage(p: Product): string | null {
  const candidates = [p.thumb, ...(p.images ?? [])];
  return candidates.find(src => !isLogo(src)) ?? null;
}

export function groupImage(group: GearGroup): string | null {
  if (group.image) return group.image;
  for (const p of groupProducts(group)) {
    const img = productImage(p);
    if (img) return img;
  }
  return null;
}

const RENTAL_SHORTS: Record<string, string> = {
  "7e356524": "סט ציוד צלילה מלא להשכרה ליום שלם של צלילות.",
  "30270358": "השכרת ציוד לצלילה אחת, עד שעתיים במים.",
  "935f7629": "המשך השכרת ציוד אחרי צלילת רענון.",
  "827a3aca": "לוקר לאחסון הציוד והחפצים האישיים במועדון.",
  f5757310: "השכרת מיכל אוויר לצלילה.",
  "9ad3d24c": "השכרת מאזן ציפה (BCD).",
  "0b48dbba": "השכרת זוג סנפירים.",
  "7c659a1f": "השכרת מסכת צלילה.",
  d1619424: "השכרת משקולות לאיזון בצלילה.",
  "47b547b7": "השכרת ווסת צלילה.",
  e1165031: "השכרת מצפן לניווט מתחת למים.",
  c432aeed: "השכרת פנס צלילה.",
  b88a5998: "השכרת מחשב צלילה.",
  "357c8e88": "השכרת חליפת צלילה.",
  "4bd7e680": "השכרת חליפת הצלה.",
  "041b5f7c": "השכרת דאבל מכלים עם אוויר.",
  "197b93e6": "השכרת מערכת סיידמאונט עם אוויר.",
  "308083f7": "מיכל נייטרוקס בתערובת של עד 40% חמצן.",
  b7aac3b7: "מיכל נייטרוקס בתערובת של 40% עד 79% חמצן.",
  "75030b28": "דאבל מכלים עם נייטרוקס של עד 40% חמצן.",
  d0321f73: "מערכת סיידמאונט עם נייטרוקס של עד 40% חמצן.",
  e1a0d465: "מיכל סטייג' עם חמצן מעל 80%.",
  "9ec8b9a0": "דחיסת אוויר לחליפה יבשה.",
  "6f297586": "דחיסת אוויר למערכת סגורה (CCR).",
  "3d805590": "דחיסת חמצן למערכת סגורה (CCR).",
  c4ed5670: "כרטיסייה של 10 דחיסות חמצן למערכת סגורה (CCR).",
  "6886b3b5": "השכרת סקוטר תת־ימי Seacraft GO!.",
  "5d994a84": "השכרת סקוטר תת־ימי Seacraft Future.",
};

/** Our own short description: the site's SEO rewrite when there is one, otherwise the catalog short text. */
export function productShort(p: Product, group: GearGroup): string {
  if (group.rental) return RENTAL_SHORTS[p.id] ?? "השכרת ציוד צלילה במועדון דיפ סיאם באילת.";
  return SEO_PRODUCTS[p.id]?.short || p.short || `${group.title} בחנות ציוד הצלילה של דיפ סיאם באילת`;
}

export const cartUrl = (p: Product) => `${p.source}${p.source.includes("?") ? "&" : "?"}execute=addToCart`;

export type GearCard = {
  id: string;
  name: string;
  short: string;
  image: string | null;
  detailHref: string;
  price: string | null;
  discount: string | null;
  buyHref: string;
};

export function gearCards(group: GearGroup): GearCard[] {
  return groupProducts(group).map(p => {
    const d = discountPriceOf(p.price, p.id);
    return {
      id: p.id,
      name: p.name,
      short: productShort(p, group),
      image: productImage(p),
      detailHref: p.path,
      price: p.price,
      discount: d != null ? fmtDiscountPrice(d) : null,
      buyHref: cartUrl(p),
    };
  });
}

export function gearCount(): number {
  return GEAR_GROUPS.reduce((n, g) => n + groupProducts(g).length, 0);
}

export function gearCoverImages(): string[] {
  return GEAR_GROUPS.map(groupImage).filter((s): s is string => !!s).slice(0, 3);
}

export const GEAR_FAQS: { q: string; a: string }[] = [
  {
    q: "איזה ציוד צלילה אפשר לקנות בחנות?",
    a: "בחנות ציוד הצלילה של מועדון דיפ סיאם באילת יש מסכות ושנורקלים, סנפירים, חליפות צלילה, מאזני ציפה, ווסתים, מחשבי צלילה, נעלי צלילה, מצלמות, תיקים, משקולות, מכלים, ציוד סיידמאונט, מערכות סגורות, סקוטרים ואביזרים. לכל מוצר מופיע המחיר.",
  },
  {
    q: "מה זה מחיר זכאי הנחה?",
    a: "ליד המחיר הרגיל מופיע מחיר זכאי הנחה, למי שמשתייך לאחת הקבוצות הזכאיות, למשל תושבי אילת, חיילים, סטודנטים ומועדוני צרכנות. לחיצה על מי זכאי? מציגה רשימה חלקית של הקבוצות.",
  },
  {
    q: "איך קונים ציוד צלילה?",
    a: "כפתור לרכישה ליד כל מוצר פותח את עמוד המוצר בקופה של המועדון. לשאלות על מידות, התאמה וזמינות אפשר להתקשר ל־054-2444505 או לכתוב בוואטסאפ.",
  },
  {
    q: "אפשר לשכור ציוד צלילה במקום לקנות?",
    a: "כן. במדור השכרת ציוד צלילה מופיעים סט ציוד מלא ליום, ציוד לצלילה בודדת, פריטים בודדים כמו מאזן, וסת, סנפירים ומסכה, מכלים, נייטרוקס וסקוטרים, עם המחיר לכל פריט.",
  },
  {
    q: "איפה נמצאת חנות ציוד הצלילה?",
    a: "מועדון הצלילה דיפ סיאם נמצא בחוף אלמוג, אילת. טלפון: 054-2444505.",
  },
];

const abs = (src: string) => (src.startsWith("http") ? src : `${SITE_ORIGIN}${src.startsWith("/") ? src : `/${src}`}`);

function priceNumber(price: string | null): number | null {
  if (!price) return null;
  const n = Number(price.replace(/[^\d.]/g, ""));
  return Number.isFinite(n) && n > 0 ? n : null;
}

function crumbs(items: { name: string; url: string }[]) {
  return {
    "@type": "BreadcrumbList",
    itemListElement: items.map((it, i) => ({ "@type": "ListItem", position: i + 1, name: it.name, item: it.url })),
  };
}

/** Category page: CollectionPage with the list of equipment groups, breadcrumbs and FAQ. */
export function gearJsonLd(): JsonLd {
  return {
    "@context": "https://schema.org",
    "@graph": [
      {
        "@type": "CollectionPage",
        name: GEAR_TITLE,
        url: GEAR_CANONICAL,
        description: GEAR_DESCRIPTION,
        inLanguage: "he-IL",
        image: gearCoverImages().map(abs),
        about: { "@type": "Store", name: "חנות ציוד צלילה דיפ סיאם", telephone: PHONE, address: { "@type": "PostalAddress", addressLocality: "אילת", addressCountry: "IL" } },
        mainEntity: {
          "@type": "ItemList",
          itemListElement: GEAR_GROUPS.map((g, i) => ({
            "@type": "ListItem",
            position: i + 1,
            name: g.title,
            url: `${SITE_ORIGIN}${groupPath(g)}`,
          })),
        },
      },
      crumbs([
        { name: "אטרקציות באילת 360", url: `${SITE_ORIGIN}/` },
        { name: GEAR_NAME, url: GEAR_CANONICAL },
      ]),
      {
        "@type": "FAQPage",
        mainEntity: GEAR_FAQS.map(f => ({ "@type": "Question", name: f.q, acceptedAnswer: { "@type": "Answer", text: f.a } })),
      },
    ],
  };
}

export function groupTitle(group: GearGroup): string {
  return group.rental
    ? "השכרת ציוד צלילה באילת | מחירים לסט מלא, מכלים וסקוטרים"
    : `${group.title} | ציוד צלילה באילת – חנות דיפ סיאם`;
}

export function groupDescription(group: GearGroup): string {
  const n = groupProducts(group).length;
  return group.rental
    ? `השכרת ציוד צלילה באילת במועדון דיפ סיאם: ${group.blurb} ${n} אפשרויות השכרה עם מחיר ומחיר זכאי הנחה. 054-2444505.`
    : `${group.title} באילת: ${group.blurb} ${n} מוצרים עם מחיר, מחיר זכאי הנחה ותמונה, בחנות ציוד הצלילה של דיפ סיאם. 054-2444505.`;
}

/** Group page: ItemList of products with their regular price, breadcrumbs. */
export function groupJsonLd(group: GearGroup): JsonLd {
  const url = `${SITE_ORIGIN}${groupPath(group)}`;
  const cards = gearCards(group);
  return {
    "@context": "https://schema.org",
    "@graph": [
      {
        "@type": "CollectionPage",
        name: groupTitle(group),
        url,
        description: groupDescription(group),
        inLanguage: "he-IL",
        mainEntity: {
          "@type": "ItemList",
          numberOfItems: cards.length,
          itemListElement: cards.map((c, i) => {
            const product = groupProducts(group).find(row => row.id === c.id);
            const price = priceNumber(c.price);
            const item: Record<string, unknown> = {
              "@type": "Product",
              name: c.name,
              description: c.short,
              url: `${SITE_ORIGIN}${c.detailHref}`,
            };
            if (product?.sku) item.sku = product.sku;
            const brand = product ? productBrandName(product) : null;
            if (brand) item.brand = { "@type": "Brand", name: brand };
            if (c.image) item.image = abs(c.image);
            // Placeholder club prices of ₪1 or less are not a real offer.
            if (price != null && price > 1) {
              item.offers = { "@type": "Offer", price, priceCurrency: "ILS", url: `${SITE_ORIGIN}${c.detailHref}` };
            }
            return { "@type": "ListItem", position: i + 1, item };
          }),
        },
      },
      crumbs([
        { name: "אטרקציות באילת 360", url: `${SITE_ORIGIN}/` },
        { name: GEAR_NAME, url: GEAR_CANONICAL },
        { name: group.title, url },
      ]),
    ],
  };
}
