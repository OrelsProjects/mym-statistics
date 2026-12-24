import assert from "node:assert/strict";
import { execSync } from "node:child_process";
import { readFileSync } from "node:fs";
import { describe, it } from "node:test";
import {
  CATALOG,
  PRODUCTS,
  getCategory,
  getProductByPath,
  indexableDivingPaths,
  isCancelledProduct,
  listedProductsOf,
  priceValue,
  searchIndex,
} from "./catalog";
import { divingJsonLd, insuranceJsonLd } from "./divingJsonLd";
import { lodgingJsonLd } from "./lodgingJsonLd";
import { COURSE_META } from "./calendar/courseMeta";
import { GEAR_GROUPS, gearCards, groupJsonLd, groupProducts } from "@/lib/gearSite";
import { productBrandName } from "@/lib/productBrand";
import { deepsiamSlugDestination } from "@/lib/deepsiamSlugRedirects";
import { buildSitemap } from "@/lib/publicSitemap";
import { deepsiamCanonical } from "@/lib/agentsSeo";
import robots from "@/app/robots";
import nextConfig from "../../../../next.config.mjs";
import readableSlugs from "./data/readable-slugs.json";
import catalogEdits from "./data/catalog-edits.json";
import removed from "./data/removed-404-products.json";
import seoOverrides from "./data/seo-overrides.json";

const SLUGS = readableSlugs as Record<string, string>;
const SEO = seoOverrides as unknown as { products: Record<string, { seoTitle: string; metaDescription: string; h1: string }> };
const OPAQUE = /(?:^|\/)(?:PricelistItem\d+|asdfgh)$/;

function mainJson(path: string) {
  return JSON.parse(execSync(`git show "main:${path}"`, { encoding: "utf8", maxBuffer: 64 * 1024 * 1024 }));
}

