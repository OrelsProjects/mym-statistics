import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { describe, it } from "node:test";
import {
  CATALOG_SHARE_TOKEN,
  INFO,
  PRODUCTS,
  allCatalogPaths,
  getInfoByPath,
  getProductByPath,
  indexableCatalogPaths,
} from "./catalog";
import { faqProductIds, productFaqs } from "./productFaqs";
import { productJsonLd } from "@/lib/seoJsonLd";
import { buildSitemap } from "@/lib/publicSitemap";
import { agentsCanonical } from "@/lib/agentsSeo";
import { imageAlt } from "@/lib/imageAlt";
import { phase3Destination } from "@/lib/phase3Redirects";
import seo from "./data/seo-overrides.json";

const TOKEN = CATALOG_SHARE_TOKEN;
const SLUG_RE = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;
const HEBREW = /[\u0590-\u05FF]/;
const FLAGSHIP = [
  "2682",
  "2679",
  "dt6359",
  "dt6362",
  "3236",
  "3237",
  "3238",
  "3486",
  "3242",
  "3240",
  "dt6246",
  "dt6337",
  "dt6222",
  "3298",
  "dt6759",
  "dt6730",
  "dt6539",
  "2683",
];
const IMAGELESS_INFO = [
  "p6577",
  "p6574",
  "p6572",
  "p6562",
  "p6558",
  "p6377",
  "p6376",
  "p6285",
  "p6148",
  "p6147",
  "p6144",
  "p6143",
  "g8135",
];

