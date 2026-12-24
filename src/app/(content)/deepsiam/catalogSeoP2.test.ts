import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { describe, it } from "node:test";
import {
  PRODUCTS,
  getProductByPath,
  indexableDivingPaths,
  isCancelledProduct,
  seoForPath,
} from "./catalog";
import { lodgingFaqs, lodgingJsonLd } from "./lodgingJsonLd";
import { CENTRAL_PARK_UNITS } from "./centralPark";
import { GEAR_DESCRIPTION, GEAR_GROUPS, groupDescription } from "@/lib/gearSite";
import { buildSitemap } from "@/lib/publicSitemap";
import { deepsiamCanonical } from "@/lib/agentsSeo";
import seoOverrides from "./data/seo-overrides.json";

const SEO = seoOverrides as unknown as {
  products: Record<string, { seoTitle: string; metaDescription: string; h1: string }>;
  categories: Record<string, { seoTitle: string; metaDescription: string; h1: string }>;
};
const HEBREW = /[\u0590-\u05FF]/;
const SHOP_SUFFIX = " | חנות צלילה Deep Siam אילת";

function liveShopProducts() {
  return PRODUCTS.filter(product =>
    (product.categories ?? []).some(path => path.startsWith("/deepsiam/equipment"))
    && !(product.categories ?? []).some(path => path.includes("old_shop_stuff"))
    && !isCancelledProduct(product)
    && product.seo,
  );
}

