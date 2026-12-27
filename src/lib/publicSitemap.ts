import { PRODUCTS, getCategory, getInfoByPath, getProductByPath, indexableCatalogPaths } from "@/app/(content)/sochnim/catalog";
import { removedItemIds } from "@/lib/removedCatalogItems.server";
import { getCategory as dsCategory, getProductByPath as dsProduct, indexableDivingPaths, indexableLodgingPaths, productsOf } from "@/app/(content)/deepsiam/catalog";
import { SITE_ORIGIN, agentsCanonical, deepsiamCanonical } from "@/lib/agentsSeo";
import { englishCoreHePaths, enPathFromHe } from "@/lib/deepsiamEnPaths";
import { ruPathFromHe } from "@/lib/deepsiamRuPaths";
import { LODGING_PATH, extraPrivateStays, lodgingCoverImages } from "@/lib/lodgingSite";
import { GEAR_GROUPS, GEAR_PATH, gearCoverImages, groupImage, groupPath } from "@/lib/gearSite";

/**
 * Public sitemap rows. Next 14.2 MetadataRoute.Sitemap has no `images` field, so this is rendered
 * by src/app/sitemap.xml/route.ts with the image sitemap namespace.
 */
export type SitemapEntry = {
  url: string;
  lastModified: Date;
  changeFrequency: "weekly" | "monthly";
  priority: number;
  images?: string[];
};

/** Phase 2 copy: section texts, for-agents, consumer prices, lodging, and renamed PricelistItem URLs. */
const PHASE2 = new Date("2026-12-13T12:00:00.000Z");
/** Deep Siam catalog, SEO, lodging JSON-LD and gear pages updated on 24.12.2026 (PRs #28, #29 and this pass). */
const DEEPSIAM_SEO = new Date("2026-12-24T12:00:00.000Z");
/** Eilat lodging SEO copy, apartment pages, addresses and sitemap entries. */
const LODGING_SEO = new Date("2026-12-24T12:00:00.000Z");
/** Attractions copy, titles, alts and consumer-price wording refreshed. */
const ATTRACTIONS_COPY = new Date("2026-12-24T12:00:00.000Z");

function abs(src: string): string {
  return src.startsWith("http") ? src : `${SITE_ORIGIN}${src.startsWith("/") ? src : `/${src}`}`;
}

function imagesOf(urls: (string | null | undefined)[]): string[] | undefined {
  const out: string[] = [];
  for (const url of urls) {
    if (!url || out.length >= 3) continue;
    const full = abs(url);
    if (!out.includes(full)) out.push(full);
  }
  return out.length ? out : undefined;
}

function entry(url: string, lastModified: Date, priority: number, images?: string[]): SitemapEntry {
  const row: SitemapEntry = {
    url,
    lastModified,
    changeFrequency: priority >= 0.8 ? "weekly" : "monthly",
    priority,
  };
  if (images?.length) row.images = images;
  return row;
}