describe("Eilat attractions SEO phase 4", () => {
  it("adds original Hebrew FAQs and FAQPage JSON-LD on flagship products", () => {
    const ids = faqProductIds();
    assert.ok(ids.length >= 15, `only ${ids.length} FAQ products`);
    for (const id of FLAGSHIP) {
      assert.ok(PRODUCTS.some(product => product.id === id), id);
      const faqs = productFaqs(id);
      assert.ok(faqs.length >= 2 && faqs.length <= 3, id);
      for (const faq of faqs) {
        assert.match(faq.q, HEBREW, faq.q);
        assert.match(faq.a, HEBREW, faq.a);
        assert.equal(/\d{2,3}-\d{7}/.test(faq.a), false, faq.a);
      }
      const product = PRODUCTS.find(item => item.id === id)!;
      const ld = productJsonLd({
        name: product.seo?.h1 || product.name,
        url: agentsCanonical(product.path.split("/").filter(Boolean).slice(1)),
        price: null,
        crumbs: [{ name: "אטרקציות באילת", url: "https://www.0542444505.com/eilat-attractions" }],
        faqs,
      });
      const faqNode = (ld["@graph"] as Record<string, unknown>[]).find(node => node["@type"] === "FAQPage");
      assert.ok(faqNode, id);
      assert.equal((faqNode?.mainEntity as unknown[]).length, faqs.length, id);
    }
    const views = readFileSync("src/app/(content)/sochnim/views.tsx", "utf8");
    const ipad = readFileSync("src/app/ipad/ipadViews.tsx", "utf8");
    assert.match(views, /שאלות נפוצות/);
    assert.match(ipad, /שאלות נפוצות/);
    assert.match(views, /productFaqs/);
    const page = readFileSync("src/app/eilat-attractions/[[...slug]]/page.tsx", "utf8");
    assert.match(page, /faqs: productFaqs/);
  });

  it("migrates numeric /info/pXXXX guides to clean kebab-case slugs with single-hop 301s", async () => {
    const numeric = INFO.filter(info => /\/info\/p\d+$/.test(info.path) || /\/info\/g\d+$/.test(info.path));
    assert.equal(numeric.length, 0, numeric.map(info => info.path).join(","));
    assert.equal(INFO.filter(info => info.path.startsWith("/sochnim/info/")).length, 26);
    for (const info of INFO.filter(item => item.path.startsWith("/sochnim/info/"))) {
      const slug = info.path.split("/").pop() ?? "";
      assert.match(info.path, /^\/sochnim\/info\//, info.id);
      assert.match(slug, SLUG_RE, info.id);
      assert.equal(getInfoByPath(info.path)?.id, info.id);
    }
    assert.equal(getInfoByPath("/sochnim/info/p6577"), undefined);
    assert.equal(getInfoByPath("/sochnim/info/shahorat-canyon-loop-trail")?.id, "p6577");
    assert.ok(allCatalogPaths().includes("/sochnim/info/red-canyon-trail"));
    assert.equal(indexableCatalogPaths().some(path => /\/info\/p\d+/.test(path)), false);

    const sitemap = await buildSitemap();
    const urls = sitemap.map(entry => entry.url);
    assert.equal(urls.some(url => /\/info\/p\d+/.test(url)), false);
    assert.ok(urls.includes(agentsCanonical(["info", "shahorat-canyon-loop-trail"])));
    assert.ok(urls.includes(agentsCanonical(["info", "caves-dive-site"])));

    const cases: [string, string][] = [
      ["/eilat-attractions/info/p6577", "/eilat-attractions/info/shahorat-canyon-loop-trail"],
      [`/c/${TOKEN}/info/p6577`, "/eilat-attractions/info/shahorat-canyon-loop-trail"],
      ["/sochnim/info/p6577", "/sochnim/info/shahorat-canyon-loop-trail"],
      [`/ipad/${TOKEN}/info/p6577`, `/ipad/${TOKEN}/info/shahorat-canyon-loop-trail`],
      ["/eilat-attractions/info/p6143", "/eilat-attractions/info/neptune-tables-dive-site"],
      [`/c/${TOKEN}/info/p6555`, "/eilat-attractions/info/red-canyon-trail"],
    ];
    for (const [source, destination] of cases) {
      assert.equal(phase3Destination(source), destination, source);
      assert.equal(phase3Destination(destination), null, destination);
    }
    const nextConfig = readFileSync("next.config.mjs", "utf8");
    assert.equal(nextConfig.includes("phase3-redirects.json"), true);
    const middleware = readFileSync("src/middleware.ts", "utf8");
    assert.match(middleware, /phase3Destination/);
  });

  it("keeps a catalog image and Hebrew alt on the 13 guides that had no source photo", () => {
    for (const id of IMAGELESS_INFO) {
      const info = INFO.find(item => item.id === id);
      assert.ok(info, id);
      assert.ok(info!.images[0], id);
      const alt = imageAlt(info!.images[0], "");
      assert.match(alt, HEBREW, `${id} ${alt}`);
    }
  });

  it("keeps Goldstar, Heineken, and Nahal Gishron listings distinct", () => {
    const pairs: [string, string][] = [
      ["3425", "3426"],
      ["3427", "3428"],
      ["dt6343", "dt6341"],
    ];
    for (const [left, right] of pairs) {
      const a = PRODUCTS.find(product => product.id === left)!;
      const b = PRODUCTS.find(product => product.id === right)!;
      assert.ok(a && b, `${left}/${right}`);
      assert.notEqual(a.seo?.seoTitle, b.seo?.seoTitle, left);
      assert.notEqual(a.seo?.metaDescription, b.seo?.metaDescription, left);
      assert.notEqual(a.seo?.h1, b.seo?.h1, left);
      assert.notEqual(a.seo?.intro?.map(block => block.text).join("\n"), b.seo?.intro?.map(block => block.text).join("\n"), left);
      assert.equal(getProductByPath(a.path)?.id, left);
      assert.equal(getProductByPath(b.path)?.id, right);
    }
    const loop = INFO.find(info => info.id === "p6570")!;
    const ridge = INFO.find(info => info.id === "p6572")!;
    assert.notEqual(loop.seo?.seoTitle, ridge.seo?.seoTitle);
    assert.notEqual(seo.info.p6570.h1, seo.info.p6572.h1);
  });

  it("points iPad canonicals at the public attractions or lodging URL", () => {
    const ipad = readFileSync("src/app/ipad/[token]/[[...slug]]/page.tsx", "utf8");
    assert.match(ipad, /alternates: \{ canonical: agentsCanonical\(slug\) \}/);
    assert.equal(ipad.includes("/c/${CATALOG_SHARE_TOKEN}"), false);
    assert.equal(agentsCanonical(), "https://www.0542444505.com/eilat-attractions");
    assert.equal(agentsCanonical(["intro-dive-eilat"]), "https://www.0542444505.com/eilat-attractions/intro-dive-eilat");
    assert.equal(agentsCanonical(["info", "shahorat-canyon-loop-trail"]), "https://www.0542444505.com/eilat-attractions/info/shahorat-canyon-loop-trail");
    assert.equal(agentsCanonical(["marine-activity"]), "https://www.0542444505.com/eilat-attractions/marine-activity");
    assert.equal(agentsCanonical(["garden-suite"]), "https://www.0542444505.com/lodging");
    assert.equal(agentsCanonical(["accommodation-in-eilat"]), "https://www.0542444505.com/lodging");
    assert.match(ipad, /CATALOG_SHARE_TOKEN/);
    assert.equal(phase3Destination(`/ipad/${TOKEN}`), null);
    assert.equal(phase3Destination(`/ipad/${TOKEN}/accommodation-in-eilat`), "/lodging");
  });
});
