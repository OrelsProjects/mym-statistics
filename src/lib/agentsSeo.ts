import { getInfoByPath, getProductByPath } from "@/app/(content)/sochnim/catalog";
import { CATALOG_OG_ALT, CATALOG_OG_PATH, shareOgImage, type ShareOgImage } from "@/lib/defaultOg";

/** Public origin of the agents site. Canonicals, sitemap and og:image use absolute URLs on this host. */
export const SITE_ORIGIN = "https://www.0542444505.com";

/** Canonical URL of a Deep Siam page on this host. Insurance pages use this as their only indexable address. */
export const deepsiamCanonical = (path: string) => `${SITE_ORIGIN}${path.startsWith("/") ? path : `/${path}`}`;

/** Public attractions base path. Canonicals, sitemap, and share links use this instead of /c/<token>. */
export const ATTRACTIONS_PUBLIC_PATH = "/eilat-attractions";

const LODGING_PUBLIC = `${SITE_ORIGIN}/lodging`;
const LODGING_SLUGS = new Set([
  "accommodation-in-eilat",
  "couples-studio-rakefet",
  "garden-suite",
  "agas-suite-eilat",
  "sea-view-family-suite",
]);

/** Canonical (indexable) URL of an attractions page: /eilat-attractions[/slug...], or /lodging for lodging. */
export const agentsCanonical = (slug?: string[]) => {
  if (slug?.[0] === "accommodation-in-eilat" || (slug?.length === 1 && LODGING_SLUGS.has(slug[0]))) {
    return LODGING_PUBLIC;
  }
  return `${SITE_ORIGIN}${ATTRACTIONS_PUBLIC_PATH}${slug && slug.length ? "/" + slug.join("/") : ""}`;
};

/** The builder route (/package) duplicates the home page, so it is kept out of Google. */
export const isPackageSlug = (slug?: string[]) => !!slug && slug.length === 1 && slug[0] === "package";

/** Share image for a catalog page: a baseline 1200×630 JPEG of the product photo, else the catalog card. */
export function agentsOgImage(slug?: string[]): ShareOgImage {
  const path = slug && slug.length ? "/sochnim/" + slug.join("/") : "";
  const img = path ? getProductByPath(path)?.thumb ?? getInfoByPath(path)?.images?.[0] ?? null : null;
  return shareOgImage(img, img ? "אטרקציות באילת" : CATALOG_OG_ALT, CATALOG_OG_PATH);
}
