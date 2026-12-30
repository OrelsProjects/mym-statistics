import assert from "node:assert/strict";
import { describe, it } from "node:test";
import {
  BOOKING_FRAME_URL,
  LODGING_CANONICAL,
  LODGING_DESCRIPTION,
  LODGING_FAQS,
  LODGING_TITLE,
  centralParkStays,
  diverStays,
  extraPrivateStays,
  lodgingJsonLd,
  lodgingSearchHits,
  suites,
} from "./lodgingSite";
import { CENTRAL_PARK_PRICE } from "@/app/(content)/deepsiam/centralPark";
import { LODGING_IMAGES, lodgingImageAlt } from "./lodgingImages";
import { apartmentJsonLd, lodgingApartmentBySlug } from "./lodgingApartments";
import { buildSitemap } from "./publicSitemap";

describe("eilat lodging site", () => {
  it("lists the four private suites without a nightly rate, then the published diver packages", () => {
    const rooms = suites();
    assert.deepEqual(rooms.map(s => s.id), ["2719", "2720", "2721", "2722"]);
    assert.equal(rooms[3].guests, "עד 12 אורחים");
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
      assert.match(room.detailHref, /^\/deepsiam\/promotions\/lina-pratit\//);
      assert.equal(room.detailHref.includes("#"), false);
    }
    const divers = diverStays();
    assert.equal(divers[0].buyHref, "https://deepsiam.co.il/he/promotions/Divers-Lodging/manual-signup.html?execute=addToCart");
    assert.equal(divers[1].buyHref, "https://deepsiam.co.il/he/promotions/Divers-Lodging/PricelistItem5998570392884.html?execute=addToCart");
    assert.equal(divers.length, 2);
    assert.equal(divers[0].priceLines.some(line => line.value.includes("98")), true);
    assert.equal(divers[0].priceLines.some(line => line.value.includes("196")), true);
    assert.equal(divers[1].priceLines.some(line => line.value.includes("149")), true);
    assert.match(BOOKING_FRAME_URL, /^https:\/\/frame1\.hotelpms\.io\//);
    assert.match(LODGING_TITLE, /דירות נופש/);
    assert.match(LODGING_DESCRIPTION, /12 אורחים/);
  });

  it("publishes lodging JSON-LD with confirmed addresses and diver offers", () => {
    const ld = lodgingJsonLd({ "cp-royal": 356, "cp-tulip": 361, "cp-prime": 351 });
    const graph = ld["@graph"] as { "@type": string }[];
    assert.deepEqual(graph.map(node => node["@type"]), ["CollectionPage", "LodgingBusiness", "BreadcrumbList", "FAQPage"]);
    assert.equal(LODGING_CANONICAL, "https://www.0542444505.com/lodging");
    assert.match(LODGING_DESCRIPTION, /054-2444505/);
    const json = JSON.stringify(ld);
    assert.match(json, /משעול רקפת 3/);
    assert.match(json, /מערב 7/);
    assert.match(json, /גן בנימין 20/);
    assert.match(json, /גן בנימין 12/);
    assert.match(json, /8801428/);
    assert.equal(json.includes("\"price\":356"), true);
    assert.equal(json.includes("\"price\":196"), true);
    assert.equal(json.includes("\"price\":98"), true);
    assert.equal(json.includes("\"price\":149"), true);
    const page = graph[0] as unknown as { mainEntity: { itemListElement: unknown[] }; publisher: { name: string } };
    assert.equal(page.publisher.name, "דיפ תיירות מדבר");
    assert.equal(page.mainEntity.itemListElement.length, 18);
    const divers = graph[1] as unknown as { address: { streetAddress: string }; containsPlace: { address: { streetAddress: string } }[] };
    assert.equal(divers.address.streetAddress, "משעול רקפת 3");
    for (const room of divers.containsPlace) {
      assert.equal(room.address.streetAddress, "משעול רקפת 3");
    }
    const apartments = (page.mainEntity.itemListElement as { item: { "@type": string; address: { streetAddress: string } } }[])
      .filter(row => row.item["@type"] === "Apartment");
    assert.equal(apartments.length, 7);
    for (const row of apartments) {
      assert.notEqual(row.item.address.streetAddress, "חוף אלמוג, סמטת טורקיז 2");
    }
    assert.equal(json.includes("סמטת טורקיז"), false);
    assert.equal(json.includes("טורקיז 2"), false);
    assert.equal(LODGING_FAQS.some(item => item.a.includes("סמטת טורקיז") || item.a.includes("טורקיז 2")), false);
    assert.match(LODGING_FAQS[0].a, /לינת הצוללים נמצאת במשעול רקפת 3, אילת/);
    const park = centralParkStays();
    assert.equal(park.length, 5);
    for (const stay of park) {
      assert.equal(stay.priceLines.length, 0);
      assert.equal(stay.priceNote, CENTRAL_PARK_PRICE);
      assert.match(stay.detailHref, /^\/deepsiam\/promotions\/lina-pratit\/central-park-/);
      assert.match(stay.name, /סנטרל פארק רזידנס/);
    }
  });
});

describe("extra private lodging from Deep Siam", () => {
  it("gives the 7 units indexable detail pages and the matching Livo booking page", () => {
    const extra = extraPrivateStays();
    assert.equal(extra.length, 7);
    assert.equal(new Set(extra.map(s => s.anchor)).size, 7);
    const expected: Record<string, string> = {
      "hatmarim-13": "hatmarim-mountain-view",
      "golf-residence-3": "golfresidence",
      "golf-residence-5": "golfresidence-d5",
      "golf-residence-8": "golfresidence-b8",
      "avnei-hahoshen-3": "avnei-hachoshen-3",
      "avnei-hahoshen-38-3": "avnei-hachoshen-38-3",
      "avnei-hahoshen-38-4": "avnei-hachoshen-38-4",
    };
    for (const stay of extra) {
      assert.equal(stay.livoCode, expected[stay.id]);
      assert.equal(stay.buyHref, `https://www.livostay.com/b/${expected[stay.id]}?s=site1`);
      assert.equal(stay.images.length, 5);
      assert.equal(stay.detailHref, `/lodging/${stay.id}`);
    }
    const golf = lodgingApartmentBySlug("golf-residence-5");
    assert.ok(golf);
    assert.match(golf.h1, /גולף רזידנס 5/);
    const a = lodgingApartmentBySlug("avnei-hahoshen-38-3");
    const b = lodgingApartmentBySlug("avnei-hahoshen-38-4");
    assert.ok(a && b);
    assert.match(a.summary, /אותו סוג יחידה/);
    assert.match(b.summary, /אותו סוג יחידה/);
    assert.notEqual(a.title, b.title);
    const ld = JSON.stringify(apartmentJsonLd(golf));
    assert.match(ld, /גן בנימין 12/);
    assert.match(ld, /BreadcrumbList/);
    assert.equal(ld.includes("\"price\""), false);
  });
});

describe("paradise suites removed", () => {
  it("drops every paradise suite from eilat lodging", () => {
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

describe("lodging images and sitemap", () => {
  it("gives every lodging content image a non-empty Hebrew alt", () => {
    const stays = [...suites(), ...centralParkStays(), ...diverStays(), ...extraPrivateStays()];
    for (const stay of stays) {
      for (const src of stay.images) {
        const alt = lodgingImageAlt(src, "");
        assert.ok(alt.length > 8, src);
        assert.match(alt, /אילת/);
        assert.equal(/– תמונה \d/.test(alt), false, alt);
      }
    }
    assert.ok(Object.keys(LODGING_IMAGES).length >= 80);
  });

  it("lists /lodging and the seven apartment URLs with the 24 Dec 2026 lastmod", async () => {
    const sitemap = await buildSitemap();
    const lodging = sitemap.find(entry => entry.url === "https://www.0542444505.com/lodging");
    assert.ok(lodging);
    assert.equal(lodging.lastModified.toISOString(), "2026-12-24T12:00:00.000Z");
    for (const slug of ["hatmarim-13", "golf-residence-3", "golf-residence-5", "golf-residence-8", "avnei-hahoshen-3", "avnei-hahoshen-38-3", "avnei-hahoshen-38-4"]) {
      assert.ok(sitemap.some(entry => entry.url === `https://www.0542444505.com/lodging/${slug}`), slug);
    }
  });
});
