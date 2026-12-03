import assert from "node:assert/strict";
import test from "node:test";
import type { SimplePriceList } from "../app/(content)/prices/priceLists";
import suppliers from "../app/(content)/prices/data/suppliers-2026.json";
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

test("an override keeps a row note", () => {
  const withNote: SimplePriceList = {
    id: "suppliers-2026",
    kind: "simple",
    title: "test",
    groups: [
      {
        title: "הדרכות",
        rows: [{ id: "npa-guide-short-day", text: "יום הדרכה קצר למדריך 725 שקל", label: "יום הדרכה קצר למדריך", price: "725", note: "קניון האדום" }],
      },
    ],
  };
  const next = applySupplierOverrides(withNote, new Map([["npa-guide-short-day", 800]]));
  const row = next.groups[0].rows[0];
  assert.equal(row.price, "800");
  assert.equal(row.note, "קניון האדום");
  assert.equal(row.label, "יום הדרכה קצר למדריך");
});

test("Parks Authority rows in the suppliers list keep their explicit ids", () => {
  const list = suppliers as SimplePriceList;
  const group = list.groups.find(g => g.supplier === "רשות הטבע והגנים");
  assert.ok(group);
  assert.equal(supplierLineId(group.title, group.rows[0], 0), "npa-guide-short-day");
  assert.equal(supplierLineId(group.title, group.rows[1], 1), "npa-guide-1-2h");
  assert.equal(group.rows[0].price, "725");
  assert.equal(group.rows[1].price, "330");
});

test("Kisuski 2027 supplier uses only agent prices and column A descriptions", () => {
  const list = suppliers as SimplePriceList;
  const groups = list.groups.filter(g => g.supplier === "מחירון קיסוסקי 2027");
  assert.deepEqual(groups.map(g => [g.title, g.rows.length]), [
    ["בר משקאות", 4],
    ["שוברים ושתייה", 14],
    ["פריצות ועמדות", 8],
    ["ארוחות וערבי קבוצות", 5],
    ["תוספות", 4],
  ]);
  const rows = groups.flatMap(g => g.rows);
  assert.equal(rows.length, 35);
  const unpriced = rows.filter(r => r.price == null || r.price === "");
  assert.deepEqual(unpriced.map(r => r.label || r.text), ["שובר ברד קטן/ גדול", "מיתוג"]);
  const prices = rows.filter(r => r.price).map(r => Number(r.price));
  assert.equal(Math.min(...prices), 3.6);
  assert.equal(Math.max(...prices), 2645);
  const blob = JSON.stringify(groups);
  for (const forbidden of ["מחיר לפרטי", "נתוני בסיס", "Happy Hour", "עלות עד 50 אנשים", "מיטות שיזוף", "עלויות 2026"]) {
    assert.equal(blob.includes(forbidden), false, forbidden);
  }
  assert.equal(supplierLineId(groups[0].title, groups[0].rows[0], 0), "kisuski-bar-3h-1");
});

test("SANE Cigars packages are listed with contact and custom package unpriced", () => {
  const list = suppliers as SimplePriceList;
  const groups = list.groups.filter(g => g.supplier === "SANE Cigars – דוכן סיגרים לאירועים");
  assert.equal(groups.length, 1);
  assert.deepEqual(groups[0].contact, ["שגיא", "053-278-5961", "נהוראי אלמקייס", "052-274-0741"]);
  const rows = groups[0].rows;
  assert.equal(supplierLineId(groups[0].title, rows[0], 0), "sane-essential");
  assert.deepEqual(rows.map(r => [r.label, r.price ?? null]), [
    ["SANE ESSENTIAL", "3900"],
    ["SANE CLASSIC", "4700"],
    ["SANE PREMIUM", "5900"],
    ["חבילה בהתאמה אישית", null],
  ]);
});
