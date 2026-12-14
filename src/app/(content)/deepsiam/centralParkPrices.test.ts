import assert from "node:assert/strict";
import test from "node:test";
import { CENTRAL_PARK_PRICE } from "./centralPark";
import { centralParkPriceText, nightlyShekelsFromPublicHtml } from "./centralParkPrices";

test("nightly price is only the published starting-from sentence", () => {
  assert.equal(nightlyShekelsFromPublicHtml("מחיר סוויטת Royal הוא החל מ-₪356 ללילה. המחיר הסופי"), 356);
  assert.equal(nightlyShekelsFromPublicHtml("החל מ-₪361 ללילה"), 361);
  assert.equal(nightlyShekelsFromPublicHtml("מחיר סוויטת Garden: [מחיר – לאישור רודריגו]."), null);
  assert.equal(nightlyShekelsFromPublicHtml('"lowPrice": 288, "highPrice": "360.00"'), null);
  assert.equal(nightlyShekelsFromPublicHtml(""), null);
});

test("missing price stays the approval line", () => {
  assert.equal(centralParkPriceText(null), CENTRAL_PARK_PRICE);
  assert.equal(centralParkPriceText(356), "החל מ-₪356 ללילה");
});
