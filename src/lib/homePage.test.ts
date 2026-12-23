import assert from "node:assert/strict";
import { describe, it } from "node:test";
import {
  ATTRACTIONS_PATH,
  DIVING_PATH,
  PHONE_HREF,
  WHATSAPP_HREF,
  HOME_CANONICAL,
  HOME_DESCRIPTION,
  HOME_NAME,
  HOME_TITLE,
  absolutePublicUrl,
  attractionHref,
  divingHref,
  homeJsonLd,
  homeSearch,
} from "./homePage";

describe("public homepage routes", () => {
  it("points diving at the Deep Siam catalog and attractions at the public agents catalog", () => {
    assert.equal(DIVING_PATH, "/deepsiam");
    assert.equal(ATTRACTIONS_PATH, "/eilat-attractions");
    assert.equal(attractionHref("/sochnim/desert-trips"), "/eilat-attractions/desert-trips");
    assert.equal(divingHref("/deepsiam/diving-school"), "/deepsiam/diving-school");
    assert.equal(absolutePublicUrl(DIVING_PATH), "https://www.0542444505.com/deepsiam");
    assert.equal(PHONE_HREF, "tel:0542444505");
    assert.equal(WHATSAPP_HREF, "https://wa.me/972542444505");
  });

  it("keeps the approved name, title and tourist-information JSON-LD", () => {
    assert.equal(HOME_NAME, "אטרקציות באילת 360");
    assert.equal(HOME_TITLE, "אטרקציות באילת 360 | צלילה, אטרקציות ולינה באילת");
    assert.match(HOME_DESCRIPTION, /054-2444505/);
    assert.equal(HOME_CANONICAL, "https://www.0542444505.com/");
    const ld = homeJsonLd();
    assert.equal(ld["@graph"][0]["@type"], "WebSite");
    assert.equal(ld["@graph"][1]["@type"], "TouristInformationCenter");
    assert.equal(ld["@graph"][1].name, HOME_NAME);
    assert.equal(ld["@graph"][1].telephone, "+972-54-244-4505");
    assert.equal(ld["@graph"][1].address.streetAddress, "חוף אלמוג");
    assert.equal(ld["@graph"][1].logo, "https://www.0542444505.com/images/logo-360.svg");
  });
});

describe("homepage search", () => {
  it("finds a real diving product and a real attraction, and skips a removed attraction", () => {
    const dive = homeSearch("היכרות");
    assert.ok(dive.hits.some(h => h.href.startsWith("/deepsiam/") || h.href.startsWith("/eilat-attractions/")));
    assert.ok(dive.hits.some(h => h.name.includes("היכרות")));

    const jeep = homeSearch("ג'יפ");
    assert.ok(jeep.hits.some(h => h.href.includes("desert") || h.name.includes("ג'יפ") || h.name.includes("גיפ")));

    const sample = homeSearch("היכרות");
    const id = sample.hits.find(h => h.id.startsWith("a-"))?.id.slice(2);
    if (id) {
      const hidden = homeSearch("היכרות", new Set([id]));
      assert.equal(hidden.hits.some(h => h.id === `a-${id}`), false);
    }
  });

  it("sends a lodging query to the lodging site", () => {
    const stay = homeSearch("סוויטת גארדן");
    assert.ok(stay.hits.some(hit => hit.href.startsWith("/lodging") || hit.href.startsWith("/deepsiam/promotions/lina-pratit/")));
    assert.equal(stay.hits.some(hit => hit.href.includes("/accommodation-in-eilat/")), false);
  });

  it("does not search a blank or one-letter query", () => {
    assert.deepEqual(homeSearch("  "), { query: "", total: 0, hits: [], tooShort: false });
    assert.equal(homeSearch("צ").tooShort, true);
    assert.equal(homeSearch("צ").hits.length, 0);
  });
});
