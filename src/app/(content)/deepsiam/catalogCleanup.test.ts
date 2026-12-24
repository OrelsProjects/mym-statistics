import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { describe, it } from "node:test";
import {
  CATALOG,
  DEEPSIAM_CATALOG_TOKEN,
  PRODUCTS,
  allCatalogPaths,
  getCategory,
  getProductByPath,
  getProductByToken,
  indexableDivingPaths,
  productsOf,
  searchIndex,
} from "./catalog";
import { divingJsonLd } from "./divingJsonLd";
import { gearCards, GEAR_GROUPS, groupProducts } from "@/lib/gearSite";
import { knowledgeDocs } from "@/lib/welcomeChat/knowledge";
import { buildSitemap } from "@/lib/publicSitemap";
import { deepsiamCanonical } from "@/lib/agentsSeo";
import robots from "@/app/robots";
import nextConfig from "../../../../next.config.mjs";
import removed from "./data/removed-404-products.json";
import catalogEdits from "./data/catalog-edits.json";

const STANDALONE = removed.products.filter(item => item.standalone);
const CATEGORY_ONLY = removed.products.filter(item => !item.standalone);
const EMPTY = Object.entries(removed.emptyCategories);
const HEALTHY_KEEP = [
  { id: "3139" },
  { id: "2284" },
  { id: "2726" },
  { id: "1049", path: "/deepsiam/equipment/instruments/accessories/micro-squeeze" },
];

function remainingCount(path: string) {
  const category = getCategory(path);
  assert.ok(category && !category.missing, path);
  return productsOf(category!).length;
}

