import assert from "node:assert/strict";
import test from "node:test";
import {
  DEEP_DESERT_OPEN_DEBT_EXCLUDED_NAMES,
  excludeHiddenDeepDesertOpenDebtors,
  isExcludedDeepDesertOpenDebtName,
  normalizeHebrewDebtorName,
} from "./deepDesertOpenDebtExclusions";

test("exclusion list keeps the two requested Deep Desert open-debt names", () => {
  assert.deepEqual([...DEEP_DESERT_OPEN_DEBT_EXCLUDED_NAMES], [
    "ליאור שי סיונוב",
    'בשביל תמר טיולים ונופש בע"מ',
  ]);
});

test("normalizeHebrewDebtorName trims, collapses spaces, and folds quotes", () => {
  assert.equal(normalizeHebrewDebtorName("  ליאור   שי  סיונוב  "), "ליאור שי סיונוב");
  assert.equal(
    normalizeHebrewDebtorName('בשביל תמר טיולים ונופש בע"מ'),
    "בשביל תמר טיולים ונופש בעמ",
  );
  assert.equal(
    normalizeHebrewDebtorName("בשביל תמר טיולים ונופש בע״מ"),
    "בשביל תמר טיולים ונופש בעמ",
  );
  assert.equal(
    normalizeHebrewDebtorName("בשביל תמר טיולים ונופש בע'מ"),
    "בשביל תמר טיולים ונופש בעמ",
  );
  assert.equal(normalizeHebrewDebtorName("ב'שביל תמר"), "בשביל תמר");
  assert.equal(normalizeHebrewDebtorName("ב׳שביל תמר"), "בשביל תמר");
});

test("exact excluded names are hidden", () => {
  assert.equal(isExcludedDeepDesertOpenDebtName("ליאור שי סיונוב"), true);
  assert.equal(isExcludedDeepDesertOpenDebtName('בשביל תמר טיולים ונופש בע"מ'), true);
});

test("quote, punctuation, and spacing variants of the excluded names are hidden", () => {
  const variants = [
    "  ליאור שי סיונוב ",
    "ליאור  שי   סיונוב",
    "ליאור שי, סיונוב",
    "סיונוב ליאור שי",
    "סיונוב, ליאור שי",
    'בשביל תמר טיולים ונופש בע"מ',
    "בשביל תמר טיולים ונופש בע״מ",
    "בשביל תמר טיולים ונופש בע'מ",
    "בשביל תמר טיולים ונופש בע׳מ",
    "בשביל תמר טיולים ונופש בעמ",
    "בשביל תמר טיולים ונופש",
    '  בשביל   תמר  טיולים ונופש בע"מ  ',
    "בשביל תמר, טיולים ונופש בע״מ",
  ];
  for (const name of variants) {
    assert.equal(isExcludedDeepDesertOpenDebtName(name), true, name);
  }
});

test("SCUBACLOUD spelling without ו, extra notes, and mid-string בע\"מ are hidden", () => {
  const variants = [
    'בשביל תמר טיולים נופש בע"מ',
    "בשביל תמר טיולים נופש בע״מ",
    'בשביל תמר בע"מ טיולים נופש',
    'בע"מ בשביל תמר טיולים נופש',
    "בשביל תמר טיולים נופש בעמ - סניף אילת",
    "בשביל תמר טיולים ונופש בע״מ / דנה כהן",
    "בשביל תמר",
    'בשביל תמר בע"מ',
    "בשביל תמר - חשבונית פתוחה",
    "ב'שביל תמר",
    "ב׳שביל תמר",
    "תמר בשביל טיולים נופש",
    "ליאור שי סיונוב - הערה",
    "סיונוב, ליאור שי / סניף",
    "מר ליאור שי סיונוב",
  ];
  for (const name of variants) {
    assert.equal(isExcludedDeepDesertOpenDebtName(name), true, name);
  }
});

test("unrelated names stay visible", () => {
  const visible = [
    "דנה לוי",
    "איגוד ההתעמלות בישראל",
    "ליאור שי",
    "סיונוב",
    "ליאור סיונוב",
    "שי סיונוב",
    "ליאור לוי",
    "תמר כהן",
    "תמר טיולים ונופש",
    'חברת תמר טיולים ונופש בע"מ',
    "בשביל ישראל",
    "נועה כהן",
    "",
  ];
  for (const name of visible) {
    assert.equal(isExcludedDeepDesertOpenDebtName(name), false, name);
  }
  assert.equal(isExcludedDeepDesertOpenDebtName(null), false);
  assert.equal(isExcludedDeepDesertOpenDebtName(undefined), false);
});

test("excludeHiddenDeepDesertOpenDebtors drops only the hidden names", () => {
  const kept = excludeHiddenDeepDesertOpenDebtors([
    { customerName: "דנה לוי", amountToPay: 100 },
    { customerName: "סיונוב ליאור שי", amountToPay: 200 },
    { customerName: "בשביל תמר טיולים ונופש בע״מ", amountToPay: 300 },
    { customerName: 'בשביל תמר טיולים נופש בע"מ', amountToPay: 350 },
    { customerName: "תמר כהן", amountToPay: 50 },
    { customerName: "ליאור לוי", amountToPay: 75 },
    { customerName: "נועה כהן", amountToPay: 400 },
  ]);
  assert.deepEqual(
    kept.map(row => row.customerName),
    ["דנה לוי", "תמר כהן", "ליאור לוי", "נועה כהן"],
  );
});
