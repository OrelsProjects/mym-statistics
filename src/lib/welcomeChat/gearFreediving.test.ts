import test from "node:test";
import assert from "node:assert/strict";
import { focusedSiteAnswer, siteAnswer } from "./siteAnswer";
import { knowledgeDocs } from "./knowledge";
import { withBookingOffer } from "./booking";

test("diving-equipment category and 17 groups are in the knowledge base", () => {
  const gear = knowledgeDocs().filter(d => d.id.startsWith("gear-"));
  assert.equal(gear.length, 18);
  assert.ok(gear.some(d => d.url === "/diving-equipment"));
  assert.ok(gear.some(d => d.url === "/diving-equipment/equipment-rental" && /ציוד צלילה ליום ₪220/.test(d.text)));
});

test("rental questions answered from the rental price list", () => {
  for (const q of ["מה כולל השכרת ציוד צלילה?", "כמה עולה השכרת ציוד צלילה?"]) {
    const a = focusedSiteAnswer(q);
    assert.ok(a, q);
    assert.match(a!, /ציוד צלילה ליום: ₪220/);
    assert.match(a!, /diving-equipment\/equipment-rental/);
  }
  assert.match(focusedSiteAnswer("כמה עולה השכרת מיכל?")!, /מיכל: ₪40/);
});

test("equipment purchase questions answered from the gear group pages", () => {
  const a = focusedSiteAnswer("כמה עולה מסכת צלילה?");
  assert.ok(a);
  assert.match(a!, /diving-equipment\/masks/);
  assert.match(focusedSiteAnswer("איזה ציוד צלילה יש בחנות?")!, /www\.0542444505\.com\/diving-equipment/);
});

test("freediving 'what is included' uses the freediving pages, not the glamping package", () => {
  const a = focusedSiteAnswer("מה כולל קורס צלילה חופשית?");
  assert.ok(a);
  assert.match(a!, /קורס צלילה חופשית בסיסי/);
  assert.match(a!, /סדנת צלילה חופשית/);
  assert.match(a!, /ריטריט צלילה חופשית/);
  assert.doesNotMatch(a!, /גלמפינג|מדבר|dt\/7151/);
  const full = withBookingOffer(siteAnswer("מה כולל קורס צלילה חופשית?")!, [{ role: "user", content: "מה כולל קורס צלילה חופשית?" }]);
  assert.doesNotMatch(full, /גלמפינג/);
});

test("the glamping package is still used when the visitor asks about it", () => {
  assert.equal(focusedSiteAnswer("מה כולל קורס צלילה חופשית גלמפינג?"), null);
});
