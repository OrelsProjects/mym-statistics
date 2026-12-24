import readableSlugs from "@/app/(content)/deepsiam/data/readable-slugs.json";

const MAP = new Map<string, string>(Object.entries(readableSlugs as Record<string, string>));
const CATALOG_COPY = /^\/c\/([^/]+)(\/.*)$/;

function normalizePath(pathname: string): string {
  let path = pathname || "/";
  try {
    path = decodeURIComponent(path);
  } catch {
    // Keep the raw path when it is not valid URI encoding.
  }
  if (path.length > 1 && path.endsWith("/")) path = path.slice(0, -1);
  return path;
}

/** Single-hop 301 destination for a renamed Deep Siam product URL, or null when the path is already canonical. */
export function deepsiamSlugDestination(pathname: string): string | null {
  const path = normalizePath(pathname);
  const direct = MAP.get(path);
  if (direct) return direct;
  const copy = path.match(CATALOG_COPY);
  if (copy) {
    const dest = MAP.get(`/deepsiam${copy[2]}`);
    if (dest) return `/c/${copy[1]}${dest.slice("/deepsiam".length)}`;
  }
  return null;
}

export function deepsiamSlugRedirectCount(): number {
  return MAP.size;
}
