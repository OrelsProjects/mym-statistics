import type { MetadataRoute } from "next";
import { allCatalogPaths } from "@/app/(content)/sochnim/catalog";
import { removedItemIds } from "@/lib/removedCatalogItems.server";
import { PRODUCTS } from "@/app/(content)/sochnim/catalog";
import { SITE_ORIGIN, agentsCanonical } from "@/lib/agentsSeo";

/** Every public agents-catalog URL (home, categories, products, info pages) on the /c/<token> canonical host. */
export const revalidate = 3600;

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const removed = await removedItemIds();
  const removedPaths = new Set(PRODUCTS.filter(p => removed.has(p.id)).map(p => p.path));
  // lastmod = the deploy that last changed the catalog content (set at build in next.config.mjs)
  const lastModified = new Date(process.env.SITE_BUILD_TIME || Date.now());
  const slugs = Array.from(new Set(allCatalogPaths()))
    .filter(p => !removedPaths.has(p))
    .map(p => p.split("/").filter(Boolean).slice(1));
  const home: MetadataRoute.Sitemap[number] = { url: agentsCanonical(), lastModified, changeFrequency: "weekly", priority: 1 };
  const pages: MetadataRoute.Sitemap = slugs.map(s => ({
    url: agentsCanonical(s),
    lastModified,
    changeFrequency: "monthly",
    priority: s.length === 1 ? 0.8 : 0.6,
  }));
  return [home, ...pages].filter(e => e.url.startsWith(SITE_ORIGIN));
}
