import { ROOT } from "@/app/(content)/deepsiam/catalog";
import { englishCoreHePaths, isEnglishCoreHePath } from "@/lib/deepsiamEnPaths";

export const RU_PREFIX = "/ru";
export const RU_ROOT = "/ru/deepsiam";

/** Same 131 Hebrew core paths that already have English counterparts. */
export function russianCoreHePaths(): string[] {
  return englishCoreHePaths();
}

export function isRussianCoreHePath(path: string): boolean {
  return isEnglishCoreHePath(path);
}

export function hePathFromRu(path: string): string | null {
  if (path === RU_ROOT) return ROOT;
  if (path.startsWith(RU_ROOT + "/")) return ROOT + path.slice(RU_ROOT.length);
  return null;
}

export function ruPathFromHe(path: string): string | null {
  if (!isRussianCoreHePath(path)) return null;
  if (path === ROOT) return RU_ROOT;
  return RU_PREFIX + path;
}

export function russianCoreRuPaths(): string[] {
  return russianCoreHePaths().map(path => ruPathFromHe(path)!);
}

export function isRussianDeepSiamPath(path: string): boolean {
  return path === RU_ROOT || path.startsWith(RU_ROOT + "/");
}

/**
 * Russian pages send deepsiam.co.il checkout to the English store.
 * deepsiam.co.il has no Russian version (`/ru/` is HTTP 404).
 */
export function russianCheckoutUrl(url: string): string {
  return url.replace("https://deepsiam.co.il/he/", "https://deepsiam.co.il/en/");
}

/** Russian homepage links: use the Russian page when it exists, otherwise keep the current destination. */
export function russianExistingHref(path: string): string {
  if (path === "/deepsiam/promotions/jacobeilat") return "/lodging";
  return ruPathFromHe(path) ?? path;
}

/** Rewrite an internal Deep Siam href for the Russian site. Equipment stays on the Hebrew store. */
export function russianHref(path: string): string {
  if (!path.startsWith("/deepsiam")) return path;
  if (path === "/deepsiam/equipment" || path.startsWith("/deepsiam/equipment/")) return path;
  if (path === "/deepsiam/promotions/jacobeilat") return "/lodging";
  const ru = ruPathFromHe(path);
  if (ru) return ru;
  if (path.startsWith("/deepsiam/")) return RU_PREFIX + path;
  return RU_ROOT;
}
