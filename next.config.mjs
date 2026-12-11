import { readFileSync } from "fs";

const deeptoursRedirects = JSON.parse(readFileSync(new URL("./src/app/(content)/sochnim/data/redirects.json", import.meta.url), "utf8"));

/** @type {import('next').NextConfig} */
const nextConfig = {
  // sitemap lastmod = the deploy that last changed the catalog content
  env: { SITE_BUILD_TIME: new Date().toISOString() },
  // the separate /deeptours section was merged into /sochnim (Itzik, 1.12.2026)
  async redirects() {
    const workshops = "/sochnim/workshops";
    const publicWorkshops = "/c/uiMqxpklD6CyuyT6Hw6FAi_4/workshops";
    // Exact subcategory roots only — do not use a wildcard, so product pages
    // under these paths keep working.
    const retiredWorkshopSubs = [
      "/workshopfree-diving",
      "/WorkshopsBoutique",
    ];
    // Old insurance product slugs (the source site's idive ids) go to the one public address.
    const insuranceSlugs = [
      ["idive-1533", "shnati-425-yamim"],
      ["idive-1560", "le-yomayim"],
      ["idive-1562", "harhava-mi-yomayim"],
      ["idive-1531", "le-hamisha-yamim"],
      ["idive-1532", "harhava-mi-hamisha-yamim"],
    ];
    const insuranceBases = [
      "/deepsiam",
      "/c/Fw0rQxPXCGyD0LJofRKE1a_f",
      "/c/Ms6pVsiBslQqajdddDU0",
    ];
    const insuranceRedirects = insuranceBases.flatMap(base =>
      insuranceSlugs.map(([from, to]) => ({
        source: `${base}/insurance/${from}`,
        destination: `${base}/insurance/${to}`,
        permanent: true,
      })),
    );
    return [
      ...insuranceRedirects,
      { source: "/ipad", destination: "/ipad/uiMqxpklD6CyuyT6Hw6FAi_4", permanent: false },
      { source: "/ipad/", destination: "/ipad/uiMqxpklD6CyuyT6Hw6FAi_4", permanent: false },
      // `/` is handled in src/app/page.tsx so staff reach the admin home and
      // everyone else still lands on the agents catalog. Do not put a static
      // `/` redirect here — it would be cached and ignore the session cookie.
      ...retiredWorkshopSubs.flatMap(sub => [
        { source: `${workshops}${sub}`, destination: workshops, permanent: false },
        { source: `${publicWorkshops}${sub}`, destination: publicWorkshops, permanent: false },
      ]),
      ...deeptoursRedirects,
      // Deep Siam lodging cleanup (Itzik, 10.12.2026; see deepsiam/data/catalog-edits.json):
      // לינה משותפת was removed and its kept item moved to לינת צוללים.
      { source: "/deepsiam/promotions/Accommodation-in-Eilat/PricelistItem19244169342839", destination: "/deepsiam/promotions/jacobeilat/PricelistItem19244169342839", permanent: false },
      { source: "/deepsiam/promotions/Accommodation-in-Eilat/:rest*", destination: "/deepsiam/promotions/jacobeilat", permanent: false },
      { source: "/deepsiam/promotions/jacobeilat/students-lodging", destination: "/deepsiam/promotions/jacobeilat", permanent: false },
    ];
  },
  async headers() {
    // Private screens and price/quote pages: never indexable, whatever the page itself says (also covers pages without a robots meta).
    // Deep Siam (/deepsiam, other /c/<token>) is intentionally not listed here.
    const noindex = [{ key: "X-Robots-Tag", value: "noindex, nofollow" }];
    const privateSources = [
      "/api/:path*", "/prices", "/prices/:path*", "/login", "/register/:path*", "/agent", "/agent/:path*", "/diary", "/diary/:path*",
      "/messages", "/messages/:path*", "/messages-access", "/messages-access/:path*", "/statistics", "/statistics/:path*",
      "/package-quotes", "/package-quotes/:path*", "/quotes", "/quotes/:path*", "/agent-codes", "/agent-codes/:path*", "/catalog-prices", "/catalog-prices/:path*",
      "/settings", "/settings/:path*", "/activity", "/activity/:path*", "/calendar", "/calendar/:path*", "/folders", "/folders/:path*",
      // logged-in agents area; the catalog images under /sochnim/img etc. stay indexable
      "/sochnim", "/sochnim/:path((?!img/|dt-img/|routes-img/|logo|header-desert-sea|deep-tours-logo).*)",
    ];
    return [
      ...privateSources.map(source => ({ source, headers: noindex })),
      {
        source: "/",
        headers: [
          { key: "Cache-Control", value: "private, no-store, no-cache, max-age=0, must-revalidate" },
          { key: "CDN-Cache-Control", value: "private, no-store" },
          { key: "Vercel-CDN-Cache-Control", value: "private, no-store" },
          { key: "Vary", value: "Cookie" },
        ],
      },
    ];
  },
  images: {
    unoptimized: true, // So NextJS doesn't cache images and bill you for it
    remotePatterns: [
      {
        protocol: "https",
        hostname: "storage.googleapis.com",
      },
      {
        protocol: "https",
        hostname: "lh3.googleusercontent.com",
      },
    ],
  },
};

export default nextConfig;
