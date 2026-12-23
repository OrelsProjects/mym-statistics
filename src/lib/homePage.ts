import { SITE_ORIGIN } from "@/lib/agentsSeo";
import { searchIndex as attractionIndex } from "@/app/(content)/sochnim/catalog";
import { searchIndex as divingIndex } from "@/app/(content)/deepsiam/catalog";
import { lodgingSearchHits } from "@/lib/lodgingSite";

/** Public homepage of אטרקציות באילת 360. Visitors who open the bare domain stay here (HTTP 200). */
export const HOME_CANONICAL = `${SITE_ORIGIN}/`;

export const HOME_TITLE = "אטרקציות באילת 360 | צלילה, אטרקציות ולינה באילת";

export const HOME_DESCRIPTION =
  "אטרקציות באילת 360 – צלילה באילת עם מועדון צלילה דיפ סיאם, אטרקציות וטיולי ג'יפים, ולינה באילת: יחידות אירוח, סוויטות והזמנת לינה אונליין. טלפון 054-2444505.";

export const HOME_OG_DESCRIPTION =
  "צלילה, אטרקציות ולינה באילת במקום אחד: צלילת היכרות, טיולי ג'יפים, יחידות אירוח וסוויטות. חוף אלמוג, אילת.";

export const HOME_NAME = "אטרקציות באילת 360";

/**
 * The public attractions site lives at /eilat-attractions.
 * It has no diving category: marine-activity is "אטרקציות ימיות".
 * The dive club "מועדון צלילה דיפ סיאם" is the public Deep Siam catalog.
 * /sochnim is staff-only, so attraction links stay on the public /eilat-attractions copy.
 */
export const ATTRACTIONS_PATH = "/eilat-attractions";
export const DIVING_PATH = "/deepsiam";
export const LODGING_PATH = "/lodging";
export const AGENT_ENTRY_PATH = "/agent";
export const LOGIN_PATH = "/login";
export const PHONE_HREF = "tel:0542444505";
/** Same WhatsApp thread the catalog pages already use. */
export const WHATSAPP_HREF = "https://wa.me/972542444505";

export const HOME_LOGO_PATH = "/images/logo-360.svg";
export const HOME_HERO_PATH = "/images/hero-eilat.webp";

const norm = (t: string) => t.toLowerCase().replace(/['"`׳״’‘”“]/g, "");

export type HomeHit = { id: string; name: string; cat: string; href: string };

type Ranked = HomeHit & { rank: number };

let cachedAttractions: ReturnType<typeof attractionIndex> | null = null;
let cachedDiving: ReturnType<typeof divingIndex> | null = null;
const attractions = () => (cachedAttractions ??= attractionIndex());
const diving = () => (cachedDiving ??= divingIndex());

/** Public URL of an agents-catalog path. /sochnim itself is the staff copy, so it is not used. */
export function attractionHref(path: string): string {
  if (path.startsWith("/sochnim/")) return ATTRACTIONS_PATH + path.slice("/sochnim".length);
  return ATTRACTIONS_PATH;
}

/** Public URL of a Deep Siam path. /deepsiam is open to guests. */
export function divingHref(path: string): string {
  if (path === "/deepsiam" || path.startsWith("/deepsiam/")) return path;
  return DIVING_PATH;
}

export function absolutePublicUrl(path: string): string {
  return `${SITE_ORIGIN}${path.startsWith("/") ? path : `/${path}`}`;
}

export type HomeSearch = { query: string; total: number; hits: HomeHit[]; tooShort: boolean };

/** Search real attraction and diving products. `removed` hides soft-removed agents-catalog items. */
export function homeSearch(raw: string, removed: ReadonlySet<string> = new Set()): HomeSearch {
  const query = raw.trim();
  const q = norm(query);
  if (!q) return { query, total: 0, hits: [], tooShort: false };
  if (q.length < 2) return { query, total: 0, hits: [], tooShort: true };

  const ranked: Ranked[] = [];
  const push = (hit: Omit<Ranked, "rank">, name: string, cat: string) => {
    const n = norm(name);
    const c = norm(cat);
    const rank = n.includes(q) ? 3 : c.includes(q) ? 2 : 1;
    ranked.push({ ...hit, rank });
  };

  const extractedLodging = (path: string) =>
    path === "/sochnim/accommodation-in-eilat" ||
    path.startsWith("/sochnim/accommodation-in-eilat/") ||
    path === "/sochnim/couples-studio-rakefet" ||
    path === "/sochnim/garden-suite" ||
    path === "/sochnim/agas-suite-eilat" ||
    path === "/sochnim/sea-view-family-suite" ||
    path === "/deepsiam/promotions" ||
    path.startsWith("/deepsiam/promotions/");

  for (const item of attractions()) {
    if (removed.has(item.id) || extractedLodging(item.path)) continue;
    const blob = norm(`${item.name} ${item.short} ${item.cat}`);
    if (!blob.includes(q)) continue;
    push(
      { id: `a-${item.id}`, name: item.name, cat: item.cat || "אטרקציות באילת", href: attractionHref(item.path) },
      item.name,
      item.cat,
    );
  }
  for (const item of diving()) {
    if (extractedLodging(item.path)) continue;
    const blob = norm(`${item.name} ${item.short} ${item.cat}`);
    if (!blob.includes(q)) continue;
    push(
      { id: `d-${item.id}`, name: item.name, cat: item.cat || "מועדון צלילה דיפ סיאם", href: divingHref(item.path) },
      item.name,
      item.cat,
    );
  }
  for (const item of lodgingSearchHits()) {
    const blob = norm(`${item.name} ${item.short} ${item.cat}`);
    if (!blob.includes(q)) continue;
    push(
      { id: `l-${item.id}`, name: item.name, cat: item.cat, href: item.href },
      item.name,
      item.cat,
    );
  }

  ranked.sort((a, b) => b.rank - a.rank);
  const seen = new Set<string>();
  const unique = ranked.filter(hit => {
    const key = `${hit.href}|${hit.name}`;
    if (seen.has(key)) return false;
    seen.add(key);
    return true;
  });
  return { query, total: unique.length, hits: unique.slice(0, 16).map(({ rank: _rank, ...hit }) => hit), tooShort: false };
}

/** Approved WebSite + TouristInformationCenter graph. The logo URL is the file we actually serve. */
export function homeJsonLd() {
  return {
    "@context": "https://schema.org",
    "@graph": [
      {
        "@type": "WebSite",
        name: HOME_NAME,
        url: HOME_CANONICAL,
        inLanguage: "he-IL",
      },
      {
        "@type": "TouristInformationCenter",
        name: HOME_NAME,
        url: HOME_CANONICAL,
        logo: `${SITE_ORIGIN}${HOME_LOGO_PATH}`,
        description: "צלילה באילת, אטרקציות באילת ולינה באילת.",
        telephone: "+972-54-244-4505",
        address: {
          "@type": "PostalAddress",
          streetAddress: "חוף אלמוג",
          addressLocality: "אילת",
          addressCountry: "IL",
        },
      },
    ],
  };
}
