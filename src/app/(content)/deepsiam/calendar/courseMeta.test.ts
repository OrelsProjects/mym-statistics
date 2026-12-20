import assert from "node:assert/strict";
import test from "node:test";
import { COURSE_META, DIVE_META, FALLBACK_META } from "./courseMeta";
import catalog from "../data/catalog.json";

type CatalogProduct = { path: string; thumb: string | null };
const PRODUCTS = Object.values((catalog as { products: Record<string, CatalogProduct> }).products);

/** Public "זכאי הנחה" prices read from the matching deepsiam.co.il product pages. */
const ELIGIBLE: Record<string, string> = {
  ow12: "₪1,641.00",
  ow1: "₪1,592.00",
  ow2: "₪872.00",
  nitrox: "₪498.00",
  buoyancy: "₪1,650.00",
  deep: "₪2,250.00",
  nav: "₪1,650.00",
  wreck: "₪2,750.00",
  rescue: "₪2,750.00",
  night: "₪2,145.00",
  scooter: "₪1,450.00",
  sidemount: "₪2,240.00",
  search: "₪2,750.00",
  drysuit: "₪1,375.00",
  ai: "₪5,000.00",
  dm: "₪7,900.00",
  idc: "₪10,700.00",
  ccr: "₪5,500.00",
  tech: "₪2,560.00",
  intro: "₪290.40",
  refresher: "₪215.00",
  guided: "₪182.00",
};

const REGULAR: Record<string, string> = {
  ow12: "₪2,051.25",
  ow1: "₪1,990.00",
  ow2: "₪1,090.00",
  nitrox: "₪622.50",
  buoyancy: "₪2,062.50",
  deep: "₪2,812.50",
  nav: "₪2,062.50",
  wreck: "₪3,437.50",
  rescue: "₪3,437.50",
  night: "₪2,681.25",
  scooter: "₪1,812.50",
  sidemount: "₪2,800.00",
  search: "₪3,437.50",
  drysuit: "₪1,718.75",
  ai: "₪6,250.00",
  dm: "₪9,875.00",
  idc: "₪13,375.00",
  ccr: "₪6,875.00",
  tech: "₪3,200.00",
  intro: "₪363.00",
  refresher: "₪268.75",
  guided: "₪227.50",
};

test("calendar starting prices are the public eligible-discount amounts", () => {
  const items = { ...COURSE_META, ...DIVE_META };
  assert.deepEqual(Object.keys(items).sort(), Object.keys(ELIGIBLE).sort());
  for (const [key, price] of Object.entries(ELIGIBLE)) {
    assert.equal(items[key].p, price, key);
    assert.notEqual(items[key].p, REGULAR[key], key);
    assert.match(items[key].buy, /^https:\/\/deepsiam\.co\.il\//);
  }
  assert.equal(FALLBACK_META.p, "");
});

test("calendar activity photos are the original 054 catalog thumbs", () => {
  const items = { ...COURSE_META, ...DIVE_META };
  for (const [key, meta] of Object.entries(items)) {
    const product = PRODUCTS.find(item => item.path === meta.details);
    assert.ok(product, key);
    assert.equal(meta.img, product?.thumb, key);
    assert.match(meta.img, /^https:\/\/deepsiam\.co\.il\/uploads\/public\/deep_siam\//);
  }
});
