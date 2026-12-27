import {
  ROOT,
  allCatalogPaths,
  indexableDivingPaths,
  indexableLodgingPaths,
  isIndexableDeepSiamPath,
} from "@/app/(content)/deepsiam/catalog";

export const EN_PREFIX = "/en";
export const EN_ROOT = "/en/deepsiam";

const SKIP_EN = new Set(["/deepsiam/promotions/jacobeilat"]);

/** Hebrew core Deep Siam paths that receive an English counterpart in Phase 1. */
export function englishCoreHePaths(): string[] {
  const core = new Set<string>([ROOT]);
  for (const path of indexableDivingPaths()) {
    if (!path.startsWith("/deepsiam/equipment")) core.add(path);
  }
  for (const path of indexableLodgingPaths()) {
    if (isIndexableDeepSiamPath(path) && !SKIP_EN.has(path)) core.add(path);
  }
  for (const path of allCatalogPaths()) {
    if (path === "/deepsiam/insurance" || path.startsWith("/deepsiam/insurance/")) core.add(path);
  }
  return Array.from(core).sort();
}

const CORE = new Set(englishCoreHePaths());

export function isEnglishCoreHePath(path: string): boolean {
  return CORE.has(path);
}

export function hePathFromEn(path: string): string | null {
  if (path === EN_ROOT) return ROOT;
  if (path.startsWith(EN_ROOT + "/")) return ROOT + path.slice(EN_ROOT.length);
  return null;
}

export function enPathFromHe(path: string): string | null {
  if (!isEnglishCoreHePath(path)) return null;
  if (path === ROOT) return EN_ROOT;
  return EN_PREFIX + path;
}

export function englishCoreEnPaths(): string[] {
  return englishCoreHePaths().map(path => enPathFromHe(path)!);
}

/** Map a site path to its language-switch counterpart, or null when none exists. */
export function languageCounterpart(path: string): { he: string; en: string; ru: string } | null {
  const fromEn = hePathFromEn(path);
  if (fromEn && isEnglishCoreHePath(fromEn)) {
    return { he: fromEn, en: enPathFromHe(fromEn)!, ru: "/ru" + fromEn };
  }
  if (path === "/ru/deepsiam" || path.startsWith("/ru/deepsiam/")) {
    const he = path === "/ru/deepsiam" ? "/deepsiam" : "/deepsiam" + path.slice("/ru/deepsiam".length);
    if (isEnglishCoreHePath(he)) return { he, en: enPathFromHe(he)!, ru: path };
  }
  const en = enPathFromHe(path);
  if (en) return { he: path, en, ru: "/ru" + path };
  return null;
}

export function isEnglishDeepSiamPath(path: string): boolean {
  return path === EN_ROOT || path.startsWith(EN_ROOT + "/");
}

/** English checkout URL for a deepsiam.co.il purchase link. Other checkout hosts stay unchanged. */
export function englishCheckoutUrl(url: string): string {
  return url.replace("https://deepsiam.co.il/he/", "https://deepsiam.co.il/en/");
}

/** Rewrite an internal Deep Siam href for the English site. Equipment stays on the Hebrew store. */
export function englishHref(path: string): string {
  if (!path.startsWith("/deepsiam")) return path;
  if (path === "/deepsiam/equipment" || path.startsWith("/deepsiam/equipment/")) return path;
  if (path === "/deepsiam/promotions/jacobeilat") return "/lodging";
  const en = enPathFromHe(path);
  if (en) return en;
  if (path.startsWith("/deepsiam/")) return EN_PREFIX + path;
  return EN_ROOT;
}

/** English homepage links: use the English page when it exists, otherwise keep the current destination. */
export function englishExistingHref(path: string): string {
  if (path === "/deepsiam/promotions/jacobeilat") return "/lodging";
  return enPathFromHe(path) ?? path;
}
