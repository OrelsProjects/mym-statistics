import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { describe, it } from "node:test";
import { PRODUCTS, getCategory, getInfoByPath, getProductByPath } from "./catalog";
import { productFaqs } from "./productFaqs";
import { LODGING_APARTMENTS } from "@/lib/lodgingApartments";
import { buildSitemap } from "@/lib/publicSitemap";
import nextConfig from "../../../../next.config.mjs";

const SPELLING_PATHS = [
  "/sochnim",
  "/sochnim/marine-activity",
  "/sochnim/yacht-cruise-in-the-gulf-of-eilat",
  "/sochnim/guided-snorkeling-0-10-participants",
  "/sochnim/guided-snorkeling-11-40-participants",
  "/sochnim/guided-snorkeling-for-over-40-participants",
  "/sochnim/snorkel-gear-set",
  "/sochnim/info/caves-dive-site",
  "/sochnim/info/rakefet-guest-house",
  "/sochnim/info/customer-recommendations",
  "/sochnim/consumer-prices",
];

const THIN_SLUGS = [
  "large-soft-drink-bottles",
  "edamame-bar",
  "popsicle-voucher",
  "dance-your-life-workshop",
  "song-of-the-heart-workshop",
  "water-skiing-eilat",
  "life-on-a-new-frequency-workshop",
  "windsurfing-eilat",
  "chakra-meditation-workshop",
  "field-meals-and-setup",
  "ice-cream-voucher",
  "self-healing-workshop",
  "touch-and-healing-pairs-workshop",
  "couples-from-the-soul-workshop",
  "introductory-underwater-photography",
  "guided-imagery-theta-workshop",
  "chaser-vodka-arak-whisky-up-to-3-hours",
  "hasake-eilat",
  "small-soft-drink-bottle-voucher",
  "sorbet-ice-cream-cone",
  "self-drive-boats-eilat",
  "dancing-with-energy-workshop",
  "coffee-tea-espresso-voucher",
  "chaser-vodka-arak-whisky",
  "healthy-lifestyle-chinese-medicine-workshop",
  "juggling-workshop",
  "jeep-tour-with-live-bar",
  "fries-bar-up-to-90-minutes",
  "watermelon-melon-bar-up-to-one-hour",
  "mindfulness-workshop",
  "freediving-retreat",
  "omers-express-seaside",
  "beach-meals",
  "dj-for-corporate-day-event",
  "tai-chi-qigong-workshop",
  "desert-odt",
  "fruit-bar-up-to-one-hour",
  "snorkel-gear-set",
  "omers-restaurant-meal",
  "sup-yoga-eilat",
  "beach-bar-4-hours-over-50-people",
  "freediving-course-eilat",
  "sea-land-attractions",
  "barbis-restaurant-meal",
  "freediving-workshop",
  "desert-archery",
  "beach-bar-4-hours-up-to-50-people",
  "heineken-beer-cup-voucher-2",
  "desert-sea-lectures",
  "desert-balance",
  "desert-yoga-pilates",
  "goldstar-beer-cup-voucher-2",
  "desert-glamping",
  "night-desert-experience",
  "desert-photography-workshop",
  "shahorat-canyon-jeep-hike",
  "heineken-beer-cup-voucher",
  "desert-bike-tours",
  "welcome-professional-coffee-machine",
  "welcome-coffee-tea-station",
  "hiking-in-colors",
];

function words(text: string): number {
  return text.trim().split(/\s+/).filter(Boolean).length;
}

function publicCopy(path: string): string {
  if (path === "/sochnim") {
    const home = JSON.parse(readFileSync("src/app/(content)/sochnim/data/seo-overrides.json", "utf8")).home;
    return [home.seoTitle, home.metaDescription, home.h1, ...(home.intro ?? []).map((block: { text: string }) => block.text)].join("\n");
  }
  const product = getProductByPath(path);
  if (product) {
    return [
      product.name,
      product.seo?.seoTitle,
      product.seo?.metaDescription,
      product.seo?.h1,
      ...(product.seo?.intro ?? []).map(block => block.text),
      ...productFaqs(product.id).flatMap(faq => [faq.q, faq.a]),
    ].join("\n");
  }
  const info = getInfoByPath(path);
  if (info) {
    return [info.title, info.seo?.seoTitle, info.seo?.h1, ...(info.seo?.intro ?? []).map(block => block.text)].join("\n");
  }
  const category = getCategory(path);
  return [category?.seo?.seoTitle, category?.seo?.h1, ...(category?.seo?.intro ?? []).map(block => block.text)].join("\n");
}

