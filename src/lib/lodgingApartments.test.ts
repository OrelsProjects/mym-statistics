import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { LODGING_APARTMENTS, lodgingApartmentBySlug } from "./lodgingApartments";

describe("lodging apartment pages", () => {
  it("keeps unique titles and confirmed addresses for the seven apartments", () => {
    assert.equal(LODGING_APARTMENTS.length, 7);
    assert.equal(new Set(LODGING_APARTMENTS.map(unit => unit.title)).size, 7);
    assert.equal(lodgingApartmentBySlug("hatmarim-13")?.streetAddress, "התמרים 13");
    assert.equal(lodgingApartmentBySlug("golf-residence-3")?.streetAddress, "גן בנימין 12");
    assert.equal(lodgingApartmentBySlug("golf-residence-8")?.parking, "חניה מקורה");
    assert.equal(lodgingApartmentBySlug("avnei-hahoshen-3")?.streetAddress, "אבני החושן 3");
    assert.match(lodgingApartmentBySlug("avnei-hahoshen-38-3")?.h1 ?? "", /38\.3/);
    assert.match(lodgingApartmentBySlug("avnei-hahoshen-38-4")?.h1 ?? "", /38\.4/);
  });
});
