import phase3Redirects from "@/app/(content)/sochnim/data/phase3-redirects.json";

type Phase3Redirect = { source: string; destination: string; statusCode: number };

const EXACT = new Map<string, string>();
const WILDCARDS: { prefix: string; destination: string }[] = [];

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

for (const row of phase3Redirects as Phase3Redirect[]) {
  if (row.source.endsWith("/:path*")) {
    WILDCARDS.push({
      prefix: row.source.slice(0, -"/:path*".length),
      destination: row.destination,
    });
    continue;
  }
  EXACT.set(normalizePath(row.source), row.destination);
}

/** Final 301 destination for a legacy attractions URL, or null when the path is already canonical. */
export function phase3Destination(pathname: string): string | null {
  const path = normalizePath(pathname);
  const exact = EXACT.get(path);
  if (exact) return exact;
  for (const rule of WILDCARDS) {
    if (path === rule.prefix) {
      return rule.destination.replace(/\/:path\*$/, "") || "/";
    }
    if (path.startsWith(`${rule.prefix}/`)) {
      const rest = path.slice(rule.prefix.length + 1);
      return rule.destination.includes(":path*")
        ? rule.destination.replace(":path*", rest)
        : rule.destination;
    }
  }
  return null;
}

export function phase3RedirectCount(): number {
  return EXACT.size + WILDCARDS.length;
}
