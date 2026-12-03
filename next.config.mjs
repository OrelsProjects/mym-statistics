import { readFileSync } from "fs";

const deeptoursRedirects = JSON.parse(readFileSync(new URL("./src/app/(content)/sochnim/data/redirects.json", import.meta.url), "utf8"));

/** @type {import('next').NextConfig} */
const nextConfig = {
  // the separate /deeptours section was merged into /sochnim (Itzik, 1.12.2026)
  async redirects() {
    return [
      // Public front door: the agents' catalog only (no choice page, no Deep Siam).
      { source: "/", destination: `/c/uiMqxpklD6CyuyT6Hw6FAi_4`, permanent: false },
      ...deeptoursRedirects,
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
