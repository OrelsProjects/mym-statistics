import assert from "node:assert/strict";
import test from "node:test";
import { lodgingUnitById, lodgingUnits } from "./lodgingUnits";

test("lodging units are the public promotions units, without the personal test item", () => {
  const units = lodgingUnits();
  const names = units.map(u => u.name);
  assert.equal(names.some(n => n.includes("מיטל") || n.includes("איזנברג")), false);
  assert.deepEqual(
    units.map(u => u.id),
    ["10ca02d1", "493799e2", "3008", "3007", "3005", "3009"],
  );
});

test("diver lodging shows the published list and package prices", () => {
  const gold = lodgingUnitById("10ca02d1");
  const saving = lodgingUnitById("493799e2");
  assert.ok(gold && saving);
  assert.equal(gold.kind, "dive");
  assert.equal(gold.listPrice, 196);
  assert.equal(gold.packagePrice, 98);
  assert.equal(gold.packageLabel, "חבילת זהב");
  assert.equal(gold.buyUrl, "https://deepsiam.co.il/he/promotions/jacobeilat/manual-signup.html?execute=addToCart");
  assert.equal(saving.listPrice, 196);
  assert.equal(saving.packagePrice, 149);
  assert.equal(saving.packageLabel, "חבילת חיסכון");
  assert.match(saving.buyUrl ?? "", /^https:\/\/deepsiam\.co\.il\//);
});

test("private lodging has no invented nightly rate and keeps the promotions booking link", () => {
  for (const id of ["3008", "3007", "3005", "3009"]) {
    const unit = lodgingUnitById(id);
    assert.ok(unit);
    assert.equal(unit.kind, "private");
    assert.equal(unit.listPrice, null);
    assert.equal(unit.packagePrice, null);
    assert.match(unit.buyUrl ?? "", /^https:\/\/frame1\.hotelpms\.io\//);
    assert.match(unit.path, /^\/deepsiam\/promotions\/lina-pratit\//);
  }
  const garden = lodgingUnitById("3008");
  assert.ok(garden);
  assert.ok(garden.amenities.some(a => a.includes("גינה")));
  assert.ok(garden.images.length >= 1);
});
