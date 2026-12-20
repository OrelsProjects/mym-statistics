const SITE_ORIGIN = "https://www.0542444505.com";

/** Bump when favicon, app icons, or share images change so caches fetch the new files. */
export const ASSET_VERSION = "3";

export const OG_WIDTH = 1200;
export const OG_HEIGHT = 630;

export function withAssetVersion(url: string): string {
  if (new RegExp(`[?&]v=${ASSET_VERSION}(?:&|$)`).test(url)) return url;
  return `${url}${url.includes("?") ? "&" : "?"}v=${ASSET_VERSION}`;
}

export type ShareOgImage = {
  url: string;
  width: number;
  height: number;
  alt: string;
  type: "image/jpeg";
};

export function jpegOgImage(pathOrUrl: string, alt: string): ShareOgImage {
  const abs = pathOrUrl.startsWith("http")
    ? pathOrUrl
    : `${SITE_ORIGIN}${pathOrUrl.startsWith("/") ? pathOrUrl : `/${pathOrUrl}`}`;
  return {
    url: withAssetVersion(abs),
    width: OG_WIDTH,
    height: OG_HEIGHT,
    alt,
    type: "image/jpeg",
  };
}

/** Static homepage share image. WhatsApp wants a baseline JPEG, not a generated route. */
export const HOME_OG_PATH = "/og/home-1200x630.jpg";
export const HOME_OG_URL = `${SITE_ORIGIN}${HOME_OG_PATH}`;
export const HOME_OG_ALT = "אילת — צלילה, אטרקציות ולינה";

export const homeOgImage = jpegOgImage(HOME_OG_PATH, HOME_OG_ALT);

export const CATALOG_OG_PATH = "/og/catalog-1200x630.jpg";
export const CATALOG_OG_ALT = "אטרקציות באילת — ים ומדבר";
export const catalogOgImage = jpegOgImage(CATALOG_OG_PATH, CATALOG_OG_ALT);

export const LODGING_OG_PATH = "/og/lodging-1200x630.jpg";
export const lodgingOgImage = jpegOgImage(LODGING_OG_PATH, "לינה באילת");

export const GEAR_OG_PATH = "/og/gear-1200x630.jpg";
export const gearOgImage = jpegOgImage(GEAR_OG_PATH, "ציוד צלילה באילת");

const LOCAL_IMAGE = /\.(webp|png|jpe?g|gif)$/i;

/**
 * WhatsApp needs a baseline JPEG. Local catalog photos stay on this host as
 * `/og/from/<path>.jpg`; already-JPEG share cards keep their own path.
 */
export function shareJpegUrl(src: string | null | undefined, fallbackPath = HOME_OG_PATH): string {
  if (!src) return withAssetVersion(`${SITE_ORIGIN}${fallbackPath}`);
  const abs = src.startsWith("http") ? src : `${SITE_ORIGIN}${src.startsWith("/") ? src : `/${src}`}`;
  let pathname = "";
  try {
    const parsed = new URL(abs);
    if (parsed.origin !== SITE_ORIGIN) return withAssetVersion(`${SITE_ORIGIN}${fallbackPath}`);
    pathname = parsed.pathname;
  } catch {
    return withAssetVersion(`${SITE_ORIGIN}${fallbackPath}`);
  }
  if (pathname.startsWith("/og/") && pathname.endsWith(".jpg")) return withAssetVersion(`${SITE_ORIGIN}${pathname}`);
  if (pathname.startsWith("/ds-og/") && pathname.endsWith(".jpg")) return withAssetVersion(`${SITE_ORIGIN}${pathname}`);
  if (!LOCAL_IMAGE.test(pathname)) return withAssetVersion(`${SITE_ORIGIN}${fallbackPath}`);
  const stem = pathname.replace(LOCAL_IMAGE, "");
  return withAssetVersion(`${SITE_ORIGIN}/og/from${stem}.jpg`);
}

export function shareOgImage(src: string | null | undefined, alt: string, fallbackPath = HOME_OG_PATH): ShareOgImage {
  return jpegOgImage(shareJpegUrl(src, fallbackPath), alt);
}