describe("054 SEO round 3", () => {
  it("301s the legacy Dec 10 club-lodging URL in one hop", async () => {
    const redirects = (await nextConfig.redirects?.()) ?? [];
    const row = redirects.find(item => item.source === "/deepsiam/promotions/Accommodation-in-Eilat/PricelistItem19244169342839");
    assert.ok(row);
    assert.equal(row?.destination, "/deepsiam/promotions/jacobeilat/lynh-mytl-ayznbrg");
    assert.equal(row?.statusCode, 301);
    assert.equal("permanent" in (row ?? {}) ? (row as { permanent?: boolean }).permanent : undefined, undefined);
    assert.equal(redirects.some(item => item.source === "/deepsiam/promotions/jacobeilat/lynh-mytl-ayznbrg"), false);
    const robots = readFileSync("src/app/robots.ts", "utf8");
    assert.match(robots, /\/deepsiam\/promotions\/jacobeilat\/lynh-mytl-ayznbrg/);
  });

  it("sets lodging unit twitter titles to the absolute page title", () => {
    const source = readFileSync("src/app/lodging/[slug]/page.tsx", "utf8");
    assert.match(source, /twitter:\s*\{/);
    assert.match(source, /title:\s*\{\s*absolute:\s*unit\.title\s*\}/);
    assert.equal(LODGING_APARTMENTS.length, 7);
    for (const unit of LODGING_APARTMENTS) {
      assert.ok(unit.title.length > 10, unit.slug);
    }
  });

  it("uses שנרקול on public attractions copy and keeps snorkeling URLs unchanged", () => {
    const files = [
      "src/app/(content)/sochnim/data/seo-overrides.json",
      "src/app/(content)/sochnim/data/product-faqs.json",
      "src/app/(content)/sochnim/data/catalog.json",
      "src/app/(content)/sochnim/data/merged.json",
      "src/app/(content)/sochnim/data/image-alts.json",
    ];
    for (const file of files) {
      const blob = readFileSync(file, "utf8");
      assert.equal(blob.includes("שנירקול"), false, file);
      assert.equal(blob.includes("שנירקלים"), false, file);
    }
    for (const path of SPELLING_PATHS) {
      const copy = publicCopy(path);
      assert.equal(copy.includes("שנירקול"), false, path);
      assert.equal(copy.includes("שנירקלים"), false, path);
    }
    assert.equal(getProductByPath("/sochnim/guided-snorkeling-0-10-participants")?.path, "/sochnim/guided-snorkeling-0-10-participants");
    assert.equal(getProductByPath("/sochnim/snorkel-gear-set")?.path, "/sochnim/snorkel-gear-set");
    assert.match(getProductByPath("/sochnim/snorkel-gear-set")?.seo?.h1 ?? "", /שנרקול/);
  });

  it("gives previously thin attraction pages enough unique Hebrew copy", () => {
    for (const slug of THIN_SLUGS) {
      const product = getProductByPath(`/sochnim/${slug}`);
      assert.ok(product, slug);
      const intro = (product?.seo?.intro ?? []).map(block => block.text).join(" ");
      const faqs = productFaqs(product!.id).map(faq => `${faq.q} ${faq.a}`).join(" ");
      assert.ok(words(`${product?.seo?.h1 ?? ""} ${intro} ${faqs}`) >= 80, `${slug} ${words(`${product?.seo?.h1 ?? ""} ${intro} ${faqs}`)}`);
      assert.equal(intro.includes("אין מחיר מספרי בעמוד"), false, slug);
      assert.equal(intro.includes("אין בתיאור"), false, slug);
    }
    const kisuski = getCategory("/sochnim/beach-events-and-parties/kisuski");
    const kisuskiText = (kisuski?.seo?.intro ?? []).map(block => block.text).join(" ");
    assert.ok(words(kisuskiText) >= 70, `kisuski ${words(kisuskiText)}`);
    const university = getInfoByPath("/sochnim/info/university-dive-site");
    const universityText = (university?.seo?.intro ?? []).map(block => block.text).join(" ");
    assert.ok(words(universityText) >= 70, `university ${words(universityText)}`);
    const intros = PRODUCTS.map(product => (product.seo?.intro ?? []).map(block => block.text).join("\n"));
    assert.equal(new Set(intros).size, intros.length);
  });

  it("updates the homepage sitemap lastmod to 24 Dec 2026", async () => {
    const sitemap = await buildSitemap();
    const home = sitemap.find(entry => entry.url === "https://www.0542444505.com/");
    assert.equal(home?.lastModified.toISOString(), "2026-12-24T12:00:00.000Z");
    const attractions = sitemap.find(entry => entry.url === "https://www.0542444505.com/eilat-attractions");
    assert.equal(attractions?.lastModified.toISOString(), "2026-12-24T12:00:00.000Z");
  });
});
