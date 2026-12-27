import type { MetadataRoute } from "next";
import { CATALOG_SHARE_TOKEN } from "@/app/(content)/sochnim/catalog";
import { SITE_ORIGIN } from "@/lib/agentsSeo";

/**
 * The public homepage (/) and the agents catalog are open to Google: /c/<agents token> (categories, products, info pages) and its iPad twin.
 * Deep Siam lodging (/deepsiam/promotions), diving insurance and the public diving pages are open. Google uses the longest matching rule,
 * so those Allow lines win over Disallow: /deepsiam, and the club-lodging Disallow wins over the promotions Allow.
 * Everything else stays disallowed: price lists, quotes, agent area, login, staff screens, /api, other /deepsiam pages,
 * and every other /c/<token>. Catalog images under /sochnim/img etc. stay allowed even though "/sochnim" is disallowed.
 */
export default function robots(): MetadataRoute.Robots {
  return {
    rules: [
      {
        userAgent: "*",
        allow: [
          "/",
          "/images/",
          "/favicon.ico",
          "/favicon.svg",
          "/favicon-360.svg",
          "/favicon-360.png",
          "/apple-touch-icon.png",
          "/icons/",
          "/og/",
          "/manifest.webmanifest",
          "/eilat-attractions",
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
          "/deepsiam/promotions",
          "/lodging",
          "/diving-equipment",
          // Public diving pages (Itzik, 16.12.2026). Consumer-club offers stay closed under Disallow: /deepsiam.
          "/deepsiam$",
          "/deepsiam/diving-school",
          "/deepsiam/scuba-diving",
          "/deepsiam/equipment",
          "/deepsiam/img/",
          "/en/deepsiam",
          "/en/deepsiam/",
          "/ru/deepsiam",
          "/ru/deepsiam/",
        ],
        disallow: [
          "/api/",
          "/c/",
          "/deepsiam",
          // Club lodging (מיטל איזנברג). Longer than Allow: /deepsiam/promotions, so it stays closed.
          "/deepsiam/promotions/jacobeilat/PricelistItem19244169342839",
          "/deepsiam/promotions/jacobeilat/lynh-mytl-ayznbrg",
          "/deepsiam/promotions/Accommodation-in-Eilat",
          // Old shop items: duplicate source text, kept out of Google.
          "/deepsiam/equipment/old_shop_stuff",
          "/sochnim",
          "/prices",
          "/quotes",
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
