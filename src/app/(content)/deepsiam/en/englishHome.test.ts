import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { describe, it } from "node:test";
import { englishExistingHref } from "@/lib/deepsiamEnPaths";
import { deepsiamHomeTiles } from "../catalog";

const english = readFileSync("src/app/(content)/deepsiam/en/views.tsx", "utf8");
const concept = readFileSync("src/app/(content)/deepsiam/DeepSiamConcept.tsx", "utf8");
const gear = readFileSync("src/components/agent/AgentCircle.tsx", "utf8");
const homePage = readFileSync("src/app/en/deepsiam/page.tsx", "utf8");
const hebrewHome = readFileSync("src/app/(content)/deepsiam/pages.tsx", "utf8");

describe("English Deep Siam homepage", () => {
  it("reuses the Hebrew homepage layout with English copy and LTR direction", () => {
    assert.match(english, /<DeepSiamConcept/);
    assert.match(english, /locale="en"/);
    assert.match(concept, /dir=\{ltr \? "ltr" : "rtl"\}/);
    assert.match(concept, /Course calendar/);
    assert.match(concept, /Diving course in Eilat/);
    assert.match(concept, /Search the full catalog/);
    assert.match(concept, /Eilat attractions 360/);
    assert.equal(english.includes("ds-en-home"), false);
    assert.equal(english.includes("Dive gear shop"), false);
  });

  it("keeps the same home tiles as Hebrew and maps destinations to English when they exist", () => {
    assert.deepEqual(deepsiamHomeTiles().map(tile => tile.path), [
      "/deepsiam/diving-school",
      "/deepsiam/scuba-diving/diving-with-instructor",
      "/deepsiam/scuba-diving/equipment-for-rent",
      "/deepsiam/insurance",
      "/deepsiam/cosumer-clubs",
    ]);
    assert.equal(englishExistingHref("/deepsiam/diving-school"), "/en/deepsiam/diving-school");
    assert.equal(englishExistingHref("/deepsiam/calendar"), "/deepsiam/calendar");
    assert.equal(englishExistingHref("/deepsiam/cosumer-clubs"), "/deepsiam/cosumer-clubs");
    assert.equal(englishExistingHref("/lodging"), "/lodging");
    assert.match(english, /Consumer clubs/);
    assert.match(english, /englishExistingHref/);
    assert.match(english, /if \(!translated\?\.name\) return \[\];/);
  });

  it("keeps English SEO metadata and hides the old intro from the main layout", () => {
    assert.match(homePage, /englishSeo\(ROOT\)/);
    assert.match(homePage, /coreHreflang\(ROOT\)/);
    assert.match(homePage, /alternateLocale: \["he_IL", "ru_RU"\]/);
    assert.match(english, /seoIntro=/);
    assert.match(english, /seoFaqs=/);
    assert.match(concept, /ds-seo-note/);
  });

  it("offers the same gear actions in English and leaves the Hebrew homepage wiring unchanged", () => {
    assert.match(gear, /Agent login/);
    assert.match(gear, /Staff screens/);
    assert.match(concept, /AccessControls variant="gear" tone="pills" locale=\{locale\}/);
    assert.match(concept, /appearance="flag"/);
    assert.match(hebrewHome, /<DeepSiamConcept\n        heading=\{HOME_SEO\.h1\}/);
    assert.equal(hebrewHome.includes('locale="en"'), false);
  });
});
