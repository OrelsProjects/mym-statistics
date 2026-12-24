import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { describe, it } from "node:test";
import {
  PRODUCTS,
  getCategory,
  getProductByPath,
  isCancelledProduct,
  listedProductsOf,
} from "./catalog";
import { CENTRAL_PARK_UNITS } from "./centralPark";
import seoOverrides from "./data/seo-overrides.json";
import readableSlugs from "./data/readable-slugs.json";

const SEO = seoOverrides as unknown as {
  products: Record<string, { seoTitle: string; metaDescription: string; h1: string; short?: string; description?: { text: string }[] }>;
  categories: Record<string, { h1: string; intro?: { text: string }[] }>;
};
const SLUGS = readableSlugs as Record<string, string>;

const AUDIT_PATHS = [
  "/deepsiam/diving-school/technical/PricelistItem10986377072279",
  "/deepsiam/equipment/CCR/rebreathers/PricelistItem4055921082181",
  "/deepsiam/equipment/CCR/rebreathers/PricelistItem5146278722177",
  "/deepsiam/equipment/clothing/PricelistItem10952096741857",
  "/deepsiam/equipment/computers/teric",
  "/deepsiam/equipment/computers/veo-4-watch-wrst-black",
  "/deepsiam/equipment/MERCHANDIZE/PricelistItem17543878992655",
  "/deepsiam/equipment/clothing/PricelistItem7490374341763",
  "/deepsiam/equipment/computers/PricelistItem3686635012599",
  "/deepsiam/equipment/bcd/PricelistItem2125380822732",
  "/deepsiam/equipment/clothing/PricelistItem4344561522332",
  "/deepsiam/diving-school/technical/artplus",
  "/deepsiam/equipment/bcd/biolite",
  "/deepsiam/equipment/clothing/PricelistItem20082349321858",
  "/deepsiam/equipment/clothing/PricelistItem9016308892413",
  "/deepsiam/equipment/computers/PricelistItem12876485952166",
  "/deepsiam/equipment/computers/PricelistItem3919107342167",
  "/deepsiam/equipment/BOOK/PricelistItem16213981282284",
  "/deepsiam/equipment/breathing-systems/PricelistItem12247712412640",
  "/deepsiam/equipment/clothing/booties-soft",
  "/deepsiam/equipment/breathing-systems/PricelistItem16036017372667",
  "/deepsiam/equipment/clothing/PricelistItem15094306032651",
  "/deepsiam/equipment/clothing/PricelistItem16879305341868",
  "/deepsiam/equipment/clothing/PricelistItem17369294832412",
  "/deepsiam/equipment/clothing/PricelistItem5472770571590",
  "/deepsiam/equipment/computers/perdix-2",
  "/deepsiam/diving-school/technical/PricelistItem1484148332226",
  "/deepsiam/diving-school/technical/PricelistItem16383317982159",
  "/deepsiam/equipment/bcd/PricelistItem10252995852295",
  "/deepsiam/equipment/bcd/oceansport",
  "/deepsiam/equipment/bcd/stainless-steel-back-plate",
  "/deepsiam/equipment/clothing/PricelistItem8887344011653",
  "/deepsiam/equipment/computers/geo-4",
  "/deepsiam/equipment/bcd/PricelistItem15382440131696",
  "/deepsiam/equipment/clothing/PricelistItem14468928171677",
  "/deepsiam/equipment/clothing/PricelistItem17718220892658",
  "/deepsiam/equipment/BOOK/PricelistItem15696981142351",
  "/deepsiam/equipment/bcd/PricelistItem4959987602421",
  "/deepsiam/equipment/clothing/PricelistItem18591734952653",
  "/deepsiam/equipment/clothing/PricelistItem9420489241661",
  "/deepsiam/diving-school/technical/PricelistItem8008992272228",
  "/deepsiam/diving-school/technical/trimix",
  "/deepsiam/equipment/bcd/dt-wing-50lb",
  "/deepsiam/equipment/breathing-systems/PricelistItem16773045051603",
  "/deepsiam/equipment/clothing/PricelistItem12135398522652",
  "/deepsiam/equipment/diving-suits/wetsuits/kids/PricelistItem4351624002578",
  "/deepsiam/equipment/bcd/PricelistItem15223140652574",
  "/deepsiam/equipment/diving-suits/wetsuits/kids/PricelistItem8865986492740",
  "/deepsiam/equipment/clothing/PricelistItem19578358391859",
  "/deepsiam/equipment/clothing/PricelistItem6816668282411",
  "/deepsiam/equipment/masks/masks-extras/PricelistItem12912347461694",
  "/deepsiam/diving-school/technical/normoxicplus",
  "/deepsiam/equipment/bcd/single-tank-adapter",
  "/deepsiam/diving-school/technical/PricelistItem4526975431950",
  "/deepsiam/equipment/clothing/PricelistItem4810564142081",
  "/deepsiam/promotions/lina-pratit/central-park-royal",
];

