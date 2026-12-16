import test from "node:test";
import assert from "node:assert/strict";
import { bookingFollowUp, withBookingOffer, BOOK_QUESTION } from "./booking";
import { focusedSiteAnswer } from "./siteAnswer";
import { stripInternalContext } from "./llm";

test("freediving answer ends with the booking offer, and yes gives the booking links", () => {
  const q = "מה כולל קורס צלילה חופשית?";
  const answer = focusedSiteAnswer(q)!;
  const offer = withBookingOffer(answer, [{ role: "user", content: q }]);
  assert.ok(offer.endsWith(BOOK_QUESTION));
  const yes = bookingFollowUp([{ role: "user", content: q }, { role: "assistant", content: offer.replace(/\s+/g, " ") }, { role: "user", content: "כן" }]);
  assert.ok(yes);
  assert.match(yes!, /PricelistItem13952030443481\.html\?execute=addToCart/);
  assert.match(yes!, /PricelistItem2496838923483\.html\?execute=addToCart/);
  assert.match(yes!, /PricelistItem11667372453482\.html\?execute=addToCart/);
});

test("internal context labels never appear in replies", () => {
  const leaked = "מידע רלוונטי מהאתר לשאלה האחרונה:\n[אטרקציות] קורס צלילה חופשית | מחיר: החל מ- 1550 ש\"ח | /c/x/dt/7151\n\nקורס צלילה חופשית בסיסי עולה 2500 ש\"ח.";
  const clean = stripInternalContext(leaked);
  assert.doesNotMatch(clean, /מידע רלוונטי|\[אטרקציות\]/);
  assert.equal(clean, "קורס צלילה חופשית בסיסי עולה 2500 ש\"ח.");
  assert.equal(stripInternalContext("צלילה מודרכת עולה 155 ש\"ח."), "צלילה מודרכת עולה 155 ש\"ח.");
});

test("boots question lists boots first", () => {
  const a = focusedSiteAnswer("נעלי צלילה")!;
  const items = a.split("\n").filter(l => l.startsWith("• "));
  assert.ok(items.length >= 3);
  assert.ok(items.every(l => /נעל|boot/i.test(l)), a);
});
