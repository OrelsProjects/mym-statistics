import test from "node:test";
import assert from "node:assert/strict";
import { parsePackageWish, packageFromWish, WISH_ERRORS } from "./packageWish";
import type { PackageItem } from "./packageData";

const wish = (t: string) => {
  const r = parsePackageWish(t);
  assert.equal(r.ok, true, r.ok ? "" : r.error);
  if (!r.ok) throw new Error("expected a parsed package wish");
  return r.wish;
};

test("blank text is an error and does not build", () => {
  assert.deepEqual(parsePackageWish("   "), { ok: false, error: WISH_ERRORS.empty });
  assert.deepEqual(parsePackageWish(""), { ok: false, error: WISH_ERRORS.empty });
});

test("a sentence with no topic is an error", () => {
  const r = parsePackageWish("היי מורן, נשמח לעזרה");
  assert.equal(r.ok, false);
  if (!r.ok) assert.equal(r.error, WISH_ERRORS.topic);
});

test("weather alone asks for a real topic", () => {
  const r = parsePackageWish("מה מזג האוויר באילת?");
  assert.equal(r.ok, false);
  if (!r.ok) assert.equal(r.error, WISH_ERRORS.weather);
});

test("sea and desert for a couple in January", () => {
  const w = wish("זוג, צלילה וג'יפ במדבר, 10-14 בינואר");
  assert.deepEqual(w.interests, ["marine", "desert"]);
  assert.equal(w.who, "זוג");
  assert.equal(w.people, "1–2");
  assert.equal(w.dates, "10-14 בינואר");
  assert.equal(w.season, null);
  assert.equal(w.weather, false);
});

test("the word ימים is days, not the sea", () => {
  const w = wish("משפחה ל-3 ימים עם לינה ואוכל");
  assert.equal(w.interests.includes("marine"), false);
  assert.ok(w.interests.includes("lodging"));
  assert.ok(w.interests.includes("food"));
  assert.equal(w.who, "משפחה עם ילדים");
  assert.equal(w.days, "3 ימים");
});

test("a family with no topics gets the ready-made family package", () => {
  const w = wish("חבילה למשפחה");
  assert.deepEqual(w.interests, ["marine", "desert", "food"]);
  assert.equal(w.days, "2 ימים");
  assert.equal(w.hours, "3-5 שעות");
  assert.equal(w.who, "משפחה עם ילדים");
});

test("bachelor party, headcount, full day", () => {
  const w = wish("מסיבת רווקים ל-15 אנשים, יום מלא");
  assert.ok(w.interests.includes("parties"));
  assert.equal(w.who, "חברים");
  assert.equal(w.people, "15");
  assert.equal(w.hours, "יום מלא");
  assert.equal(w.days, "2 ימים");
});

test("dates are not read as a headcount, and hours stay hours", () => {
  const w = wish("קבוצה של 8, שייט ב-6-10 במאי, 5 שעות ביום");
  assert.equal(w.people, "8");
  assert.equal(w.dates, "6-10 במאי");
  assert.equal(w.hours, "3-5 שעות");
  assert.equal(w.who, "קבוצה / חברה");
  assert.ok(w.interests.includes("marine"));
});

test("summer and winter are seasons even without a month name", () => {
  assert.equal(wish("צלילה בקיץ").season, "summer");
  assert.equal(wish("צלילה בקיץ").dates, "בקיץ");
  assert.equal(wish("ג'יפים בחורף").season, "winter");
});

test("weather next to a real topic still builds", () => {
  const w = wish("ים ומדבר, וגם מעניין מזג האוויר");
  assert.equal(w.weather, true);
  assert.deepEqual(w.interests, ["marine", "desert"]);
});

test("packageFromWish uses the same builder and returns nothing for an empty catalog", () => {
  const w = wish("צלילה לזוג ליומיים");
  assert.equal(packageFromWish([], w).length, 0);
  const item = (id: string, interests: string[]): PackageItem => ({
    id, key: id.slice(0, 5).padEnd(5, "x"), name: id, short: "", path: "/", token: id, price: "₪100.00", amount: 100,
    level: null, thumb: null, interests, cat: "ים", rank: 1,
  });
  const built = packageFromWish([
    item("dive", ["marine"]),
    item("jeep", ["desert"]),
    item("stay", ["lodging"]),
  ], w);
  assert.deepEqual(built.map(i => i.id), ["dive"]);
});
