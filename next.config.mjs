import { readFileSync } from "fs";

const deeptoursRedirects = JSON.parse(readFileSync(new URL("./src/app/(content)/sochnim/data/redirects.json", import.meta.url), "utf8"));

/** @type {import('next').NextConfig} */
const nextConfig = {
  // the separate /deeptours section was merged into /sochnim (Itzik, 1.12.2026)
  // /activity (פעילות) was removed; the calendar replaces it (Itzik, 1.12.2026)
  async redirects() {
    return [{ source: "/activity", destination: "/calendar", permanent: false }, ...deeptoursRedirects];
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
