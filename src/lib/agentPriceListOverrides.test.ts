import assert from "node:assert/strict";
import test from "node:test";
import type { PriceList } from "../app/(content)/prices/priceLists";
import { agentPriceLineId, applyAgentPriceOverrides, parseListPrice, setAgentPriceOnList } from "./agentPriceListOverrides";

const item = {
  name: "צלילת היכרות באילת",
  link: "https://sochnim.net/he/marine-activity/introductory-dive-in-eilat.html",
  image: null,
  short: "",
  details: [],
  prices: [["180"], [], []],
  min: [],
  notes: [],
};

const list: PriceList = {
  id: "sochnim-2026-11-23",
  title: "test",
  categories: [{ id: "sea", title: "ים", declaredCount: 1, priceColumns: ["מחיר לאדם (₪)", "א", "ב"], minLabel: null, sections: [{ title: null, items: [item] }] }],
};

test("line ids are based on the product path, column and line", () => {
  assert.equal(
    agentPriceLineId(item, 0, 0),
    "/he/marine-activity/introductory-dive-in-eilat.html::0::0",
  );
});

test("an override replaces only that cell", () => {
  const next = applyAgentPriceOverrides(list, new Map([["/he/marine-activity/introductory-dive-in-eilat.html::0::0", "200"]]));
  assert.equal(next.categories[0].sections[0].items[0].prices[0][0], "200");
  assert.equal(list.categories[0].sections[0].items[0].prices[0][0], "180");
});

test("setAgentPriceOnList updates the matching cell", () => {
  const next = setAgentPriceOnList(list, "/he/marine-activity/introductory-dive-in-eilat.html::0::0", "190");
  assert.equal(next.categories[0].sections[0].items[0].prices[0][0], "190");
});

test("parseListPrice allows whole shekels and two decimals", () => {
  assert.equal(parseListPrice("180"), "180");
  assert.equal(parseListPrice("1,200"), "1200");
  assert.equal(parseListPrice("172.8"), "172.8");
  assert.equal(parseListPrice("9.555"), undefined);
  assert.equal(parseListPrice("x"), undefined);
});
