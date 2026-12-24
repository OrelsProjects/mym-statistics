import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { describe, it } from "node:test";
import {
  CATALOG,
  CATALOG_SHARE_TOKEN,
  PRODUCTS,
  allCatalogPaths,
  getCategory,
  getProductByPath,
  getProductByToken,
  indexableCatalogPaths,
  searchIndex,
} from "./catalog";
import { faqProductIds } from "./productFaqs";
import { packageItems } from "./packageItems";
import { buildSitemap } from "@/lib/publicSitemap";
import { agentsCanonical } from "@/lib/agentsSeo";
import { phase3Destination } from "@/lib/phase3Redirects";
import { SNORKEL_GEAR_SET_CONSUMER, SNORKEL_GEAR_SET_ID, SNORKEL_GEAR_SET_PRICE } from "@/lib/retiredCatalogItems";
import nextConfig from "../../../../next.config.mjs";

const TOKEN = CATALOG_SHARE_TOKEN;
const SPEEDBOAT_DEST = "/eilat-attractions/marine-activity";
const OBSERVATORY_DEST = "/eilat-attractions";

describe("Eilat attractions catalog cleanup", () => {
  it("shows snorkel-gear-set at 45 everywhere in catalog copy and listings", async () => {
    const product = PRODUCTS.find(item => item.id === SNORKEL_GEAR_SET_ID);
    assert.ok(product);
    assert.equal(product?.price, SNORKEL_GEAR_SET_PRICE);
    assert.equal(product?.path, "/sochnim/snorkel-gear-set");
    assert.equal(getProductByPath("/sochnim/snorkel-gear-set")?.price, SNORKEL_GEAR_SET_PRICE);
    assert.match(product?.seo?.seoTitle ?? "", /45/);
    assert.equal((product?.seo?.seoTitle ?? "").includes("50"), false);
    assert.match(product?.seo?.metaDescription ?? "", /45/);
    const intro = product?.seo?.intro?.map(block => block.text).join("\n") ?? "";
    assert.match(intro, /45/);
    assert.equal(intro.includes("50"), false);
    const content = product?.content.map(block => block.text).join("\n") ?? "";
    assert.match(content, /45/);
    assert.equal(/עלות לאדם:\s*50/.test(content), false);
    const search = searchIndex().find(row => row.id === SNORKEL_GEAR_SET_ID);
    assert.equal(search?.price, SNORKEL_GEAR_SET_PRICE);
    const packed = packageItems().find(row => row.id === SNORKEL_GEAR_SET_ID);
    assert.equal(packed?.price, SNORKEL_GEAR_SET_PRICE);
    assert.equal(packed?.amount, SNORKEL_GEAR_SET_CONSUMER);
    const sitemap = await buildSitemap();
    assert.ok(sitemap.some(entry => entry.url === agentsCanonical(["snorkel-gear-set"])));
  });

  it("keeps speedboat-cruise-eilat and underwater-observatory-eilat out of catalogs, lists, and the sitemap", async () => {
    const nextConfigSource = readFileSync("next.config.mjs", "utf8");
    const speedboatShare = nextConfigSource.match(/retiredSpeedboatShareRedirects = \[\s*\{ source: "\/s\/([^"]+)"/)?.[1];
    const observatoryShare = nextConfigSource.match(/retiredObservatoryShareRedirects = \[\s*\{ source: "\/s\/([^"]+)"/)?.[1];
    assert.ok(speedboatShare);
    assert.ok(observatoryShare);
    const retired = [
      { id: "dt6352", path: "/sochnim/speedboat-cruise-eilat", token: speedboatShare, slug: "speedboat-cruise-eilat" },
      { id: "dt4991", path: "/sochnim/underwater-observatory-eilat", token: observatoryShare, slug: "underwater-observatory-eilat" },
    ];
    const marine = getCategory("/sochnim/marine-activity");
    assert.ok(marine);
    const sitemap = await buildSitemap();
    const urls = sitemap.map(entry => entry.url);
    const faqs = faqProductIds();
    for (const item of retired) {
      assert.equal(PRODUCTS.some(product => product.id === item.id), false, item.id);
      assert.equal(item.id in CATALOG.products, false, item.id);
      assert.equal(getProductByPath(item.path), undefined, item.path);
      assert.equal(getProductByToken(item.token), undefined, item.token);
      assert.equal(allCatalogPaths().includes(item.path), false, item.path);
      assert.equal(indexableCatalogPaths().includes(item.path), false, item.path);
      assert.equal(searchIndex().some(row => row.id === item.id || row.path === item.path), false, item.id);
      assert.equal(packageItems().some(row => row.id === item.id), false, item.id);
      assert.equal((marine?.products ?? []).includes(item.id), false, item.id);
      assert.equal(faqs.includes(item.id), false, item.id);
      assert.equal(urls.includes(agentsCanonical([item.slug])), false, item.slug);
      assert.equal(urls.some(url => url.includes(item.slug)), false, item.slug);
    }
    const marineNames = (marine?.products ?? []).map(id => CATALOG.products[id]?.name ?? "");
    assert.equal(marineNames.includes("שייט בסירה מהירה"), false);
    assert.equal(marineNames.includes("המצפה התת ימי"), false);
    const listingBlob = JSON.stringify({
      products: PRODUCTS.map(product => ({ id: product.id, name: product.name, path: product.path, seo: product.seo })),
      search: searchIndex(),
      marine: marine?.seo,
    });
    assert.equal(listingBlob.includes("speedboat-cruise-eilat"), false);
    assert.equal(listingBlob.includes("underwater-observatory-eilat"), false);
    assert.equal(listingBlob.includes("שייט בסירה מהירה"), false);
    assert.equal(listingBlob.includes("תוספת אבוב"), false);
  });

  it("301s every retired speedboat and observatory URL to a live public page in one hop", async () => {
    const speedboatSources = [
      "/eilat-attractions/speedboat-cruise-eilat",
      "/sochnim/speedboat-cruise-eilat",
      "/deeptours/item/6352",
      "/eilat-attractions/dt/6352",
      "/sochnim/dt/6352",
      `/c/${TOKEN}/speedboat-cruise-eilat`,
      `/c/${TOKEN}/dt/6352`,
      `/ipad/${TOKEN}/speedboat-cruise-eilat`,
      `/ipad/${TOKEN}/dt/6352`,
    ];
    const observatorySources = [
      "/deeptours/item/4991",
      "/eilat-attractions/dt/4991",
      "/sochnim/dt/4991",
      `/c/${TOKEN}/dt/4991`,
      `/c/${TOKEN}/underwater-observatory-eilat`,
      "/eilat-attractions/underwater-observatory-eilat",
      "/sochnim/underwater-observatory-eilat",
      `/ipad/${TOKEN}/underwater-observatory-eilat`,
      `/ipad/${TOKEN}/dt/4991`,
    ];
    for (const source of speedboatSources) {
      assert.equal(phase3Destination(source), SPEEDBOAT_DEST, source);
      assert.equal(phase3Destination(`${source}/`), SPEEDBOAT_DEST, `${source}/`);
      assert.equal(phase3Destination(SPEEDBOAT_DEST), null, SPEEDBOAT_DEST);
    }
    for (const source of observatorySources) {
      assert.equal(phase3Destination(source), OBSERVATORY_DEST, source);
      assert.equal(phase3Destination(`${source}/`), OBSERVATORY_DEST, `${source}/`);
      assert.equal(phase3Destination(OBSERVATORY_DEST), null, OBSERVATORY_DEST);
    }
    const staticRedirects = (await nextConfig.redirects?.()) ?? [];
    const bySource = new Map(staticRedirects.map(row => [row.source, row]));
    for (const source of speedboatSources) {
      const row = bySource.get(source);
      assert.ok(row, source);
      assert.equal(row?.destination, SPEEDBOAT_DEST, source);
      assert.equal(row?.statusCode, 301, source);
    }
    for (const source of observatorySources) {
      const row = bySource.get(source);
      assert.ok(row, source);
      assert.equal(row?.destination, OBSERVATORY_DEST, source);
      assert.equal(row?.statusCode, 301, source);
    }
    const nextConfigSource = readFileSync("next.config.mjs", "utf8");
    const speedboatShare = nextConfigSource.match(/retiredSpeedboatShareRedirects = \[\s*\{ source: "\/s\/([^"]+)"/)?.[1];
    const observatoryShare = nextConfigSource.match(/retiredObservatoryShareRedirects = \[\s*\{ source: "\/s\/([^"]+)"/)?.[1];
    assert.equal(bySource.get(`/s/${speedboatShare}`)?.destination, SPEEDBOAT_DEST);
    assert.equal(bySource.get(`/s/${observatoryShare}`)?.destination, OBSERVATORY_DEST);
    assert.match(nextConfigSource, /retiredSpeedboatIds = \["6352"\]/);
    assert.match(nextConfigSource, /retiredObservatoryIds = \["4991"\]/);
  });

  it("301s retired lodging product URLs to /lodging in one hop, leaving iPad lodging hops unchanged", async () => {
    const lodgingIds = ["7892", "6641", "6639", "6638", "6637", "6614", "6546", "6545"];
    const staticRedirects = (await nextConfig.redirects?.()) ?? [];
    const bySource = new Map(staticRedirects.map(row => [row.source, row]));
    for (const id of lodgingIds) {
      for (const source of [`/sochnim/dt/${id}`, `/eilat-attractions/dt/${id}`]) {
        const row = bySource.get(source);
        assert.ok(row, source);
        assert.equal(row?.destination, "/lodging", source);
        assert.equal(row?.statusCode, 301, source);
        assert.equal(row?.permanent, undefined, source);
      }
    }
    const nextConfigSource = readFileSync("next.config.mjs", "utf8");
    assert.match(nextConfigSource, /source: `\$\{ipadCatalog\}\/dt\/\$\{id\}`, destination: `\$\{ipadCatalog\}\/accommodation-in-eilat`, permanent: true/);
  });

  it("rewrites public product trail-guide links onto /eilat-attractions", () => {
    const pages = readFileSync("src/app/(content)/sochnim/pages.tsx", "utf8");
    const views = readFileSync("src/app/(content)/sochnim/views.tsx", "utf8");
    const share = readFileSync("src/app/s/[token]/page.tsx", "utf8");
    assert.match(pages, /<ProductDetail p=\{product\} base=\{base\} \/>/);
    assert.match(views, /export function ProductDetail\(\{ p, base \}: \{ p: Product; base\?: string \}\)/);
    assert.match(views, /<ContentBlocks blocks=\{rewritten\} base=\{base\} \/>/);
    assert.match(share, /<ProductDetail p=\{f\.p\} base="\/eilat-attractions" \/>/);
    assert.match(share, /<InfoView i=\{f\.i\} base="\/eilat-attractions" \/>/);
    const trails = [
      ["/sochnim/mount-amir-nahal-amir", "/sochnim/info/mount-amir-nahal-amir-trail"],
      ["/sochnim/mount-shahmon-nahal-yael", "/sochnim/info/mount-shahmon-nahal-yael-trail"],
      ["/sochnim/nahal-gesheron-loop", "/sochnim/info/nahal-gesheron-loop-trail"],
      ["/sochnim/shahorat-canyon-loop", "/sochnim/info/shahorat-canyon-loop-trail"],
    ] as const;
    for (const [productPath, trailPath] of trails) {
      const product = getProductByPath(productPath);
      assert.ok(product, productPath);
      const hrefs = (product?.seo?.intro ?? []).flatMap(block => (block.links ?? []).map(link => link.href));
      assert.ok(hrefs.includes(trailPath), `${productPath} -> ${trailPath}`);
    }
  });
});
