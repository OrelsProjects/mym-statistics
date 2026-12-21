import assert from "node:assert/strict";
import test from "node:test";
import { deepsiamHomeTiles, getCategory, homeTiles } from "./catalog";
import { GEAR_PATH, groupProducts, GEAR_GROUPS } from "@/lib/gearSite";

test("Deep Siam home tiles hide lodging and the diving-gear store", () => {
  const tiles = deepsiamHomeTiles();
  const paths = tiles.map(t => t.path);
  const titles = tiles.map(t => t.title);

  assert.equal(paths.includes("/deepsiam/promotions"), false);
  assert.equal(paths.includes("/deepsiam/equipment"), false);
  assert.equal(titles.includes("חנות ציוד צלילה"), false);
  assert.deepEqual(paths, [
    "/deepsiam/diving-school",
    "/deepsiam/scuba-diving/diving-with-instructor",
    "/deepsiam/scuba-diving/equipment-for-rent",
    "/deepsiam/insurance",
    "/deepsiam/cosumer-clubs",
  ]);
});

test("hiding the Deep Siam store tile leaves the catalog and homepage gear category intact", () => {
  assert.ok(homeTiles().some(t => t.path === "/deepsiam/equipment" && t.title === "חנות ציוד צלילה"));
  const store = getCategory("/deepsiam/equipment");
  assert.ok(store && !store.missing);
  assert.equal(store.title, "חנות ציוד צלילה");
  assert.equal(GEAR_PATH, "/diving-equipment");
  const masks = GEAR_GROUPS.find(g => g.slug === "masks");
  assert.ok(masks);
  assert.ok(groupProducts(masks!).length > 0);
});
