import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { englishCoreEnPaths, englishCoreHePaths, enPathFromHe, isEnglishCoreHePath } from "@/lib/deepsiamEnPaths";
import { allEnCopyPaths, enCopy } from "./copy";
import { buildSitemap } from "@/lib/publicSitemap";
import { deepsiamCanonical } from "@/lib/agentsSeo";

const HEBREW = /[\u0590-\u05FF]/;

describe("English Deep Siam core pages", () => {
  it("covers exactly 131 Hebrew core paths and matching English URLs", () => {
    const he = englishCoreHePaths();
    const en = englishCoreEnPaths();
    assert.equal(he.length, 131);
    assert.equal(en.length, 131);
    assert.equal(he.includes("/deepsiam/equipment"), false);
    assert.equal(he.some(path => path.startsWith("/deepsiam/equipment/")), false);
    assert.equal(he.includes("/deepsiam/promotions/jacobeilat"), false);
    assert.equal(enPathFromHe("/deepsiam"), "/en/deepsiam");
    assert.equal(isEnglishCoreHePath("/deepsiam/equipment/fins"), false);
  });

  it("has unique English SEO copy with no Hebrew leftovers", () => {
    const paths = englishCoreHePaths();
    assert.equal(allEnCopyPaths().length, 131);
    const titles = new Set<string>();
    const descriptions = new Set<string>();
    const h1s = new Set<string>();
    for (const path of paths) {
      const copy = enCopy(path);
      assert.ok(copy, path);
      assert.equal(HEBREW.test(JSON.stringify(copy)), false, path);
      assert.ok(copy!.imageAlt.trim(), path);
      assert.equal(titles.has(copy!.seoTitle), false, copy!.seoTitle);
      assert.equal(descriptions.has(copy!.metaDescription), false, copy!.metaDescription);
      assert.equal(h1s.has(copy!.h1), false, copy!.h1);
      titles.add(copy!.seoTitle);
      descriptions.add(copy!.metaDescription);
      h1s.add(copy!.h1);
    }
  });

  it("adds all 131 English URLs to the sitemap and keeps Hebrew URLs", async () => {
    const sitemap = await buildSitemap();
    const urls = sitemap.map(entry => entry.url);
    for (const path of englishCoreEnPaths()) assert.equal(urls.includes(deepsiamCanonical(path)), true, path);
    for (const path of englishCoreHePaths()) assert.equal(urls.includes(deepsiamCanonical(path)), true, path);
    assert.equal(urls.some(url => url.includes("/en/deepsiam/equipment")), false);
  });
});
