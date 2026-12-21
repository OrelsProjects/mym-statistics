import assert from "node:assert/strict";
import { describe, it } from "node:test";
import {
  BOOKING_FRAME_URL,
  LODGING_CANONICAL,
  LODGING_DESCRIPTION,
  centralParkStays,
  diverStays,
  lodgingJsonLd,
  suites,
} from "./lodgingSite";
import { CENTRAL_PARK_PRICE } from "@/app/(content)/deepsiam/centralPark";

describe("eilat lodging site", () => {
  it("lists the four private suites without a nightly rate, then the published diver packages", () => {
    const rooms = suites();
    assert.deepEqual(rooms.map(s => s.name), [
      "יחידה זוגית סטודיו רקפת",
      "סוויטת גארדן",
      "יחידת אגס",
      "סוויטת משפחה רקפת",
    ]);
    assert.deepEqual(rooms.map(s => s.buyHref), [
      `${BOOKING_FRAME_URL}?language=he-IL&roomType=STUDIO`,
      `${BOOKING_FRAME_URL}?language=he-IL&roomType=GARDEN`,
      `${BOOKING_FRAME_URL}?language=he-IL&roomType=AGAS`,
      `${BOOKING_FRAME_URL}?language=he-IL&roomType=SEA_SUITE`,
    ]);
    for (const room of rooms) {
      assert.equal(room.priceLines.length, 0);
      assert.equal(room.buyLabel, "הזמינו עכשיו");
      assert.ok(room.images.length >= 1);
      assert.match(room.detailHref, /^\/c\/uiMqxpklD6CyuyT6Hw6FAi_4\/accommodation-in-eilat\//);
    }
    const divers = diverStays();
    assert.equal(divers[0].buyHref, "https://deepsiam.co.il/he/promotions/Divers-Lodging/manual-signup.html?execute=addToCart");
    assert.equal(divers[1].buyHref, "https://deepsiam.co.il/he/promotions/Divers-Lodging/PricelistItem5998570392884.html?execute=addToCart");
    assert.equal(divers.length, 2);
    assert.equal(divers[0].priceLines.some(line => line.value.includes("98")), true);
    assert.equal(divers[1].priceLines.some(line => line.value.includes("149")), true);
    assert.match(BOOKING_FRAME_URL, /^https:\/\/frame1\.hotelpms\.io\//);
  });

  it("publishes lodging JSON-LD without prices", () => {
    const ld = lodgingJsonLd();
    const graph = ld["@graph"] as { "@type": string }[];
    assert.deepEqual(graph.map(node => node["@type"]), ["LodgingBusiness", "BreadcrumbList", "FAQPage"]);
    assert.equal(LODGING_CANONICAL, "https://www.0542444505.com/lodging");
    assert.match(LODGING_DESCRIPTION, /054-2444505/);
    assert.equal(JSON.stringify(ld).includes("\"price\""), false);
    const business = graph[0] as unknown as { containsPlace: unknown[]; telephone: string };
    assert.equal(business.telephone, "+972-54-244-4505");
    assert.equal(business.containsPlace.length, 18);
    const park = centralParkStays();
    assert.equal(park.length, 5);
    for (const stay of park) {
      assert.equal(stay.priceLines.length, 0);
      assert.equal(stay.priceNote, CENTRAL_PARK_PRICE);
      assert.match(stay.detailHref, /^\/deepsiam\/promotions\/lina-pratit\/central-park-/);
    }
  });
});

describe("extra private lodging from Deep Siam", () => {
  it("lists the 7 units missing from the lodging page with the shared booking frame", async () => {
    const { extraPrivateStays, PRIVATE_LODGING_BOOKING_URL } = await import("./lodgingSite");
    const extra = extraPrivateStays();
    assert.equal(extra.length, 7);
    assert.equal(new Set(extra.map(s => s.anchor)).size, 7);
    for (const stay of extra) {
      assert.equal(stay.buyHref, PRIVATE_LODGING_BOOKING_URL);
      assert.equal(stay.images.length, 5);
      assert.equal(stay.detailHref, "");
    }
  });
});

describe("paradise suites removed", () => {
  it("drops every paradise suite from eilat lodging", async () => {
    const { extraPrivateStays, lodgingJsonLd, lodgingSearchHits } = await import("./lodgingSite");
    const extra = extraPrivateStays();
    const ids = extra.map(s => s.id);
    assert.deepEqual(ids, [
      "hatmarim-13",
      "golf-residence-3",
      "golf-residence-5",
      "golf-residence-8",
      "avnei-hahoshen-3",
      "avnei-hahoshen-38-3",
      "avnei-hahoshen-38-4",
    ]);
    const blob = JSON.stringify({ extra, ld: lodgingJsonLd(), search: lodgingSearchHits() });
    assert.equal(/paradise|פרדייז/i.test(blob), false);
  });
});