describe("Deep Siam broken 404 equipment cleanup", () => {
  it("removes exactly the 64 standalone pages and 7 category-only cards", () => {
    assert.equal(STANDALONE.length, 64);
    assert.equal(CATEGORY_ONLY.length, 7);
    assert.equal(removed.products.length, 71);
    for (const item of removed.products) {
      assert.equal(item.id in CATALOG.products, false, item.id);
      assert.equal(PRODUCTS.some(product => product.id === item.id), false, item.id);
      assert.equal(getProductByPath(item.path), undefined, item.path);
      assert.equal(getProductByToken(item.shareToken), undefined, item.shareToken);
      assert.equal(allCatalogPaths().includes(item.path), false, item.path);
      assert.equal(indexableDivingPaths().includes(item.path), false, item.path);
      assert.equal(searchIndex().some(row => row.id === item.id || row.path === item.path), false, item.id);
      assert.ok(catalogEdits.removeProducts.includes(item.id), item.id);
    }
  });

  it("removes the emptied softdrinks and finder categories and keeps healthy parents non-empty", () => {
    for (const [path] of EMPTY) {
      assert.equal(getCategory(path), undefined, path);
      assert.equal(allCatalogPaths().includes(path), false, path);
      assert.equal(indexableDivingPaths().includes(path), false, path);
      assert.ok(catalogEdits.removeCategories.includes(path), path);
      const store = getCategory("/deepsiam/equipment");
      assert.equal(store?.subs.some(sub => sub.path === path), false, path);
    }
    const remaining: Record<string, number> = {
      "/deepsiam/equipment/instruments": remainingCount("/deepsiam/equipment/instruments"),
      "/deepsiam/equipment/instruments/accessories": remainingCount("/deepsiam/equipment/instruments/accessories"),
      "/deepsiam/equipment/instruments/accessories/HARDWARE": remainingCount("/deepsiam/equipment/instruments/accessories/HARDWARE"),
      "/deepsiam/equipment/instruments/flashlights": remainingCount("/deepsiam/equipment/instruments/flashlights"),
      "/deepsiam/equipment/instruments/notebooks": remainingCount("/deepsiam/equipment/instruments/notebooks"),
      "/deepsiam/equipment/KIT": remainingCount("/deepsiam/equipment/KIT"),
      "/deepsiam/equipment/GoPlus": remainingCount("/deepsiam/equipment/GoPlus"),
      "/deepsiam/equipment/GoPlus/PHONE": remainingCount("/deepsiam/equipment/GoPlus/PHONE"),
      "/deepsiam/equipment/bcd": remainingCount("/deepsiam/equipment/bcd"),
      "/deepsiam/equipment/clothing": remainingCount("/deepsiam/equipment/clothing"),
      "/deepsiam/equipment/MERCHANDIZE": remainingCount("/deepsiam/equipment/MERCHANDIZE"),
      "/deepsiam/equipment/BOOK": remainingCount("/deepsiam/equipment/BOOK"),
      "/deepsiam/equipment/computers": remainingCount("/deepsiam/equipment/computers"),
      "/deepsiam/equipment/fins": remainingCount("/deepsiam/equipment/fins"),
      "/deepsiam/equipment/weights": remainingCount("/deepsiam/equipment/weights"),
      "/deepsiam/equipment/bags": remainingCount("/deepsiam/equipment/bags"),
    };
    assert.equal(remaining["/deepsiam/equipment/instruments"], 60);
    assert.equal(remaining["/deepsiam/equipment/KIT"], 17);
    assert.equal(remaining["/deepsiam/equipment/BOOK"], 2);
    for (const [path, count] of Object.entries(remaining)) {
      assert.ok(count > 0, `${path} stayed empty`);
    }
    const store = getCategory("/deepsiam/equipment");
    assert.ok(store && store.subs.length > 0);
    for (const item of removed.products) {
      assert.ok(getCategory(item.destination), item.destination);
      if (item.destination !== "/deepsiam/equipment") {
        assert.ok(remainingCount(item.destination) > 0, item.destination);
      } else {
        assert.ok((store?.subs.length ?? 0) > 0);
      }
    }
  });

  it("keeps healthy equipment products and drops removed cards from /diving-equipment listings", () => {
    for (const item of HEALTHY_KEEP) {
      const product = PRODUCTS.find(row => row.id === item.id);
      assert.ok(product, item.id);
      if ("path" in item && item.path) assert.equal(product.path, item.path, item.id);
      assert.equal(getProductByPath(product.path)?.id, item.id, product.path);
    }
    const accessories = GEAR_GROUPS.find(group => group.slug === "accessories");
    const kits = GEAR_GROUPS.find(group => group.slug === "regulator-service-kits");
    assert.ok(accessories && kits);
    const accessoryIds = new Set(groupProducts(accessories!).map(product => product.id));
    const kitIds = new Set(groupProducts(kits!).map(product => product.id));
    for (const item of removed.products) {
      assert.equal(accessoryIds.has(item.id), false, item.id);
      assert.equal(kitIds.has(item.id), false, item.id);
    }
    const cards = GEAR_GROUPS.flatMap(group => gearCards(group));
    const hrefs = cards.map(card => card.detailHref).join("\n");
    for (const item of removed.products) {
      assert.equal(hrefs.includes(item.path), false, item.path);
    }
    assert.equal(hrefs.includes("/deepsiam/equipment/softdrinks"), false);
    assert.equal(hrefs.includes("/deepsiam/equipment/finder"), false);
    assert.ok(groupProducts(accessories!).length > 0);
    assert.ok(groupProducts(kits!).length > 0);
  });

  it("keeps removed URLs out of the sitemap, JSON-LD, chat knowledge, and robots Disallow", async () => {
    const sitemap = await buildSitemap();
    const urls = sitemap.map(entry => entry.url);
    const sitemapBlob = urls.join("\n");
    const knowledgeBlob = knowledgeDocs().map(doc => `${doc.url}\n${doc.title}\n${doc.text}`).join("\n");
    const robotsRules = robots().rules;
    const disallow = (Array.isArray(robotsRules) ? robotsRules : [robotsRules]).flatMap(rule => rule.disallow ?? []);
    for (const item of removed.products) {
      const canonical = deepsiamCanonical(item.path);
      assert.equal(urls.includes(canonical), false, canonical);
      assert.equal(sitemapBlob.includes(item.path), false, item.path);
      assert.equal(knowledgeBlob.includes(item.path), false, item.path);
      assert.equal(divingJsonLd(item.path), null, item.path);
      assert.equal(disallow.includes(item.path), false, item.path);
    }
    for (const [path] of EMPTY) {
      assert.equal(urls.includes(deepsiamCanonical(path)), false, path);
      assert.equal(sitemapBlob.includes(path), false, path);
      assert.equal(knowledgeBlob.includes(path), false, path);
      assert.equal(divingJsonLd(path), null, path);
      assert.equal(disallow.includes(path), false, path);
    }
    const storeLd = JSON.stringify(divingJsonLd("/deepsiam/equipment"));
    assert.equal(storeLd.includes("/deepsiam/equipment/softdrinks"), false);
    assert.equal(storeLd.includes("/deepsiam/equipment/finder"), false);
    const bookSeo = JSON.stringify(getCategory("/deepsiam/equipment/BOOK")?.seo ?? {});
    const bookIntro = JSON.stringify(getCategory("/deepsiam/equipment/BOOK")?.intro ?? []);
    assert.equal(bookSeo.includes("מגדיר דגים"), false);
    assert.equal(bookIntro.includes("מגדיר דגים"), false);
    for (const item of removed.products) {
      assert.equal(storeLd.includes(item.path), false, item.path);
    }
  });

  it("301s every removed public URL to a live parent category in one hop", async () => {
    const redirects = (await nextConfig.redirects?.()) ?? [];
    const bySource = new Map(redirects.map(row => [row.source, row]));
    const nextConfigSource = readFileSync("next.config.mjs", "utf8");
    assert.match(nextConfigSource, /statusCode 301 \(permanent:true would emit 308\)/);
    for (const item of removed.products) {
      const row = bySource.get(item.path);
      assert.ok(row, item.path);
      assert.equal(row?.destination, item.destination, item.path);
      assert.equal(row?.statusCode, 301, item.path);
      assert.equal(row?.permanent, undefined, item.path);
      assert.equal(bySource.has(item.destination), false, item.destination);
      const share = bySource.get(`/s/${item.shareToken}`);
      assert.equal(share?.destination, item.destination, item.shareToken);
      assert.equal(share?.statusCode, 301, item.shareToken);
      const catalogCopy = bySource.get(`/c/${DEEPSIAM_CATALOG_TOKEN}${item.path.slice("/deepsiam".length)}`);
      assert.equal(catalogCopy?.statusCode, 301, item.path);
    }
    for (const [path, destination] of EMPTY) {
      const row = bySource.get(path);
      assert.ok(row, path);
      assert.equal(row?.destination, destination, path);
      assert.equal(row?.statusCode, 301, path);
    }
    assert.equal(bySource.get("/deepsiam/equipment"), undefined);
  });
});
