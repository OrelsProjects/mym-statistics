import assert from "node:assert/strict";
import { describe, it } from "node:test";
import {
  HOME_BANNERS,
  HOME_CANONICAL,
  HOME_DESCRIPTION,
  HOME_H1,
  HOME_LEAD,
  HOME_PHONE_E164,
  HOME_TITLE,
  homeJsonLd,
} from "./homeLanding";

describe("public homepage", () => {
  it("lists the five banners in Itzik's order and nothing after them", () => {
    assert.deepEqual(
      HOME_BANNERS.map(b => [b.title, b.href]),
      [
        ["מועדון צלילת דיפסיאם", "/deepsiam"],
        ["אטרקציות באילת", "/c/uiMqxpklD6CyuyT6Hw6FAi_4"],
        ["360 אטרקציות באילת", "/360"],
        ["כניסת סוכן", "/agent"],
        ["התחברות", "/login"],
      ],
    );
    assert.equal(HOME_BANNERS.length, 5);
  });

  it("keeps the verified business facts and never says 36 years", () => {
    const ld = homeJsonLd();
    const text = [HOME_TITLE, HOME_H1, HOME_LEAD, HOME_DESCRIPTION, JSON.stringify(ld)].join("\n");
    assert.equal(text.includes("36"), false);
    assert.match(HOME_LEAD, /50 שנות ניסיון/);
    assert.match(HOME_DESCRIPTION, /50 שנות ניסיון/);
    assert.equal(ld.telephone, HOME_PHONE_E164);
    assert.equal(ld.telephone, "+972-54-244-4505");
    assert.equal(ld.url, HOME_CANONICAL);
    assert.equal(HOME_CANONICAL, "https://www.0542444505.com/");
    assert.match(ld.address.streetAddress, /חוף אלמוג/);
    assert.match(ld.address.streetAddress, /סמטת טורקיז 2/);
    assert.equal(ld.address.addressLocality, "אילת");
    assert.equal(ld.address.postalCode, "8810001");
    assert.deepEqual(ld.sameAs, ["https://deepsiam.co.il", "https://deeptours.co.il"]);
    assert.equal(ld["@id"], "https://www.0542444505.com/#org");
    assert.ok(ld["@type"].includes("TravelAgency"));
    assert.ok(ld["@type"].includes("LocalBusiness"));
    assert.ok(ld["@type"].includes("Organization"));
  });
});
