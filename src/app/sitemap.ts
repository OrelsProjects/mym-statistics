import type { MetadataRoute } from "next";
import { allCatalogPaths } from "@/app/(content)/sochnim/catalog";
import { removedItemIds } from "@/lib/removedCatalogItems.server";
import { PRODUCTS } from "@/app/(content)/sochnim/catalog";
import { productsOf, getCategory } from "@/app/(content)/deepsiam/catalog";
import { SITE_ORIGIN, agentsCanonical, deepsiamCanonical } from "@/lib/agentsSeo";

/** Public site root, then every public agents-catalog URL (home, categories, products, info pages) and the indexable Deep Siam insurance pages. */
export const revalidate = 3600;

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const removed = await removedItemIds();
  const removedPaths = new Set(PRODUCTS.filter(p => removed.has(p.id)).map(p => p.path));
  // lastmod = the deploy that last changed the catalog content (set at build in next.config.mjs)
  const lastModified = new Date(process.env.SITE_BUILD_TIME || Date.now());
  const slugs = Array.from(new Set(allCatalogPaths()))
    .filter(p => !removedPaths.has(p))
    .map(p => p.split("/").filter(Boolean).slice(1));
  const siteRoot: MetadataRoute.Sitemap[number] = { url: `${SITE_ORIGIN}/`, lastModified, changeFrequency: "weekly", priority: 1 };
  const home: MetadataRoute.Sitemap[number] = { url: agentsCanonical(), lastModified, changeFrequency: "weekly", priority: 1 };
  const pages: MetadataRoute.Sitemap = slugs.map(s => ({
    url: agentsCanonical(s),
    lastModified,
    changeFrequency: "monthly",
    priority: s.length === 1 ? 0.8 : 0.6,
  }));
  const insurance = getCategory("/deepsiam/insurance");
  const insurancePages: MetadataRoute.Sitemap = insurance
    ? [insurance.path, ...productsOf(insurance).map(p => p.path)].map((path, i) => ({
        url: deepsiamCanonical(path),
        lastModified,
        changeFrequency: i === 0 ? "weekly" : "monthly",
        priority: i === 0 ? 0.7 : 0.6,
      }))
    : [];
  return [siteRoot, home, ...pages, ...insurancePages].filter(e => e.url.startsWith(SITE_ORIGIN));
}
