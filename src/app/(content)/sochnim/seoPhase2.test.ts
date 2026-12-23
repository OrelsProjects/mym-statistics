import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { describe, it } from "node:test";
import {
  CATALOG,
  CATALOG_SHARE_TOKEN,
  INFO,
  PRODUCTS,
  allCatalogPaths,
  crumbs,
  getCategory,
  getProductByPath,
  getProductByToken,
  indexableCatalogPaths,
  isEmptyAttractionCategory,
  searchIndex,
  titleOf,
} from "./catalog";
import imageAlts from "./data/image-alts.json";
import { homeJsonLd, productJsonLd } from "@/lib/seoJsonLd";
import { imageAlt } from "@/lib/imageAlt";
import { buildSitemap } from "@/lib/publicSitemap";
import { agentsCanonical } from "@/lib/agentsSeo";

const HEBREW = /[\u0590-\u05FF]/;
const BRAND_OLD = "| הסוכנים";

function priceNumber(price: string | null | undefined): number | null {
  if (!price) return null;
  const n = Number(String(price).replace(/[^\d.]/g, ""));
  return Number.isFinite(n) && n > 0 ? n : null;
}

function attractionImages(): string[] {
  const out = new Set<string>();
  const add = (src?: string | null) => {
    if (src) out.add(src.split("?")[0]);
  };
  for (const p of PRODUCTS) {
    add(p.thumb);
    p.images.forEach(add);
    p.dt?.images.forEach(add);
  }
  for (const c of Object.values(CATALOG.categories)) {
    if (c.missing) continue;
    add(c.banner);
    c.subs?.forEach(s => add(s.banner));
  }
  for (const promo of CATALOG.promoted) add(promo.image);
  for (const info of INFO) info.images.forEach(add);
  return Array.from(out);
}

