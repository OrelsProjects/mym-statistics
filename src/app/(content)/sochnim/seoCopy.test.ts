import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { describe, it } from "node:test";
import seo from "./data/seo-overrides.json";
import catalog from "./data/catalog.json";
import merged from "./data/merged.json";

const publicCreditFiles = [
  "src/app/(content)/sochnim/pages.tsx",
  "src/app/(content)/sochnim/views.tsx",
  "src/app/ipad/ipadViews.tsx",
];
const publicCredits = ["התוכן הועתק מהדפים הפומביים של sochnim.net", "המקור באתר", "לפתיחה ב-sochnim.net", "מתוך אתר דיפ טורס"];

const products = { ...catalog.products, ...merged.products };
const banned = ["הסוכנים", "אטנלנטיס", "ארועי חוף", "פרטים ומחיר לצרכן בקטלוג", "תוספת שאפשר לצרף לאירוע או למסיבה בחוף קיסוס"];

describe("Eilat attractions SEO copy", () => {
  it("covers every catalog product, live category, and info page", () => {
    assert.equal(Object.keys(seo.products).length, Object.keys(products).length);
    for (const id of Object.keys(products)) assert.ok(seo.products[id as keyof typeof seo.products], id);
    for (const [path, category] of Object.entries(catalog.categories)) {
      if (!("missing" in category && category.missing)) assert.ok(seo.categories[path as keyof typeof seo.categories], path);
    }
    for (const id of Object.keys(merged.info)) assert.ok(seo.info[id as keyof typeof seo.info], id);
  });

  it("keeps product intros unique and free of leftover brand or template copy", () => {
    const seen = new Map<string, string>();
    const blob = JSON.stringify(seo);
    for (const phrase of banned) assert.equal(blob.includes(phrase), false, phrase);
    for (const [id, entry] of Object.entries(seo.products)) {
      const text = entry.intro.map(block => block.text).join("\n");
      assert.ok(text.length > 40, id);
      assert.equal(seen.has(text), false, `${id} duplicates ${seen.get(text)}`);
      seen.set(text, id);
    }
  });

  it("differentiates the duplicate beer and Gesheron listings by the catalog facts", () => {
    assert.match(products["3425"].name, /35/);
    assert.match(products["3426"].name, /42/);
    assert.match(products["3427"].name, /40/);
    assert.match(products["3428"].name, /45/);
    assert.match(products.dt6343.name, /210/);
    assert.match(products.dt6341.name, /הרים/);
    assert.equal(seo.products["3425"].h1.includes("35"), true);
    assert.equal(seo.products.dt6341.h1.includes("הרים"), true);
  });

  it("does not render sochnim.net or deeptours.co.il source credits on public attraction pages", () => {
    for (const file of publicCreditFiles) {
      const source = readFileSync(file, "utf8");
      for (const phrase of publicCredits) assert.equal(source.includes(phrase), false, `${file}: ${phrase}`);
    }
    const deepsiam = readFileSync("src/app/(content)/deepsiam/pages.tsx", "utf8");
    assert.equal(deepsiam.includes("התוכן הועתק מהדפים הפומביים של deepsiam.co.il"), true);
  });

  it("does not list the five retired diving products on marine-activity", () => {
    const marineIds = [
      ...(catalog.categories["/sochnim/marine-activity"].products ?? []),
      ...(merged.adds["/sochnim/marine-activity"] ?? []),
    ];
    const retired = [
      { id: "dt6616", title: "קורס נייטרוקס" },
      { id: "dt6146", title: "סלע משה" },
      { id: "dt6141", title: "אטלנטיס" },
      { id: "dt6613", title: "קורס צלילה באילת" },
      { id: "dt6609", title: "חבילת קורס צלילה 1+2" },
    ];
    for (const item of retired) {
      assert.equal(marineIds.includes(item.id), false, item.id);
    }
    assert.equal("dt6616" in products, false);
    assert.equal("dt6146" in products, false);
    assert.equal("dt6141" in products, false);
    assert.equal("dt6613" in products, false);
    assert.equal(products.dt6609.name, "חבילת קורס צלילה 1+2");
    assert.deepEqual(products.dt6609.categories, ["/sochnim/desert-and-sea-packages"]);
    assert.equal((merged.adds["/sochnim/desert-and-sea-packages"] ?? []).includes("dt6609"), true);
    const marineNames = marineIds.map(id => products[id as keyof typeof products]?.name);
    for (const title of ["קורס נייטרוקס", "סלע משה", "אטלנטיס", "אטנלנטיס", "קורס צלילה באילת", "חבילת קורס צלילה", "חבילת קורס צלילה 1+2"]) {
      assert.equal(marineNames.includes(title), false, title);
    }
  });

  it("does not list the retired Tomcar trips on desert-trips", () => {
    const desertIds = [
      ...(catalog.categories["/sochnim/desert-trips"].products ?? []),
      ...(merged.adds["/sochnim/desert-trips"] ?? []),
    ];
    const retired = [
      { id: "dt6346", title: "טיול תומקארים – 4 משתתפים בערבה הדרומית" },
      { id: "dt6345", title: "טיול תומקארים זוגי בערבה הדרומית" },
    ];
    for (const item of retired) {
      assert.equal(desertIds.includes(item.id), false, item.id);
      assert.equal(item.id in products, false, item.id);
      assert.equal(item.id in seo.products, false, item.id);
    }
    const desertNames = desertIds.map(id => products[id as keyof typeof products]?.name);
    for (const title of ["טיול תומקארים – 4 משתתפים", "טיול תומקארים – 4 משתתפים בערבה הדרומית", "טיול תומקארים זוגי", "טיול תומקארים זוגי בערבה הדרומית"]) {
      assert.equal(desertNames.includes(title), false, title);
    }
    const desertCopy = JSON.stringify(seo.categories["/sochnim/desert-trips"]);
    assert.equal(desertCopy.includes("תומקאר"), false);
    assert.equal(desertCopy.includes("טומקאר"), false);
  });
});
