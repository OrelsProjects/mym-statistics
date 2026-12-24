import assert from "node:assert/strict";
import { existsSync } from "node:fs";
import test from "node:test";
import { CENTRAL_PARK_PRICE, CENTRAL_PARK_UNITS } from "./centralPark";
import { lodgingJsonLd } from "./lodgingJsonLd";
import { lodgingUnitById, lodgingUnits } from "./lodgingUnits";

test("lodging units are the public promotions units, without the personal test item", () => {
  const units = lodgingUnits();
  const names = units.map(u => u.name);
  assert.equal(names.some(n => n.includes("מיטל") || n.includes("איזנברג")), false);
  assert.deepEqual(
    units.map(u => u.id),
    ["10ca02d1", "493799e2", "3008", "3007", "3005", "3009", "cp-garden", "cp-royal", "cp-tulip", "cp-royal-tulip", "cp-prime"],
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
  assert.equal(gold.buyUrl, "https://deepsiam.co.il/he/promotions/Divers-Lodging/manual-signup.html?execute=addToCart");
  assert.equal(saving.listPrice, 196);
  assert.equal(saving.packagePrice, 149);
  assert.equal(saving.packageLabel, "חבילת חיסכון");
  assert.match(saving.buyUrl ?? "", /^https:\/\/deepsiam\.co\.il\//);
  for (const path of [gold.path, saving.path, "/deepsiam/promotions/jacobeilat"]) {
    const json = JSON.stringify(lodgingJsonLd(path));
    assert.match(json, /"streetAddress":"משעול רקפת 3"/, path);
    assert.equal(json.includes("סמטת טורקיז"), false, path);
    assert.equal(json.includes("טורקיז 2"), false, path);
  }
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

test("central park suites are bookable, indexable, and carry no numeric price", () => {
  assert.equal(CENTRAL_PARK_UNITS.length, 5);
  for (const spec of CENTRAL_PARK_UNITS) {
    const unit = lodgingUnitById(spec.id);
    assert.ok(unit);
    assert.equal(unit.kind, "private");
    assert.equal(unit.name, spec.name);
    assert.equal(unit.path, spec.path);
    assert.equal(unit.listPrice, null);
    assert.equal(unit.packagePrice, null);
    assert.match(unit.buyUrl ?? "", /^https:\/\/frame1\.hotelpms\.io\//);
    assert.equal(existsSync(`public${spec.images[0]}`), true);
    const ld = lodgingJsonLd(spec.path);
    const graph = (ld?.["@graph"] ?? []) as { "@type": string }[];
    assert.equal(graph[0]?.["@type"], "Suite");
    const json = JSON.stringify(ld);
    assert.equal(json.includes("\"price\""), false);
    assert.equal(json.includes("₪"), false);
    assert.match(json, /LodgingBusiness/);
    assert.match(json, /BreadcrumbList/);
    assert.match(json, /גן בנימין 20/);
    assert.equal(json.includes("סמטת טורקיז"), false);
    assert.equal(json.includes(CENTRAL_PARK_PRICE), false);
  }
});
