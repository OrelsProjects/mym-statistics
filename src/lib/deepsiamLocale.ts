import { deepsiamCanonical } from "@/lib/agentsSeo";
import { enPathFromHe, hePathFromEn, isEnglishDeepSiamPath, isEnglishCoreHePath } from "@/lib/deepsiamEnPaths";
import { hePathFromRu, isRussianDeepSiamPath, ruPathFromHe } from "@/lib/deepsiamRuPaths";

export type DeepSiamLocale = "he" | "en" | "ru";

export function deepSiamLocaleOf(path: string | null | undefined): DeepSiamLocale {
  if (!path) return "he";
  if (isEnglishDeepSiamPath(path)) return "en";
  if (isRussianDeepSiamPath(path)) return "ru";
  return "he";
}

export function isPublicDeepSiamPath(path: string | null | undefined): boolean {
  if (!path) return false;
  return path === "/deepsiam" || path.startsWith("/deepsiam/") || isEnglishDeepSiamPath(path) || isRussianDeepSiamPath(path);
}

/** Hebrew core path for a Hebrew, English, or Russian Deep Siam URL. */
export function heCorePathOf(path: string): string | null {
  const fromEn = hePathFromEn(path);
  if (fromEn && isEnglishCoreHePath(fromEn)) return fromEn;
  const fromRu = hePathFromRu(path);
  if (fromRu && isEnglishCoreHePath(fromRu)) return fromRu;
  if (isEnglishCoreHePath(path)) return path;
  return null;
}

export function languageTrio(path: string): { he: string; en: string; ru: string } | null {
  const he = heCorePathOf(path);
  if (!he) return null;
  const en = enPathFromHe(he);
  const ru = ruPathFromHe(he);
  if (!en || !ru) return null;
  return { he, en, ru };
}

export function coreHreflang(hePath: string): { he: string; en: string; ru: string; "x-default": string } | null {
  const trio = languageTrio(hePath);
  if (!trio) return null;
  const he = deepsiamCanonical(trio.he);
  return {
    he,
    en: deepsiamCanonical(trio.en),
    ru: deepsiamCanonical(trio.ru),
    "x-default": he,
  };
}