const COPIED_MARKERS = [
  "ה-Teric מצויד במסך צבעוני גדול וברור",
  "מסך צבעוני TFT LCD:",
  "ניאופרן Everflex: חומר גמיש ועמיד",
  "עיצוב צד-הרכבה: מאפשר זרימה הידרודינמית אופטימלית",
  "ל-CCR: מדריך CCR תיירותי או מוסמך בכיר יותר",
  "המרפסות הן גם המקום היחיד בדירה שבו מותר לעשן.",
];

function words(text: string) {
  return text.trim().split(/\s+/).filter(Boolean).length;
}

function liveShopProducts() {
  return PRODUCTS.filter(product =>
    (product.categories ?? []).some(path => path.startsWith("/deepsiam/equipment"))
    && !(product.categories ?? []).some(path => path.includes("old_shop_stuff"))
    && !isCancelledProduct(product),
  );
}

describe("Deep Siam P2 phase 2 duplicate rewrites and thin shop copy", () => {
  it("maps all 56 audit URLs to live pages and rewrites the copied source sentences", () => {
    assert.equal(AUDIT_PATHS.length, 56);
    let live = 0;
    for (const oldPath of AUDIT_PATHS) {
      const path = SLUGS[oldPath] ?? oldPath;
      if (path === "/deepsiam/promotions/lina-pratit/central-park-royal") {
        const royal = CENTRAL_PARK_UNITS.find(unit => unit.path === path);
        assert.ok(royal, path);
        const blob = JSON.stringify(royal);
        assert.equal(blob.includes("המרפסות הן גם המקום היחיד בדירה שבו מותר לעשן."), false);
        assert.equal(blob.includes("מה מייחד את סוויטת Royal?"), false);
        live += 1;
        continue;
      }
      const product = getProductByPath(path);
      assert.ok(product, `${oldPath} -> ${path}`);
      const entry = SEO.products[product!.id];
      assert.ok(entry?.description?.length, product!.id);
      const blob = [entry.short, ...(entry.description ?? []).map(block => block.text)].join("\n");
      for (const marker of COPIED_MARKERS) {
        assert.equal(blob.includes(marker), false, `${product!.id} ${marker}`);
      }
      live += 1;
    }
    assert.equal(live, 56);
  });

  it("keeps live equipment copy above the thin-page threshold and diversifies shop templates", () => {
    const blob = readFileSync("src/app/(content)/deepsiam/data/seo-overrides.json", "utf8");
    assert.equal(blob.includes("לDeep Siam"), false);
    assert.equal(blob.includes("שנירקול"), false);
    assert.equal(blob.includes("שנירקלים"), false);
    assert.equal(blob.includes("אפשר להזמין דרך כפתור הרכישה, ולכל שאלה על המוצר אנחנו זמינים בטלפון 054-2444505."), false);
    assert.equal(blob.includes("/c/"), false);

    for (const product of liveShopProducts()) {
      const entry = SEO.products[product.id];
      assert.ok(entry, product.id);
      const text = [entry.h1, entry.short, ...(entry.description ?? []).map(block => block.text)].join(" ");
      assert.equal(words(text) >= 80, true, `${product.id} ${words(text)}`);
      assert.equal(/נעל צלילה עם סוליה/.test(text) && !/נעל|boot|bootie|rockboot/i.test(`${product.name} ${product.path} ${entry.h1}`), false, product.id);
    }

    for (const [path, entry] of Object.entries(SEO.categories)) {
      if (!path.startsWith("/deepsiam/equipment") || path.includes("old_shop_stuff")) continue;
      if (!getCategory(path) || getCategory(path)?.missing) continue;
      const text = [entry.h1, ...(entry.intro ?? []).map(block => block.text)].join(" ");
      assert.equal(words(text) >= 80, true, `${path} ${words(text)}`);
      const category = getCategory(path)!;
      const count = listedProductsOf(category).length;
      if (count > 0) assert.match(text, new RegExp(String(count)));
    }
  });
});
