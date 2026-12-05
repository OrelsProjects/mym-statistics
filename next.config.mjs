import { readFileSync } from "fs";

const deeptoursRedirects = JSON.parse(readFileSync(new URL("./src/app/(content)/sochnim/data/redirects.json", import.meta.url), "utf8"));

/** @type {import('next').NextConfig} */
const nextConfig = {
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
    return [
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
    ];
  },
  async headers() {
    return [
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