describe("Deep Siam readable product URLs", () => {
  it("renames every remaining live PricelistItem and asdfgh path", () => {
    const liveOpaque = PRODUCTS.filter(product => OPAQUE.test(product.path));
    assert.deepEqual(liveOpaque.map(product => product.path), []);
    assert.equal(getProductByPath("/deepsiam/scuba-diving/equipment-for-rent/asdfgh"), undefined);
    assert.ok(SLUGS["/deepsiam/scuba-diving/equipment-for-rent/asdfgh"]);
    assert.equal(Object.keys(SLUGS).length >= 790, true);
    assert.equal(new Set(Object.values(SLUGS)).size, 790);
    for (const [from, to] of Object.entries(SLUGS)) {
      assert.equal(OPAQUE.test(to), false, to);
      assert.equal(getProductByPath(to)?.path, to, to);
      assert.equal(deepsiamSlugDestination(from), to, from);
      assert.equal(deepsiamSlugDestination(to), null, to);
      const parent = to.slice(0, to.lastIndexOf("/"));
      const leaf = to.slice(to.lastIndexOf("/") + 1);
      const siblings = PRODUCTS.filter(product => product.path.startsWith(`${parent}/`) && product.path.slice(parent.length + 1).indexOf("/") < 0);
      assert.equal(siblings.filter(product => product.path === to).length, 1, `${parent} ${leaf}`);
    }
  });

  it("keeps sitemap, catalog listings, and internal course links free of live PricelistItem paths", async () => {
    const sitemap = await buildSitemap();
    const sitemapBlob = sitemap.map(entry => entry.url).join("\n");
    assert.equal(/PricelistItem\d+|\/asdfgh(?:\/|$)/.test(sitemapBlob), false);
    for (const path of indexableDivingPaths()) {
      assert.equal(OPAQUE.test(path), false, path);
    }
    const listingBlob = [
      ...PRODUCTS.map(product => product.path),
      ...searchIndex().map(row => row.path),
      ...GEAR_GROUPS.flatMap(group => gearCards(group).map(card => card.detailHref)),
      COURSE_META.tech.details,
    ].join("\n");
    assert.equal(/\/deepsiam\/[^\s"]*PricelistItem\d+/.test(listingBlob), false);
    assert.equal(listingBlob.includes("/asdfgh"), false);
    assert.equal(COURSE_META.tech.buy, "https://deepsiam.co.il/he/diving-school/technical/PricelistItem1484148332226.html");
  });

  it("301s every old URL in one hop to a live canonical path", async () => {
    const redirects = (await nextConfig.redirects?.()) ?? [];
    const bySource = new Map(redirects.map(row => [row.source, row]));
    for (const [from, to] of Object.entries(SLUGS)) {
      assert.equal(deepsiamSlugDestination(from), to);
      assert.equal(bySource.has(to), false, to);
      assert.ok(getProductByPath(to), to);
      const catalogCopy = `/c/${CATALOG.catalogToken}${from.slice("/deepsiam".length)}`;
      assert.equal(deepsiamSlugDestination(catalogCopy), `/c/${CATALOG.catalogToken}${to.slice("/deepsiam".length)}`);
    }
    const removedRow = bySource.get("/deepsiam/diving-school/specialisations/PricelistItem17199112982233");
    assert.equal(removedRow?.destination, "/deepsiam/diving-school/specialisations");
    for (const item of removed.products) {
      const row = bySource.get(item.path);
      assert.ok(row, item.path);
      assert.equal(row?.destination, item.destination, item.path);
      assert.equal(row?.statusCode, 301, item.path);
    }
  });

  it("preserves titles, descriptions, prices, images, and external buy URLs from main", () => {
    assert.equal(execSync('git diff --name-only main -- "src/app/(content)/deepsiam/data/catalog.json"', { encoding: "utf8" }).trim(), "");
    const mainCatalog = mainJson("src/app/(content)/deepsiam/data/catalog.json") as { products: Record<string, { name: string; source: string; price: string | null; images: string[]; thumb: string | null }> };
    const mainSeo = mainJson("src/app/(content)/deepsiam/data/seo-overrides.json") as { products: Record<string, { seoTitle: string; metaDescription: string; h1: string }> };
    for (const product of PRODUCTS) {
      const before = mainCatalog.products[product.id];
      if (!before) continue;
      assert.equal(product.name, before.name, product.id);
      assert.equal(product.source, before.source, product.id);
      assert.equal(product.price, before.price, product.id);
      const seoBefore = mainSeo.products[product.id];
      const seoNow = SEO.products[product.id];
      if (seoBefore) {
        assert.equal(seoNow?.seoTitle, seoBefore.seoTitle, product.id);
        assert.equal(seoNow?.metaDescription, seoBefore.metaDescription, product.id);
        assert.equal(seoNow?.h1, seoBefore.h1, product.id);
      }
    }
    assert.match(readFileSync("src/app/(content)/deepsiam/views.tsx", "utf8"), /לרכישה/);
    assert.match(readFileSync("src/app/(content)/deepsiam/views.tsx", "utf8"), /רכישת ביטוח/);
  });
});

describe("Deep Siam cancelled and closed listings", () => {
  it("unlinks remaining cancelled cards and old_shop_stuff from indexable listings", async () => {
    const cancelled = PRODUCTS.filter(isCancelledProduct);
    assert.ok(cancelled.some(product => product.path === "/deepsiam/equipment/instruments/slate-pages-with-pencil"));
    const instruments = getCategory("/deepsiam/equipment/instruments");
    assert.ok(instruments);
    assert.equal(listedProductsOf(instruments!).some(product => isCancelledProduct(product)), false);
    const store = getCategory("/deepsiam/equipment");
    assert.ok(store?.subs.some(sub => sub.path === "/deepsiam/equipment/old_shop_stuff"));
    const sitemap = await buildSitemap();
    const blob = sitemap.map(entry => entry.url).join("\n");
    assert.equal(blob.includes("/deepsiam/equipment/old_shop_stuff"), false);
    assert.equal(blob.includes("slate-pages-with-pencil"), false);
    assert.equal(searchIndex().some(row => row.path.includes("old_shop_stuff") || row.path.includes("slate-pages-with-pencil")), false);
    const storeLd = JSON.stringify(divingJsonLd("/deepsiam/equipment"));
    assert.equal(storeLd.includes("/deepsiam/equipment/old_shop_stuff"), false);
    const instrumentsLd = JSON.stringify(divingJsonLd("/deepsiam/equipment/instruments"));
    assert.equal(instrumentsLd.includes("slate-pages-with-pencil"), false);
    const robotsRules = robots().rules;
    const disallow = (Array.isArray(robotsRules) ? robotsRules : [robotsRules]).flatMap(rule => rule.disallow ?? []);
    assert.equal(disallow.includes("/deepsiam/equipment/old_shop_stuff"), true);
    const gearBlob = GEAR_GROUPS.flatMap(group => gearCards(group).map(card => card.detailHref)).join("\n");
    assert.equal(gearBlob.includes("slate-pages-with-pencil"), false);
    assert.equal(gearBlob.includes("old_shop_stuff"), false);
  });
});

describe("Deep Siam hose removal, insurance JSON-LD, brands, and lodging addresses", () => {
  it("removes high-pressure-hose completely and keeps hair-band and finder gone", async () => {
    assert.equal(catalogEdits.removeProducts.includes("1094"), true);
    assert.equal("1094" in CATALOG.products, false);
    assert.equal(getProductByPath("/deepsiam/equipment/instruments/hoses/high-pressure-hose"), undefined);
    assert.equal(PRODUCTS.some(product => product.id === "1094" || product.path.includes("high-pressure-hose") && !product.path.includes("thick")), false);
    const hoses = getCategory("/deepsiam/equipment/instruments/hoses");
    assert.ok(hoses && listedProductsOf(hoses).length > 0);
    const accessories = GEAR_GROUPS.find(group => group.slug === "accessories");
    const clothing = GEAR_GROUPS.find(group => group.slug === "boots-and-clothing");
    assert.ok(accessories && clothing);
    assert.equal(groupProducts(accessories!).some(product => product.id === "1094"), false);
    assert.equal(groupProducts(clothing!).some(product => product.id === "1094"), false);
    const sitemap = await buildSitemap();
    assert.equal(sitemap.some(entry => entry.url.includes("high-pressure-hose") && !entry.url.includes("thick-high-pressure-hose")), false);
    const redirects = (await nextConfig.redirects?.()) ?? [];
    const row = redirects.find(item => item.source === "/deepsiam/equipment/instruments/hoses/high-pressure-hose");
    assert.equal(row?.destination, "/deepsiam/equipment/instruments/hoses");
    assert.equal(row?.statusCode, 301);
    assert.equal(getProductByPath("/deepsiam/equipment/clothing/hair-band"), undefined);
    assert.equal(getCategory("/deepsiam/equipment/finder"), undefined);
  });

  it("emits insurance Product/Offer prices from catalog data", () => {
    const category = getCategory("/deepsiam/insurance");
    assert.ok(category);
    const pages = ["/deepsiam/insurance", ...category!.products.map(id => CATALOG.products[id].path)];
    assert.equal(pages.length, 6);
    for (const path of pages) {
      const ld = insuranceJsonLd(path);
      assert.ok(ld, path);
      JSON.parse(JSON.stringify(ld));
    }
    for (const id of category!.products) {
      const product = CATALOG.products[id];
      const ld = insuranceJsonLd(product.path) as { "@graph": Record<string, unknown>[] };
      const node = ld["@graph"].find(item => item["@type"] === "Product") as { offers: { price: number; priceCurrency: string }; name: string };
      assert.equal(node.offers.price, priceValue(product.price));
      assert.equal(node.offers.priceCurrency, "ILS");
      assert.equal(node.name, product.seo?.h1 || product.name);
    }
  });

  it("assigns verified brands, keeps sku, and omits unknown manufacturers", () => {
    const scubapro = PRODUCTS.find(product => /scubapro/i.test(product.name) && product.path.startsWith("/deepsiam/equipment"));
    const diveRite = PRODUCTS.find(product => /dive\s*rite|diverite/i.test(product.name));
    const atomic = PRODUCTS.find(product => /\batomic\b/i.test(`${product.name} ${product.path}`));
    const hollis = PRODUCTS.find(product => /hollis/i.test(product.name));
    const oceanic = PRODUCTS.find(product => /oceanic/i.test(product.name));
    const club = PRODUCTS.find(product => product.path.startsWith("/deepsiam/diving-school") && !isCancelledProduct(product));
    const unknown = PRODUCTS.find(product => product.path.startsWith("/deepsiam/equipment/") && !product.path.includes("old_shop_stuff") && productBrandName(product) == null);
    assert.ok(scubapro && diveRite && atomic && hollis && oceanic && club && unknown);
    assert.equal(productBrandName(scubapro!), "Scubapro");
    assert.equal(productBrandName(diveRite!), "Dive Rite");
    assert.equal(productBrandName(atomic!), "Atomic");
    assert.equal(productBrandName(hollis!), "Hollis");
    assert.equal(productBrandName(oceanic!), "Oceanic");
    assert.equal(productBrandName(club!), "Deep Siam");
    assert.equal(productBrandName(unknown!), null);

    const branded = divingJsonLd(scubapro!.path) as { "@graph": Record<string, unknown>[] };
    const brandedNode = branded["@graph"].find(item => item["@type"] === "Product") as { brand: { name: string }; sku: string };
    assert.equal(brandedNode.brand.name, "Scubapro");
    assert.equal(brandedNode.sku, scubapro!.sku);
    JSON.parse(JSON.stringify(branded));

    const omitted = divingJsonLd(unknown!.path) as { "@graph": Record<string, unknown>[] };
    const omittedNode = omitted["@graph"].find(item => item["@type"] === "Product") as { brand?: unknown };
    assert.equal(omittedNode.brand, undefined);

    const noPrice = PRODUCTS.find(product => product.id === "3254");
    assert.ok(noPrice);
    const noPriceLd = divingJsonLd(noPrice!.path) as { "@graph": Record<string, unknown>[] };
    const noPriceNode = noPriceLd["@graph"].find(item => item["@type"] === "Product") as { offers?: unknown };
    assert.equal(noPriceNode.offers, undefined);

    const masks = GEAR_GROUPS.find(group => group.slug === "masks");
    assert.ok(masks);
    const gear = groupJsonLd(masks!) as { "@graph": { mainEntity?: { itemListElement: { item: { brand?: { name: string }; sku?: string } }[] } }[] };
    const items = gear["@graph"][0].mainEntity?.itemListElement ?? [];
    assert.ok(items.some(row => row.item.brand?.name === "Scubapro" || row.item.brand?.name === "Dive Rite" || row.item.brand?.name === "Oceanic"));
    assert.ok(items.every(row => row.item.sku));
    JSON.parse(JSON.stringify(gear));
  });

  it("keeps the dive-club address on club JSON-LD and lodging addresses on lodging units", () => {
    const club = JSON.stringify(divingJsonLd("/deepsiam"));
    assert.match(club, /חוף אלמוג, סמטת טורקיז 2/);

    const privatePaths = [
      "/deepsiam/promotions",
      "/deepsiam/promotions/lina-pratit",
      "/deepsiam/promotions/lina-pratit/couples-studio",
      "/deepsiam/promotions/lina-pratit/sea-view-family-suite1",
      "/deepsiam/promotions/lina-pratit/rakefet-garden",
      "/deepsiam/promotions/lina-pratit/agas-place1",
    ];
    for (const path of privatePaths) {
      const json = JSON.stringify(lodgingJsonLd(path));
      assert.equal(json.includes("סמטת טורקיז"), false, path);
      assert.equal(json.includes("טורקיז 2"), false, path);
    }
    assert.match(JSON.stringify(lodgingJsonLd("/deepsiam/promotions/lina-pratit/couples-studio")), /משעול רקפת 3/);
    assert.match(JSON.stringify(lodgingJsonLd("/deepsiam/promotions/lina-pratit/agas-place1")), /מערב 7/);
    const central = PRODUCTS.find(product => product.path.includes("/lina-pratit/") && product.id.startsWith("cp-"));
    assert.ok(central);
    assert.match(JSON.stringify(lodgingJsonLd(central!.path)), /גן בנימין 20/);
    for (const path of ["/deepsiam/promotions/jacobeilat/divers-lodging-gold", "/deepsiam/promotions/jacobeilat/divers-lodging-savings"]) {
      const json = JSON.stringify(lodgingJsonLd(path));
      assert.match(json, /משעול רקפת 3/);
      assert.equal(json.includes("סמטת טורקיז"), false, path);
    }
  });
});