describe("Deep Siam P2 titles, H1s, wording, images, lodging and sitemap", () => {
  it("keeps unique shop titles with one brand suffix and no truncated ellipsis", () => {
    const titles = new Set<string>();
    const descriptions = new Set<string>();
    const h1s = new Set<string>();
    for (const product of liveShopProducts()) {
      const title = product.seo!.seoTitle;
      assert.equal(title.endsWith(SHOP_SUFFIX), true, product.id);
      assert.equal(title.includes("…") || title.includes("..."), false, product.id);
      assert.equal((product.seo!.metaDescription || "").includes("…"), false, product.id);
      assert.equal(title.length > 32, true, `${product.id} ${title}`);
      assert.equal(titles.has(title), false, title);
      titles.add(title);
      assert.equal(descriptions.has(product.seo!.metaDescription), false, product.seo!.metaDescription);
      descriptions.add(product.seo!.metaDescription);
      assert.equal(h1s.has(product.seo!.h1), false, product.seo!.h1);
      h1s.add(product.seo!.h1);
      assert.equal(HEBREW.test(product.seo!.h1), true, product.seo!.h1);
    }
    for (const [path, entry] of Object.entries(SEO.categories)) {
      if (!path.startsWith("/deepsiam/equipment")) continue;
      assert.equal(entry.seoTitle.endsWith(SHOP_SUFFIX), true, path);
    }
  });

  it("distinguishes remaining duplicate H1 pairs and translates English-only titles", () => {
    assert.notEqual(SEO.products["2334"].h1, SEO.products["2771"].h1);
    assert.match(SEO.products["2334"].h1, /MK2 EVO/);
    assert.match(SEO.products["2771"].h1, /MK2 EVO/);
    assert.notEqual(SEO.products["5bbcf3f6"].h1, SEO.products["f115997f"].h1);
    assert.match(SEO.products["5bbcf3f6"].h1, /TDI/);
    assert.match(SEO.products["574"].h1, /Waterproof Backpack/);
    assert.equal(HEBREW.test(SEO.products["574"].h1), true);
    assert.equal(HEBREW.test(SEO.products["1020"].seoTitle), true);
    assert.match(SEO.products["9ad8c1c8"].h1, /IANTD/);
    assert.equal(HEBREW.test(SEO.products["9ad8c1c8"].h1), true);
    assert.equal(HEBREW.test(SEO.products["f041cc16"].seoTitle), true);
  });

  it("fixes Deep Siam wording and removes the shoe sentence from non-shoe clothing", () => {
    const blob = readFileSync("src/app/(content)/deepsiam/data/seo-overrides.json", "utf8")
      + readFileSync("src/lib/gearSite.ts", "utf8");
    assert.equal(blob.includes("לDeep Siam"), false);
    assert.equal(blob.includes("שנירקול"), false);
    assert.equal(PRODUCTS.some(product => product.name.includes("שנירקול") || product.short.includes("שנירקול")), false);
    assert.match(SEO.products["1109"].metaDescription, /מגבת/);
    assert.equal(SEO.products["1109"].metaDescription.includes("נעל צלילה עם סוליה"), false);
    assert.equal(SEO.products["1419"].metaDescription.includes("נעל צלילה עם סוליה"), false);
    assert.equal(SEO.products["387"].metaDescription.includes("נעל צלילה עם סוליה"), false);
    assert.equal(SEO.products["657"].metaDescription.includes("נעל צלילה עם סוליה"), true);
  });

  it("omits remaining 404 images and keeps working product photos", () => {
    const normoxic = getProductByPath("/deepsiam/diving-school/technical/normoxic");
    const steramine = PRODUCTS.find(product => product.id === "2063");
    const insert = PRODUCTS.find(product => product.id === "2601");
    assert.ok(normoxic && steramine && insert);
    assert.equal(normoxic!.images.some(src => src.endsWith("/copy.jpg")), false);
    assert.ok(normoxic!.images.length >= 4);
    assert.equal(steramine!.images.some(src => /\/\((11|13|14|15)\)\.jpg$/.test(src)), false);
    assert.ok(steramine!.thumb);
    assert.ok(insert!.thumb);
    const seo = readFileSync("src/app/(content)/deepsiam/data/seo-overrides.json", "utf8");
    assert.equal(seo.includes("/c/"), false);
    assert.match(seo, /\/eilat-attractions\/intro-dive-eilat/);
  });

  it("uses Deep Siam gear metadata, short descriptions, lodging FAQ JSON-LD and 24.12 lastmod", async () => {
    assert.equal(GEAR_DESCRIPTION.length <= 160, true, String(GEAR_DESCRIPTION.length));
    for (const group of GEAR_GROUPS) {
      assert.equal(groupDescription(group).length <= 160, true, `${group.slug} ${groupDescription(group).length}`);
    }
    const garden = CENTRAL_PARK_UNITS[0];
    const faqs = lodgingFaqs(garden ? [{ t: "h", text: "שאלות נפוצות" }, { t: "h3", text: garden.faq[0].q }, { t: "p", text: garden.faq[0].a }] : []);
    assert.equal(faqs[0]?.q, garden.faq[0].q);
    const ld = lodgingJsonLd(garden.path) as { "@graph": { "@type": string; mainEntity?: { name: string }[] }[] };
    const faq = ld["@graph"].find(node => node["@type"] === "FAQPage");
    assert.ok(faq);
    assert.equal(faq?.mainEntity?.[0]?.name, garden.faq[0].q);
    JSON.parse(JSON.stringify(ld));
    const gold = JSON.stringify(lodgingJsonLd("/deepsiam/promotions/jacobeilat/divers-lodging-gold"));
    assert.match(gold, /משעול רקפת 3/);
    assert.equal(gold.includes("סמטת טורקיז"), false);

    const sitemap = await buildSitemap();
    const byUrl = new Map(sitemap.map(entry => [entry.url, entry]));
    const shop = seoForPath("/deepsiam/equipment");
    assert.ok(shop);
    const diving = byUrl.get(deepsiamCanonical("/deepsiam"));
    const gear = byUrl.get("https://www.0542444505.com/diving-equipment");
    const insurance = byUrl.get(deepsiamCanonical("/deepsiam/insurance"));
    assert.equal(diving?.lastModified.toISOString().startsWith("2026-12-24"), true);
    assert.equal(gear?.lastModified.toISOString().startsWith("2026-12-24"), true);
    assert.equal(insurance?.lastModified.toISOString().startsWith("2026-12-24"), true);
    const attractions = byUrl.get("https://www.0542444505.com/eilat-attractions");
    assert.equal(attractions?.lastModified.toISOString().startsWith("2026-12-24"), true);
    assert.equal(indexableDivingPaths().includes("/deepsiam/equipment/old_shop_stuff"), false);
  });
});
