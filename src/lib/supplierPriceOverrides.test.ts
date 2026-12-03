import assert from "node:assert/strict";
import test from "node:test";
import type { SimplePriceList } from "../app/(content)/prices/priceLists";
import { applySupplierOverrides, parseShekelPrice, supplierLineId } from "./supplierPriceOverrides";

const list: SimplePriceList = {
  id: "suppliers-2026",
  kind: "simple",
  title: "test",
  groups: [
    {
      title: "ג'יפים 3 שעות",
      rows: [{ id: "jeeps-3h-haibar", text: "7 משתתפים 950 שקל חי בר", label: "7 משתתפים חי בר", price: "950" }],
    },
    {
      title: "ספורט ימי",
      rows: [{ id: "watersport-attraction", text: "אטרקציה אחת 65 רבע שעה" }],
    },
  ],
};

test("explicit row ids are used as override keys", () => {
  assert.equal(supplierLineId("ג'יפים 3 שעות", list.groups[0].rows[0], 0), "jeeps-3h-haibar");
});

test("an override replaces the generated price and keeps the label", () => {
  const next = applySupplierOverrides(list, new Map([["jeeps-3h-haibar", 999]]));
  const row = next.groups[0].rows[0];
  assert.equal(row.price, "999");
  assert.equal(row.label, "7 משתתפים חי בר");
  assert.equal(row.id, "jeeps-3h-haibar");
});

test("an override can add a price to a line that had none", () => {
  const next = applySupplierOverrides(list, new Map([["watersport-attraction", 65]]));
  const row = next.groups[1].rows[0];
  assert.equal(row.price, "65");
  assert.equal(row.label, "אטרקציה אחת 65 רבע שעה");
});

test("parseShekelPrice accepts whole shekels only", () => {
  assert.equal(parseShekelPrice("950"), 950);
  assert.equal(parseShekelPrice("1,200"), 1200);
  assert.equal(parseShekelPrice("9.5"), undefined);
  assert.equal(parseShekelPrice(-1), undefined);
});
