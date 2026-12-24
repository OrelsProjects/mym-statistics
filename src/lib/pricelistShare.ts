import { AGENTS_SHARE_TOKEN, SUPPLIERS_SHARE_TOKEN } from "@/lib/pricelistShareTokens";

/** Canonical public origin used in every pricelist share URL. */
export const PRICELIST_SHARE_ORIGIN = "https://www.0542444505.com";

export type PricelistShareAccess = "public" | "agent" | "owner";

export type PriceListAccessLevel = "owner" | "agent" | "none";

export interface PricelistShareTarget {
  id: string;
  name: string;
  /** Path on www.0542444505.com, including hash when a supplier section is targeted. */
  path: string;
  /** In-app destination used to open the list from the messages panel. */
  openHref: string;
  access: PricelistShareAccess;
  accessNote: string;
}

export interface PricelistSharePayload {
  title: string;
  text: string;
  url: string;
}

export const CONSUMER_PRICELIST_PATH = "/eilat-attractions/consumer-prices";

/** Named supplier pricelists shown inside the owner-only suppliers list. */
export const SUPPLIER_PRICELISTS: { id: string; name: string; hash: string }[] = [
  { id: "atlantis", name: "אטלנטיס – ספורט ימי", hash: "atlantis" },
  { id: "npa", name: "רשות הטבע והגנים", hash: "npa" },
  { id: "kisuski", name: "מחירון קיסוסקי 2027", hash: "kisuski" },
  { id: "sane-cigars", name: "SANE Cigars – דוכן סיגרים לאירועים", hash: "sane-cigars" },
];

const SUPPLIER_HASH_BY_NAME: Record<string, string> = {
  "אטלנטיס – ספורט ימי": "atlantis",
  "רשות הטבע והגנים": "npa",
  "מחירון קיסוסקי 2027": "kisuski",
  "SANE Cigars – דוכן סיגרים לאירועים": "sane-cigars",
};

export function supplierPricelistHash(name: string | null | undefined): string | undefined {
  if (!name) return undefined;
  return SUPPLIER_HASH_BY_NAME[name];
}

export function agentsSharePath(): string {
  return `/p/${AGENTS_SHARE_TOKEN}`;
}

export function suppliersSharePath(hash?: string): string {
  return hash ? `/p/${SUPPLIERS_SHARE_TOKEN}#${hash}` : `/p/${SUPPLIERS_SHARE_TOKEN}`;
}

/** Every shareable pricelist reachable from the messages-page מחירונים button. */
export const ALL_PRICELIST_SHARE_TARGETS: PricelistShareTarget[] = [
  {
    id: "consumer",
    name: "מחירון לצרכן",
    path: CONSUMER_PRICELIST_PATH,
    openHref: CONSUMER_PRICELIST_PATH,
    access: "public",
    accessNote: "ציבורי: מחירי צרכן בלבד.",
  },
  {
    id: "agents",
    name: "מחירון סוכנים",
    path: agentsSharePath(),
    openHref: "/prices",
    access: "agent",
    accessNote: "פתוח לבעל האתר או לקוד סוכן תקף. בלי הרשאה מוצג כרטיס נעול בלי מחירים.",
  },
  {
    id: "suppliers",
    name: "מחירון ספקים",
    path: suppliersSharePath(),
    openHref: "/prices?tab=suppliers",
    access: "owner",
    accessNote: "לבעל האתר בלבד. למבקר אחר העמוד מחזיר 404.",
  },
  ...SUPPLIER_PRICELISTS.map(s => ({
    id: s.id,
    name: s.name,
    path: suppliersSharePath(s.hash),
    openHref: `/prices?tab=suppliers#${s.hash}`,
    access: "owner" as const,
    accessNote: "חלק ממחירון הספקים, לבעל האתר בלבד.",
  })),
];

export function canonicalShareUrl(path: string, origin = PRICELIST_SHARE_ORIGIN): string {
  if (/^https?:\/\//i.test(path)) return path;
  const normalized = path.startsWith("/") ? path : `/${path}`;
  return `${origin.replace(/\/$/, "")}${normalized}`;
}

export function pricelistSharePayload(target: Pick<PricelistShareTarget, "name" | "path">): PricelistSharePayload {
  const url = canonicalShareUrl(target.path);
  return { title: target.name, text: target.name, url };
}

export function visiblePricelistShareTargets(access: PriceListAccessLevel): PricelistShareTarget[] {
  return ALL_PRICELIST_SHARE_TARGETS.filter(t => {
    if (t.access === "public") return true;
    if (t.access === "agent") return access === "owner" || access === "agent";
    return access === "owner";
  });
}

export function shareAriaLabel(name: string): string {
  return `שיתוף ${name}`;
}

export type ShareOutcome = "shared" | "copied" | "cancelled" | "failed";

type ShareNavigator = {
  share?: (data: { title?: string; text?: string; url?: string }) => Promise<void>;
  clipboard?: { writeText?: (value: string) => Promise<void> };
};

/** Native share sheet first; clipboard copy if share is missing or fails. AbortError is a quiet cancel. */
export async function shareOrCopyUrl(
  payload: PricelistSharePayload,
  nav: ShareNavigator | undefined = typeof navigator === "undefined" ? undefined : navigator,
): Promise<ShareOutcome> {
  if (nav && typeof nav.share === "function") {
    try {
      await nav.share({ title: payload.title, text: payload.text, url: payload.url });
      return "shared";
    } catch (e) {
      if (e instanceof Error && e.name === "AbortError") return "cancelled";
    }
  }
  try {
    if (nav?.clipboard?.writeText) {
      await nav.clipboard.writeText(payload.url);
      return "copied";
    }
  } catch {
    /* fall through */
  }
  return "failed";
}