export async function buildSitemap(): Promise<SitemapEntry[]> {
  const removed = await removedItemIds();
  const removedPaths = new Set(PRODUCTS.filter(p => removed.has(p.id)).map(p => p.path));
  const pages: SitemapEntry[] = [];

  pages.push(entry(`${SITE_ORIGIN}/`, PHASE2, 1, imagesOf(["/sochnim/header-desert-sea.webp"])));
  pages.push(entry(agentsCanonical(), ATTRACTIONS_COPY, 1, imagesOf(["/sochnim/header-desert-sea.webp"])));

  for (const catalogPath of Array.from(new Set(indexableCatalogPaths()))) {
    if (removedPaths.has(catalogPath) || catalogPath === "/sochnim/accommodation-in-eilat") continue;
    const slug = catalogPath.split("/").filter(Boolean).slice(1);
    const product = getProductByPath(catalogPath);
    const info = getInfoByPath(catalogPath);
    const category = getCategory(catalogPath);
    const lastModified = ATTRACTIONS_COPY;
    const priority = slug.length <= 1 ? 0.8 : 0.6;
    const images = product
      ? imagesOf([product.thumb, ...product.images])
      : info
        ? imagesOf(info.images)
        : category
          ? imagesOf([category.banner ?? null])
          : undefined;
    pages.push(entry(agentsCanonical(slug), lastModified, catalogPath === "/sochnim" ? 1 : priority, images));
  }

  const insurance = dsCategory("/deepsiam/insurance");
  if (insurance) {
    const insurancePaths = [insurance.path, ...productsOf(insurance).map(p => p.path)];
    insurancePaths.forEach((insurancePath, i) => {
      const product = dsProduct(insurancePath);
      pages.push(entry(
        deepsiamCanonical(insurancePath),
        DEEPSIAM_SEO,
        i === 0 ? 0.7 : 0.6,
        product ? imagesOf([product.thumb, ...product.images]) : undefined,
      ));
    });
  }

  const redirectedLodging = new Set([
    "/deepsiam/promotions/jacobeilat",
  ]);
  pages.push(entry(`${SITE_ORIGIN}${LODGING_PATH}`, LODGING_SEO, 0.9, imagesOf(lodgingCoverImages())));
  for (const stay of extraPrivateStays()) {
    pages.push(entry(`${SITE_ORIGIN}${stay.detailHref}`, LODGING_SEO, 0.7, imagesOf(stay.images)));
  }
  // ציוד צלילה: the category page and one page per equipment group.
  pages.push(entry(`${SITE_ORIGIN}${GEAR_PATH}`, DEEPSIAM_SEO, 0.9, imagesOf(gearCoverImages())));
  for (const group of GEAR_GROUPS) {
    pages.push(entry(`${SITE_ORIGIN}${groupPath(group)}`, DEEPSIAM_SEO, 0.7, imagesOf([groupImage(group)])));
  }

  for (const lodgingPath of indexableLodgingPaths()) {
    if (redirectedLodging.has(lodgingPath)) continue;
    const product = dsProduct(lodgingPath);
    const category = dsCategory(lodgingPath);
    const images = product
      ? imagesOf([product.thumb, ...product.images])
      : imagesOf(category?.subs?.map(s => s.banner) ?? []);
    const priority = lodgingPath === "/deepsiam/promotions" ? 0.8 : product ? 0.6 : 0.7;
    pages.push(entry(deepsiamCanonical(lodgingPath), LODGING_SEO, priority, images));
  }

  // /deepsiam/lodging-booking is noindex, so it is not listed in the sitemap.

  // Public diving pages opened to Google (Itzik, 16.12.2026).
  for (const divingPath of indexableDivingPaths()) {
    const product = dsProduct(divingPath);
    const category = dsCategory(divingPath);
    const images = product
      ? imagesOf([product.thumb, ...product.images])
      : category
        ? imagesOf([category.subs?.find(sub => sub.banner)?.banner ?? null])
        : undefined;
    const depth = divingPath.split("/").filter(Boolean).length;
    pages.push(entry(deepsiamCanonical(divingPath), DEEPSIAM_SEO, divingPath === "/deepsiam" ? 0.9 : product ? 0.6 : depth <= 3 ? 0.8 : 0.7, images));
  }

  const EN_SEO = new Date("2026-12-27T12:00:00.000Z");
  for (const hePath of englishCoreHePaths()) {
    const enPath = enPathFromHe(hePath);
    if (!enPath) continue;
    const product = dsProduct(hePath);
    const category = dsCategory(hePath);
    const images = product
      ? imagesOf([product.thumb, ...product.images])
      : category
        ? imagesOf([category.subs?.find(sub => sub.banner)?.banner ?? null])
        : undefined;
    const depth = enPath.split("/").filter(Boolean).length;
    pages.push(entry(deepsiamCanonical(enPath), EN_SEO, hePath === "/deepsiam" ? 0.9 : product ? 0.6 : depth <= 4 ? 0.8 : 0.7, images));
  }

  const RU_SEO = new Date("2026-12-27T12:00:00.000Z");
  for (const hePath of englishCoreHePaths()) {
    const ruPath = ruPathFromHe(hePath);
    if (!ruPath) continue;
    const product = dsProduct(hePath);
    const category = dsCategory(hePath);
    const images = product
      ? imagesOf([product.thumb, ...product.images])
      : category
        ? imagesOf([category.subs?.find(sub => sub.banner)?.banner ?? null])
        : undefined;
    const depth = ruPath.split("/").filter(Boolean).length;
    pages.push(entry(deepsiamCanonical(ruPath), RU_SEO, hePath === "/deepsiam" ? 0.9 : product ? 0.6 : depth <= 4 ? 0.8 : 0.7, images));
  }

  return pages.filter(e => e.url.startsWith(SITE_ORIGIN));
}
