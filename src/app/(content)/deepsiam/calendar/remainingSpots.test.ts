import assert from "node:assert/strict";
import test from "node:test";
import { remainingSpotsLabel, remainingSpotsTone } from "./remainingSpots";

test("remaining-spots labels use the live count and omit a missing count", () => {
  assert.equal(remainingSpotsLabel(null), null);
  assert.equal(remainingSpotsLabel(undefined), null);
  assert.equal(remainingSpotsLabel(1), "מקום אחרון");
  assert.equal(remainingSpotsLabel(2), "נותרו 2 מקומות");
  assert.equal(remainingSpotsLabel(6), "נותרו 6 מקומות");
  assert.equal(remainingSpotsLabel(0), "אין מקומות");
});

test("one or two remaining spots use the warm tone", () => {
  assert.equal(remainingSpotsTone(6), "plenty");
  assert.equal(remainingSpotsTone(2), "low");
  assert.equal(remainingSpotsTone(1), "low");
  assert.equal(remainingSpotsTone(0), "none");
  assert.equal(remainingSpotsTone(null), null);
});
