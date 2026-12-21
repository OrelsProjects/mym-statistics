import assert from "node:assert/strict";
import { describe, it } from "node:test";
import seo from "./data/seo-overrides.json";
import catalog from "./data/catalog.json";
import merged from "./data/merged.json";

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
    assert.equal(products.dt6141.name, "אטלנטיס");
    assert.equal(seo.products["3425"].h1.includes("35"), true);
    assert.equal(seo.products.dt6341.h1.includes("הרים"), true);
  });
});
