import type { MetadataRoute } from "next";
import { CATALOG_SHARE_TOKEN } from "@/app/(content)/sochnim/catalog";
import { SITE_ORIGIN } from "@/lib/agentsSeo";

/**
 * The public homepage (/) and the agents catalog are open to Google: /c/<agents token> (categories, products, info pages) and its iPad twin.
 * Everything private stays disallowed: price lists, quote/package/share pages, agent area, login, staff screens, /api,
 * Deep Siam (/deepsiam and every other /c/<token>). Google uses the longest matching rule, so the agents token wins over "/c/".
 * Catalog images under /sochnim/img etc. stay allowed even though "/sochnim" (logged-in agents area) is disallowed.
 */
export default function robots(): MetadataRoute.Robots {
  return {
    rules: [
      {
        userAgent: "*",
        allow: [
          "/",
          "/images/",
          "/favicon-360.svg",
          "/favicon-360.png",
          `/c/${CATALOG_SHARE_TOKEN}`,
          `/ipad/${CATALOG_SHARE_TOKEN}`,
          "/sochnim/img/",
          "/sochnim/dt-img/",
          "/sochnim/routes-img/",
          "/sochnim/logo.svg",
          "/sochnim/header-desert-sea.webp",
          "/sochnim/deep-tours-logo",
          "/ds-og/",
          "/deepsiam/insurance",
        ],
        disallow: [
          "/api/",
          "/c/",
          "/deepsiam",
          "/sochnim",
          "/prices",
          "/p/",
          "/k/",
          "/s/",
          "/agent",
          "/login",
          "/register",
          "/diary",
          "/messages",
          "/statistics",
          "/package-quotes",
          "/catalog-prices",
          "/settings",
          "/activity",
          "/calendar",
          "/folders",
        ],
      },
    ],
    sitemap: `${SITE_ORIGIN}/sitemap.xml`,
  };
}