describe("Eilat attractions SEO phase 2", () => {
  it("emits valid JSON-LD: Product only with offers, and no deeptours.co.il in sameAs", () => {
    const home = JSON.stringify(homeJsonLd());
    assert.equal(home.includes("deeptours.co.il"), false);
    assert.equal(home.includes("sochnim.net"), false);
    assert.match(home, /deepsiam\.co\.il/);

    let priced = 0;
    let unpriced = 0;
    for (const product of PRODUCTS) {
      const price = priceNumber(product.price);
      const ld = productJsonLd({
        name: product.seo?.h1 || product.name,
        url: "https://www.0542444505.com/eilat-attractions/example",
        description: product.seo?.metaDescription,
        image: product.thumb,
        price,
        crumbs: [{ name: "אטרקציות באילת", url: "https://www.0542444505.com/eilat-attractions" }],
        schemaType: "TouristAttraction",
      });
      const blob = JSON.stringify(ld);
      assert.equal(blob.includes("deeptours.co.il"), false, product.id);
      assert.equal(blob.includes("sochnim.net"), false, product.id);
      const node = (ld["@graph"] as Record<string, unknown>[])[1];
      if (price) {
        priced += 1;
        assert.equal(node["@type"], "Product", product.id);
        const offers = node.offers as Record<string, unknown>;
        assert.equal(offers["@type"], "Offer");
        assert.equal(offers.price, price);
        assert.equal(offers.priceCurrency, "ILS");
        assert.equal(offers.availability, "https://schema.org/InStock");
        assert.ok(offers.url);
      } else {
        unpriced += 1;
        assert.notEqual(node["@type"], "Product", product.id);
        assert.ok(node["@type"] === "TouristAttraction" || node["@type"] === "Service", product.id);
        assert.equal(node.offers, undefined, product.id);
        assert.equal(node.areaServed, "אילת");
        assert.ok(node.provider);
      }
    }
    assert.equal(priced + unpriced, PRODUCTS.length);
    assert.ok(unpriced >= 80, `expected many unpriced items, got ${unpriced}`);
  });

  it("keeps attractions titles, site name sources, and breadcrumbs free of '| הסוכנים'", () => {
    const files = [
      "src/app/c/[token]/[[...slug]]/page.tsx",
      "src/app/eilat-attractions/[[...slug]]/page.tsx",
      "src/app/(content)/sochnim/page.tsx",
      "src/app/(content)/sochnim/[...slug]/page.tsx",
      "src/lib/seoJsonLd.ts",
      "src/app/(content)/sochnim/catalog.ts",
    ];
    for (const file of files) {
      const source = readFileSync(file, "utf8");
      assert.equal(source.includes(BRAND_OLD), false, file);
      assert.equal(source.includes('siteName: "הסוכנים"'), false, file);
      assert.equal(source.includes('brand = isDs ? "Deep Siam" : "הסוכנים"'), false, file);
    }
    assert.equal(crumbs("/sochnim/marine-activity")[0].title, "אטרקציות באילת");
    assert.equal(titleOf("/sochnim/desert-and-sea-packages").includes("EXTRA-MEMBERS"), false);
    assert.equal(getCategory("/sochnim/desert-and-sea-packages")?.title, "חבילות ים ומדבר");
    const seo = readFileSync("src/app/(content)/sochnim/data/seo-overrides.json", "utf8");
    assert.equal(seo.includes(BRAND_OLD), false);
    assert.equal(seo.includes("EXTRA-MEMBERS"), false);
  });

  it("covers every attractions image with a non-empty Hebrew alt", () => {
    const alts = imageAlts as Record<string, string>;
    const missing: string[] = [];
    for (const src of attractionImages()) {
      const key = src.split("?")[0];
      const bare = key.replace(/-thumb(\.[a-z0-9]+)$/i, "$1");
      const curated = (alts[key] || alts[bare] || "").trim();
      const rendered = imageAlt(src, "");
      if (!curated || !HEBREW.test(curated) || !rendered || !HEBREW.test(rendered)) missing.push(src);
    }
    assert.deepEqual(missing, []);
    assert.ok(attractionImages().length >= 250, `only ${attractionImages().length} images`);
  });

  it("excludes empty leftover categories from the sitemap and keeps their paths redirectable", async () => {
    const empty = [
      "/sochnim/desert-and-sea-packages/holyday-offers",
      "/sochnim/desert-and-sea-packages/packages",
      "/sochnim/beach-events-and-parties/kisuski/kisusmeal",
    ];
    for (const path of empty) {
      assert.equal(isEmptyAttractionCategory(path), true, path);
      assert.equal(indexableCatalogPaths().includes(path), false, path);
    }
    const sitemap = await buildSitemap();
    const urls = sitemap.map(e => e.url);
    for (const path of empty) {
      const slug = path.split("/").filter(Boolean).slice(1);
      assert.equal(urls.includes(agentsCanonical(slug)), false, path);
    }
    const nextConfig = readFileSync("next.config.mjs", "utf8");
    assert.match(nextConfig, /holyday-offers/);
    assert.match(nextConfig, /kisusmeal/);
    assert.match(nextConfig, /statusCode: 301/);
  });

  it("retires Tomcar trips from catalog, search, sitemap, public pages, and iPad pages", async () => {
    const retired = [
      { id: "dt6346", dtId: "6346", path: "/sochnim/dt/6346", title: "טיול תומקארים – 4 משתתפים" },
      { id: "dt6345", dtId: "6345", path: "/sochnim/dt/6345", title: "טיול תומקארים זוגי" },
    ];
    const names = PRODUCTS.map(p => `${p.name} ${p.seo?.h1 ?? ""}`);
    for (const item of retired) {
      assert.equal(PRODUCTS.some(p => p.id === item.id), false, item.id);
      assert.equal(getProductByPath(item.path), undefined, item.path);
      assert.equal(allCatalogPaths().includes(item.path), false, item.path);
      assert.equal(indexableCatalogPaths().includes(item.path), false, item.path);
      assert.equal(searchIndex().some(row => row.id === item.id || row.path === item.path), false, item.id);
    }
    for (const blob of names) {
      assert.equal(/תומקאר|טומקאר|tomcar/i.test(blob), false, blob);
    }
    const desert = getCategory("/sochnim/desert-trips");
    assert.ok(desert);
    const desertNames = (desert?.products ?? []).map(id => CATALOG.products[id]?.name ?? "");
    for (const name of desertNames) {
      assert.equal(/תומקאר|טומקאר|tomcar/i.test(name), false, name);
    }
    const sitemap = await buildSitemap();
    const urls = sitemap.map(e => e.url);
    for (const item of retired) {
      assert.equal(urls.includes(agentsCanonical(["dt", item.dtId])), false, item.path);
      assert.equal(urls.some(url => url.includes(`/dt/${item.dtId}`)), false, item.dtId);
    }
    const nextConfig = readFileSync("next.config.mjs", "utf8");
    const redirects = JSON.parse(readFileSync("src/app/(content)/sochnim/data/redirects.json", "utf8")) as {
      source: string;
      destination: string;
      permanent: boolean;
    }[];
    assert.match(nextConfig, /retiredTomcarIds = \["6346", "6345"\]/);
    assert.match(nextConfig, /source: `\/sochnim\/dt\/\$\{id\}`, destination: desertCategory, statusCode: 301/);
    assert.match(nextConfig, /source: `\$\{publicCatalog\}\/dt\/\$\{id\}`, destination: `\$\{publicCatalog\}\/desert-trips`, statusCode: 301/);
    assert.match(nextConfig, /source: `\$\{ipadCatalog\}\/dt\/\$\{id\}`, destination: `\$\{ipadCatalog\}\/desert-trips`, statusCode: 301/);
    assert.match(nextConfig, /source: `\/deeptours\/item\/\$\{id\}`,\s*destination: desertCategory,\s*statusCode: 301/);
    assert.match(nextConfig, /\.\.\.retiredTomcarLegacyRedirects,\s*\.\.\.deeptoursRedirects/);
    const shareBlock = nextConfig.match(/retiredTomcarShareTokens = \[([\s\S]*?)\];/);
    assert.ok(shareBlock);
    const shareTokens = Array.from(shareBlock[1].matchAll(/"([^"]+)"/g)).map(match => match[1]);
    assert.equal(shareTokens.length, 2);
    for (const token of shareTokens) {
      assert.equal(getProductByToken(token), undefined, token);
    }
    assert.match(nextConfig, /source: `\/s\/\$\{token\}`/);
    for (const item of retired) {
      const legacy = redirects.find(row => row.source === `/deeptours/item/${item.dtId}`);
      assert.equal(legacy?.destination, "/sochnim/desert-trips", item.dtId);
      assert.equal(legacy?.permanent, true, item.dtId);
    }
    assert.match(nextConfig, /destination: `\$\{publicCatalog\}\/desert-trips`,\s*statusCode: 301/);
  });

  it("adds internal bookable links on all 26 info guides without external credit hosts", () => {
    const guides = INFO.filter(i => i.id !== "for-agents");
    assert.equal(guides.length, 26);
    for (const info of guides) {
      const links = (info.seo?.intro ?? []).flatMap(b => b.links ?? []);
      assert.ok(links.length >= 1, info.id);
      for (const link of links) {
        assert.equal(link.href.includes("deeptours.co.il"), false, info.id);
        assert.equal(link.href.includes("sochnim.net"), false, info.id);
        assert.ok(link.href.startsWith("/sochnim") || link.href.startsWith("/deepsiam") || link.href === "/lodging" || link.href.startsWith("/lodging#"), `${info.id} ${link.href}`);
      }
    }
  });
});
