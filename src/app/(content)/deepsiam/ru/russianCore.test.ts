import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { englishCoreHePaths } from "@/lib/deepsiamEnPaths";
import { russianCoreHePaths, russianCoreRuPaths, ruPathFromHe, isRussianCoreHePath, russianCheckoutUrl } from "@/lib/deepsiamRuPaths";
import { languageCounterpart } from "@/lib/deepsiamEnPaths";
import { coreHreflang } from "@/lib/deepsiamLocale";
import { allRuCopyPaths, ruCopy } from "./copy";
import { buildSitemap } from "@/lib/publicSitemap";
import { deepsiamCanonical } from "@/lib/agentsSeo";
import { readFileSync } from "node:fs";

const HEBREW = /[\u0590-\u05FF]/;
const CYRILLIC = /[\u0400-\u04FF]/;

describe("Russian Deep Siam core pages", () => {
  it("covers exactly the same 131 Hebrew core paths as English", () => {
    const he = russianCoreHePaths();
    const ru = russianCoreRuPaths();
    assert.equal(he.length, 131);
    assert.equal(ru.length, 131);
    assert.deepEqual(he, englishCoreHePaths());
    assert.equal(he.includes("/deepsiam/equipment"), false);
    assert.equal(he.includes("/deepsiam/promotions/jacobeilat"), false);
    assert.equal(ruPathFromHe("/deepsiam"), "/ru/deepsiam");
    assert.equal(isRussianCoreHePath("/deepsiam/equipment/fins"), false);
  });

  it("has unique Russian SEO copy with Cyrillic and no Hebrew leftovers", () => {
    const paths = russianCoreHePaths();
    assert.equal(allRuCopyPaths().length, 131);
    const titles = new Set<string>();
    const descriptions = new Set<string>();
    const h1s = new Set<string>();
    for (const path of paths) {
      const copy = ruCopy(path);
      assert.ok(copy, path);
      assert.equal(HEBREW.test(JSON.stringify(copy)), false, path);
      assert.equal(CYRILLIC.test(copy!.seoTitle + copy!.metaDescription + copy!.h1 + copy!.imageAlt), true, path);
      assert.ok(copy!.imageAlt.trim(), path);
      assert.equal(titles.has(copy!.seoTitle), false, copy!.seoTitle);
      assert.equal(descriptions.has(copy!.metaDescription), false, copy!.metaDescription);
      assert.equal(h1s.has(copy!.h1), false, copy!.h1);
      titles.add(copy!.seoTitle);
      descriptions.add(copy!.metaDescription);
      h1s.add(copy!.h1);
    }
  });

  it("adds all 131 Russian URLs to the sitemap and keeps Hebrew and English URLs", async () => {
    const sitemap = await buildSitemap();
    const urls = sitemap.map(entry => entry.url);
    for (const path of russianCoreRuPaths()) assert.equal(urls.includes(deepsiamCanonical(path)), true, path);
    for (const path of englishCoreHePaths()) assert.equal(urls.includes(deepsiamCanonical(path)), true, path);
    assert.equal(urls.some(url => url.includes("/ru/deepsiam/equipment")), false);
  });

  it("builds bidirectional he/en/ru/x-default hreflang for core pages", () => {
    const langs = coreHreflang("/deepsiam/diving-school/basic-courses/ow");
    assert.ok(langs);
    assert.equal(langs!.he, "https://www.0542444505.com/deepsiam/diving-school/basic-courses/ow");
    assert.equal(langs!.en, "https://www.0542444505.com/en/deepsiam/diving-school/basic-courses/ow");
    assert.equal(langs!.ru, "https://www.0542444505.com/ru/deepsiam/diving-school/basic-courses/ow");
    assert.equal(langs!["x-default"], langs!.he);
    assert.equal(coreHreflang("/deepsiam/equipment"), null);
  });

  it("switches languages to the exact counterpart on core pages", () => {
    const trio = languageCounterpart("/en/deepsiam/insurance");
    assert.deepEqual(trio, {
      he: "/deepsiam/insurance",
      en: "/en/deepsiam/insurance",
      ru: "/ru/deepsiam/insurance",
    });
    assert.equal(languageCounterpart("/deepsiam/equipment"), null);
  });
});

describe("Russian Deep Siam checkout URLs", () => {
  it("maps deepsiam.co.il/he purchase links to /en and leaves other checkout hosts unchanged", () => {
    assert.equal(
      russianCheckoutUrl("https://deepsiam.co.il/he/scuba-diving/diving-with-instructor/Introductory/full-intro.html?execute=addToCart"),
      "https://deepsiam.co.il/en/scuba-diving/diving-with-instructor/Introductory/full-intro.html?execute=addToCart",
    );
    assert.equal(
      russianCheckoutUrl("https://insurance.idive.co.il/Insurance/Buy?agentid=21627&onlyOneInsurance=1533"),
      "https://insurance.idive.co.il/Insurance/Buy?agentid=21627&onlyOneInsurance=1533",
    );
  });

  it("uses the Russian checkout mapper only on Russian Deep Siam views", () => {
    const russian = readFileSync("src/app/(content)/deepsiam/ru/views.tsx", "utf8");
    const hebrew = readFileSync("src/app/(content)/deepsiam/views.tsx", "utf8");
    assert.match(russian, /russianCheckoutUrl\(cartUrl\(p\)\)/);
    assert.equal(hebrew.includes("russianCheckoutUrl"), false);
  });

  it("reuses the Deep Siam homepage layout with Russian copy and LTR direction", () => {
    const russian = readFileSync("src/app/(content)/deepsiam/ru/views.tsx", "utf8");
    const concept = readFileSync("src/app/(content)/deepsiam/DeepSiamConcept.tsx", "utf8");
    assert.match(russian, /<DeepSiamConcept/);
    assert.match(russian, /locale="ru"/);
    assert.match(concept, /Календарь курсов/);
    assert.match(concept, /Поиск по всему каталогу/);
    assert.match(concept, /dir=\{ltr \? "ltr" : "rtl"\}/);
  });
});
