import test from "node:test";
import assert from "node:assert/strict";
import { headcount, itemQty, quoteText, totalOf, withQty, type PackageItem } from "./packageData";
import { quoteData } from "./quoteDoc";

function item(partial: Pick<PackageItem, "name" | "amount"> & Partial<PackageItem>): PackageItem {
  return {
    id: partial.name,
    key: "abcde",
    short: "",
    path: "/",
    token: "token",
    price: partial.amount != null ? `₪${partial.amount}.00` : null,
    level: null,
    thumb: null,
    interests: [],
    cat: "",
    rank: 1,
    ...partial,
  };
}

const dive = item({ name: "צלילת היכרות", amount: 100, interests: ["marine"], slot: "m" });
const stay = item({ name: "לינת מדבר", amount: 400, interests: ["lodging"], slot: "stay" });
const jeep = item({ name: "טיול ג'יפים", amount: 700, interests: ["desert"], slot: "m" });
const jeepGer = item({ name: "טיול ג׳יפים של שעה", amount: 350, interests: ["desert"] });

test("headcount is only an exact number", () => {
  assert.equal(headcount("6"), 6);
  assert.equal(headcount("8"), 8);
  assert.equal(headcount(" 15 "), 15);
  assert.equal(headcount("1–2"), null);
  assert.equal(headcount("6-10"), null);
  assert.equal(headcount("20 ומעלה"), null);
  assert.equal(headcount(null), null);
  assert.equal(headcount(""), null);
});

test("6 people: each activity times 6, lodging 1, one jeep", () => {
  assert.equal(itemQty(dive, "6"), 6);
  assert.equal(itemQty(stay, "6"), 1);
  assert.equal(itemQty(jeep, "6"), 1);
  assert.equal(itemQty(jeepGer, "6"), 1);
  const lines = withQty([dive, stay, jeep], "6");
  assert.deepEqual(lines.map(i => i.qty), [6, 1, 1]);
  assert.equal(totalOf(lines).sum, 100 * 6 + 400 + 700);
});

test("jeeps are one per 7 people", () => {
  assert.equal(itemQty(jeep, "1"), 1);
  assert.equal(itemQty(jeep, "7"), 1);
  assert.equal(itemQty(jeep, "8"), 2);
  assert.equal(itemQty(jeep, "14"), 2);
  assert.equal(itemQty(jeep, "15"), 3);
  assert.equal(totalOf(withQty([jeep], "8")).sum, 1400);
});

test("a range or a missing headcount does not change quantities or the total", () => {
  const lines = withQty([dive, stay, jeep], "6–10");
  assert.deepEqual(lines.map(i => i.qty), [1, 1, 1]);
  assert.equal(totalOf(lines).sum, 100 + 400 + 700);
  assert.equal(totalOf([dive, stay, jeep]).sum, 1200);
});

test("quote lines and the quote total use the quantities", () => {
  const lines = withQty([dive, stay, jeep], "6");
  const text = quoteText(lines, { people: "6" });
  assert.match(text, /צלילת היכרות – ₪100 × 6 = ₪600/);
  assert.match(text, /לינת מדבר – ₪400/);
  assert.doesNotMatch(text, /לינת מדבר – ₪400 ×/);
  assert.match(text, /טיול ג'יפים – ₪700/);
  const data = quoteData({
    items: [dive, stay, jeep],
    agent: { name: "סוכן" },
    meta: { people: "6" },
    link: "https://www.0542444505.com/k/example",
  });
  assert.equal(data.total, "₪1,700");
  const prices = data.sections.flatMap(s => s.rows.map(r => `${r.name} ${r.price}`));
  assert.ok(prices.some(p => p.includes("צלילת היכרות") && p.includes("₪100 × 6 = ₪600")));
  assert.ok(prices.some(p => p.includes("לינת מדבר") && p.includes("₪400") && !p.includes("×")));
  assert.ok(prices.some(p => p.includes("ג'יפים") && p.includes("₪700") && !p.includes("×")));
});

test("8 people quote two jeeps", () => {
  const data = quoteData({
    items: [dive, jeep],
    agent: { name: "סוכן" },
    meta: { people: "8" },
    link: "https://www.0542444505.com/k/example",
  });
  assert.equal(data.total, "₪2,200");
  const jeepRow = data.sections.flatMap(s => s.rows).find(r => r.name.includes("ג'יפים"));
  assert.equal(jeepRow?.price, "₪700 × 2 = ₪1,400");
});
