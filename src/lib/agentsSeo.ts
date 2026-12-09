import { CATALOG_SHARE_TOKEN, getInfoByPath, getProductByPath } from "@/app/(content)/sochnim/catalog";

/** Public origin of the agents site. Canonicals, sitemap and og:image use absolute URLs on this host. */
export const SITE_ORIGIN = "https://www.0542444505.com";

/** Canonical URL of a Deep Siam page on this host. Insurance pages use this as their only indexable address. */
export const deepsiamCanonical = (path: string) => `${SITE_ORIGIN}${path.startsWith("/") ? path : `/${path}`}`;

/** Canonical (indexable) URL of an agents-catalog page: /c/<token>[/slug...]. `slug` is the part after the token. */
export const agentsCanonical = (slug?: string[]) =>
  `${SITE_ORIGIN}/c/${CATALOG_SHARE_TOKEN}${slug && slug.length ? "/" + slug.join("/") : ""}`;

/** The builder route (/package) duplicates the home page, so it is kept out of Google. */
export const isPackageSlug = (slug?: string[]) => !!slug && slug.length === 1 && slug[0] === "package";

const absolute = (src: string) => (src.startsWith("http") ? src : `${SITE_ORIGIN}${src}`);

/** Share image for a catalog page: the product or info photo, else the site header photo. */
export function agentsOgImage(slug?: string[]): string {
  const path = slug && slug.length ? "/sochnim/" + slug.join("/") : "";
  const img = path ? getProductByPath(path)?.thumb ?? getInfoByPath(path)?.images?.[0] ?? null : null;
  return absolute(img ?? "/sochnim/header-desert-sea.webp");
}
