import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { describe, it } from "node:test";
import {
  CATALOG,
  CATALOG_SHARE_TOKEN,
  PRODUCTS,
  allCatalogPaths,
  getProductByPath,
  indexableCatalogPaths,
  isLodgingAttractionPath,
} from "./catalog";
import { buildSitemap } from "@/lib/publicSitemap";
import { agentsCanonical } from "@/lib/agentsSeo";
import { ATTRACTIONS_PATH, attractionHref } from "@/lib/homePage";
import { phase3Destination, phase3RedirectCount } from "@/lib/phase3Redirects";
import nextConfig from "../../../../next.config.mjs";

const SLUG_RE = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;
const TOKEN = CATALOG_SHARE_TOKEN;
const redirects = JSON.parse(readFileSync("src/app/(content)/sochnim/data/phase3-redirects.json", "utf8")) as {
  source: string;
  destination: string;
  statusCode: number;
}[];
const bySource = new Map(redirects.map(row => [row.source, row]));

function hop(source: string): string | undefined {
  return bySource.get(source)?.destination;
}

describe("Eilat attractions SEO phase 3", () => {
  it("gives every product a unique clean English kebab-case slug", () => {
    const slugs = PRODUCTS.map(product => product.path.split("/").pop() ?? "");
    assert.equal(new Set(slugs).size, slugs.length);
    for (const product of PRODUCTS) {
      const slug = product.path.split("/").pop() ?? "";
      assert.match(slug, SLUG_RE, product.id);
      assert.equal(product.path, `/sochnim/${slug}`, product.id);
      assert.equal(/\/dt\/|\/more\/\d|lawyers-|lawyer-|law360|kisus1|WorkshopsBoutique|PricelistItem/.test(product.path), false, product.path);
    }
    for (const path of Object.keys(CATALOG.categories)) {
      assert.equal(/\/more\/\d|WorkshopsBoutique/.test(path), false, path);
    }
  });

  it("keeps sitemap URLs on /eilat-attractions with no legacy or token catalog paths", async () => {
    const sitemap = await buildSitemap();
    const urls = sitemap.map(entry => entry.url);
    const attractionUrls = urls.filter(url => url.includes("/eilat-attractions"));
    assert.ok(attractionUrls.length >= 150, `only ${attractionUrls.length} attraction urls`);
    assert.equal(urls.some(url => url.includes("/dt/")), false);
    assert.equal(urls.some(url => url.includes("/more/")), false);
    assert.equal(urls.some(url => url.includes("lawyers-") || url.includes("lawyer-")), false);
    assert.equal(urls.some(url => url.includes(`/c/${TOKEN}`)), false);
    assert.equal(urls.some(url => url.includes("/accommodation-in-eilat")), false);
    assert.ok(urls.includes("https://www.0542444505.com/eilat-attractions"));
    assert.ok(urls.includes(agentsCanonical(["intro-dive-eilat"])));
    assert.ok(urls.includes(agentsCanonical(["red-canyon-hike"])));
    assert.equal(indexableCatalogPaths().some(isLodgingAttractionPath), false);
    assert.equal(ATTRACTIONS_PATH, "/eilat-attractions");
    assert.equal(attractionHref("/sochnim/intro-dive-eilat"), "/eilat-attractions/intro-dive-eilat");
  });

  it("301s every legacy public, staff, iPad, and deeptours URL in a single hop", async () => {
    const cases: [string, string][] = [
      [`/c/${TOKEN}`, "/eilat-attractions"],
      [`/c/${TOKEN}/marine-activity`, "/eilat-attractions/marine-activity"],
      [`/c/${TOKEN}/dt/6246`, "/eilat-attractions/red-canyon-hike"],
      [`/c/${TOKEN}/marine-activity/introductory-dive-in-eilat`, "/eilat-attractions/intro-dive-eilat"],
      [`/c/${TOKEN}/desert-trips/lawyers-two-hour-jeep-tour-in-eilat360`, "/eilat-attractions/jeep-tour-eilat-90-min"],
      [`/c/${TOKEN}/more/78`, "/eilat-attractions"],
      [`/c/${TOKEN}/dt/6315`, "/eilat-attractions"],
      ["/eilat-attractions/more/78", "/eilat-attractions"],
      ["/eilat-attractions/field-operations", "/eilat-attractions"],
      ["/deeptours/item/6315", "/eilat-attractions"],
      [`/c/${TOKEN}/desert-and-sea-packages/holyday-offers`, "/eilat-attractions/desert-and-sea-packages"],
      ["/sochnim/dt/6246", "/sochnim/red-canyon-hike"],
      ["/eilat-attractions/dt/6246", "/eilat-attractions/red-canyon-hike"],
      [`/ipad/${TOKEN}/dt/6246`, `/ipad/${TOKEN}/red-canyon-hike`],
      ["/deeptours/item/6246", "/eilat-attractions/red-canyon-hike"],
      ["/deeptours", "/eilat-attractions"],
      [`/c/${TOKEN}/rentals`, "/eilat-attractions"],
      [`/c/${TOKEN}/schools`, "/eilat-attractions"],
      [`/c/${TOKEN}/workshops/WorkshopsBoutique`, "/eilat-attractions/workshops"],
      [`/c/${TOKEN}/workshops/freediving`, "/eilat-attractions/workshops"],
      ["/eilat-attractions/desert-trips/PricelistItem19546549393241", "/eilat-attractions/jeep-tour-timna-park"],
      [`/c/${TOKEN}/accommodation-in-eilat`, "/lodging"],
      [`/c/${TOKEN}/accommodation-in-eilat/garden-suite`, "/lodging#garden-suite"],
      ["/eilat-attractions/accommodation-in-eilat", "/lodging"],
      ["/eilat-attractions/garden-suite", "/lodging#garden-suite"],
      ["/sochnim/accommodation-in-eilat/agas", "/lodging#agas"],
      [`/c/${TOKEN}/dt/6346`, "/eilat-attractions/desert-trips"],
    ];
    for (const [source, destination] of cases) {
      const row = bySource.get(source);
      assert.ok(row, source);
      assert.equal(row?.destination, destination, source);
      assert.equal(row?.statusCode, 301, source);
      assert.equal(phase3Destination(source), destination, source);
      assert.equal(phase3Destination(`${source}/`), destination, `${source}/`);
      const next = hop(destination.split("#")[0]);
      assert.equal(next, undefined, `${source} hops to ${destination} then ${next}`);
    }
    assert.equal(phase3Destination(`/c/${TOKEN}/intro-dive-eilat`), "/eilat-attractions/intro-dive-eilat");
    assert.equal(phase3Destination("/eilat-attractions/intro-dive-eilat"), null);
    assert.ok(phase3RedirectCount() >= 1200, `middleware map ${phase3RedirectCount()}`);
    const nextConfigSource = readFileSync("next.config.mjs", "utf8");
    const middlewareSource = readFileSync("src/middleware.ts", "utf8");
    assert.equal(nextConfigSource.includes("phase3-redirects.json"), true);
    assert.match(middlewareSource, /phase3Destination/);
    assert.match(middlewareSource, /NextResponse\.redirect/);
    assert.match(middlewareSource, /301/);
    const staticRedirects = (await nextConfig.redirects?.()) ?? [];
    assert.ok(staticRedirects.length < 900, `next.config redirects ${staticRedirects.length}`);
    assert.ok(staticRedirects.length > 0);
    assert.equal(redirects.at(-1)?.source, `/c/${TOKEN}/:path*`);
    assert.equal(redirects.at(-1)?.destination, "/eilat-attractions/:path*");
  });

  it("keeps iPad, share tokens, and live catalog lookups working on the clean paths", () => {
    assert.equal(getProductByPath("/sochnim/intro-dive-eilat")?.id, "2682");
    assert.equal(getProductByPath("/sochnim/red-canyon-hike")?.id, "dt6246");
    assert.ok(allCatalogPaths().includes("/sochnim/info/shahorat-canyon-loop-trail"));
    assert.ok(allCatalogPaths().includes("/eilat-attractions") === false);
    const ipad = readFileSync("src/app/ipad/[token]/[[...slug]]/page.tsx", "utf8");
    assert.match(ipad, /\/ipad\/\$\{CATALOG_SHARE_TOKEN\}/);
    assert.match(ipad, /agentsCanonical/);
    const share = readFileSync("src/app/s/[token]/page.tsx", "utf8");
    assert.match(share, /getProductByToken/);
    const robots = readFileSync("src/app/robots.ts", "utf8");
    assert.match(robots, /\/eilat-attractions/);
    const canonical = readFileSync("src/lib/agentsSeo.ts", "utf8");
    assert.match(canonical, /\/eilat-attractions/);
    assert.equal(canonical.includes(`/c/${TOKEN}`), false);
  });
});
