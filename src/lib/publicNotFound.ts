import { CONSUMER_PRICES_PATH, allCatalogPaths } from "@/app/(content)/sochnim/catalog";
import { LODGING_APARTMENT_SLUGS } from "@/lib/lodgingApartments";

const ATTRACTION_PATHS = new Set(
  allCatalogPaths().map(path => (path === "/sochnim" ? "/eilat-attractions" : `/eilat-attractions${path.slice("/sochnim".length)}`)),
);
ATTRACTION_PATHS.add("/eilat-attractions/package");
ATTRACTION_PATHS.add("/eilat-attractions/consumer-prices");

const LODGING_SLUGS = new Set(LODGING_APARTMENT_SLUGS);

function html404(input: { title: string; description: string; heading: string; body: string; href: string; link: string; siteName: string }) {
  return `<!DOCTYPE html>
<html lang="he" dir="rtl">
<head>
  <meta charset="utf-8"/>
  <meta name="viewport" content="width=device-width, initial-scale=1"/>
  <title>${input.title}</title>
  <meta name="description" content="${input.description}"/>
  <meta name="robots" content="noindex, follow"/>
  <meta property="og:title" content="${input.title}"/>
  <meta property="og:description" content="${input.description}"/>
  <meta property="og:site_name" content="${input.siteName}"/>
  <meta property="og:locale" content="he_IL"/>
  <meta property="og:type" content="website"/>
</head>
<body style="margin:0;font-family:Heebo,Arial,sans-serif;background:#fbf6f1;color:#7c2d12">
  <main style="min-height:60dvh;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:12px;padding:24px;text-align:center">
    <h1 style="margin:0;font-size:1.5rem">${input.heading}</h1>
    <p style="margin:0;color:#64748B">${input.body}</p>
    <a href="${input.href}" style="font-weight:800;color:#c2410c">${input.link}</a>
  </main>
</body>
</html>`;
}

export function attractionsNotFoundHtml() {
  return html404({
    title: "העמוד לא נמצא | אטרקציות באילת",
    description: "העמוד המבוקש לא נמצא באטרקציות באילת. אפשר לחזור לקטלוג האטרקציות ולבחור פעילות.",
    heading: "העמוד לא נמצא",
    body: "הכתובת הזו לא קיימת באטרקציות באילת.",
    href: "/eilat-attractions",
    link: "חזרה לאטרקציות באילת",
    siteName: "אטרקציות באילת",
  });
}

export function lodgingNotFoundHtml() {
  return html404({
    title: "העמוד לא נמצא | לינה באילת",
    description: "העמוד המבוקש לא נמצא באתר לינה באילת. אפשר לחזור לרשימת יחידות האירוח והדירות.",
    heading: "העמוד לא נמצא",
    body: "הכתובת הזו לא קיימת באתר לינה באילת.",
    href: "/lodging",
    link: "חזרה ללינה באילת",
    siteName: "לינה באילת",
  });
}

export function isUnknownAttractionsPath(pathname: string) {
  const path = pathname.length > 1 && pathname.endsWith("/") ? pathname.slice(0, -1) : pathname;
  if (path === "/eilat-attractions") return false;
  if (!path.startsWith("/eilat-attractions/")) return false;
  return !ATTRACTION_PATHS.has(path);
}

export function isUnknownLodgingPath(pathname: string) {
  const path = pathname.length > 1 && pathname.endsWith("/") ? pathname.slice(0, -1) : pathname;
  if (path === "/lodging") return false;
  if (!path.startsWith("/lodging/")) return false;
  const slug = path.slice("/lodging/".length);
  return !slug.includes("/") && !LODGING_SLUGS.has(slug);
}
