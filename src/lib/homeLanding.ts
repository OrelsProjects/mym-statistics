import { SITE_ORIGIN } from "@/lib/agentsSeo";
import { AGENTS_CATALOG_PATH } from "@/lib/rootDestination";

/** Public homepage. Visitors who open the bare domain stay here (HTTP 200). */
export const HOME_CANONICAL = `${SITE_ORIGIN}/`;

export const HOME_TITLE = "054 אילת – אטרקציות בים ובמדבר, צלילה, לינה ואירועים";

export const HOME_H1 = "054 אילת";

/** One line under the logo. The area under the banners stays empty. */
export const HOME_LEAD = "אטרקציות בים ובמדבר, צלילה, לינה ואירועים באילת · 50 שנות ניסיון";

export const HOME_DESCRIPTION =
  "054 אילת בחוף אלמוג, סמטת טורקיז 2: אטרקציות בים ובמדבר, מועדון צלילה דיפ סי ים, לינה ואירועים באילת. 50 שנות ניסיון. טלפון 054-2444505.";

export const HOME_OG_IMAGE = `${SITE_ORIGIN}/sochnim/header-desert-sea.webp`;

export const HOME_PHONE_DISPLAY = "054-2444505";
export const HOME_PHONE_E164 = "+972-54-244-4505";
export const HOME_STREET = "חוף אלמוג, סמטת טורקיז 2";
export const HOME_CITY = "אילת";

export type HomePhotoBanner = { kind: "photo"; href: string; title: string; image: string };
export type HomeEntryBanner = { kind: "entry"; href: string; title: string; tone: "agent" | "login" };
export type HomeBanner = HomePhotoBanner | HomeEntryBanner;

/**
 * Order is the page order: three photo banners, then agent entry, then owner login.
 * Nothing is rendered after the last banner.
 */
export const HOME_BANNERS: readonly HomeBanner[] = [
  {
    kind: "photo",
    href: "/deepsiam",
    title: "מועדון צלילת דיפסיאם",
    image: "/sochnim/img/55864d7dd8da78.webp",
  },
  {
    kind: "photo",
    href: AGENTS_CATALOG_PATH,
    title: "אטרקציות באילת",
    image: "/sochnim/header-desert-sea.webp",
  },
  {
    kind: "photo",
    href: "/360",
    title: "360 אטרקציות באילת",
    image: "/sochnim/routes-img/p6558.webp",
  },
  { kind: "entry", href: "/agent", title: "כניסת סוכן", tone: "agent" },
  { kind: "entry", href: "/login", title: "התחברות", tone: "login" },
];

/**
 * Same business record as the catalog JSON-LD (`src/lib/seoJsonLd.ts`, confirmed 11 Dec 2026):
 * address, phone, geo and sameAs. The visible name on this page is 054 אילת.
 */
export function homeJsonLd() {
  return {
    "@context": "https://schema.org",
    "@type": ["Organization", "LocalBusiness", "TravelAgency"],
    "@id": `${SITE_ORIGIN}/#org`,
    name: "054 אילת",
    alternateName: ["הסוכנים – Deep Siam ו-Deep Tours", "Deep Siam", "דיפ סי ים", "דיפ מדבר"],
    url: HOME_CANONICAL,
    logo: `${SITE_ORIGIN}/logo-054.png`,
    image: HOME_OG_IMAGE,
    telephone: HOME_PHONE_E164,
    description: HOME_DESCRIPTION,
    address: {
      "@type": "PostalAddress",
      streetAddress: HOME_STREET,
      addressLocality: HOME_CITY,
      postalCode: "8810001",
      addressCountry: "IL",
    },
    geo: { "@type": "GeoCoordinates", latitude: 29.5134, longitude: 34.9258 },
    areaServed: "אילת והערבה הדרומית",
    sameAs: ["https://deepsiam.co.il", "https://deeptours.co.il"],
  };
}
