import { isEnglishDeepSiamPath } from "@/lib/deepsiamEnPaths";

export type ChatLocale = "he" | "en";

/** English Deep Siam pages are the only public English mode that uses this chat. */
export function chatLocaleFromPath(pathname: string | null | undefined): ChatLocale {
  if (!pathname) return "he";
  const path = pathname.length > 1 ? pathname.replace(/\/+$/, "") : pathname;
  return isEnglishDeepSiamPath(path) ? "en" : "he";
}

export function parseChatLocale(value: unknown): ChatLocale {
  return value === "en" ? "en" : "he";
}
