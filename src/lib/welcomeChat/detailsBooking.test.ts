
import test from "node:test";
import assert from "node:assert/strict";
import { detailAnswer } from "./details";
import { bookablesIn, bookingFollowUp, withBookingOffer, BOOK_QUESTION } from "./booking";
import { answerWelcome } from "./reply";

const lookup = async () => ({ ok: false }) as never;

test("navigation specialty: 6 dives over two days", () => {
  const a = detailAnswer("כמה צלילות יש בהתמחות ניווט וכמה ימים הקורס?");
  assert.ok(a);
  assert.match(a!.text, /6 צלילות/);
  assert.match(a!.text, /יומיים/);
});

test("deep specialty prerequisites quoted", () => {
  const a = detailAnswer("מה דרישות הקדם להתמחות עומק?");
  assert.ok(a);
  assert.match(a!.text, /40 צלילות/);
});

test("intro dive minimum age", async () => {
  const a = await answerWelcome([{ role: "user", content: "מאיזה גיל אפשר לעשות צלילת היכרות?" }], lookup);
  assert.match(a, /מגיל 8/);
});

test("sailing does not match לייט", async () => {
  const a = await answerWelcome([{ role: "user", content: "כמה עולה שייט?" }], lookup);
  assert.match(a, /שייט/);
  assert.doesNotMatch(a, /לייט/);
});

test("booking links", () => {
  assert.equal(bookablesIn("מתי יש צלילת היכרות?")[0]?.url, "https://deepsiam.co.il/he/scuba-diving/diving-with-instructor/Introductory/short-intro.html?execute=addToCart");
  assert.equal(bookablesIn("מתי יש צלילות מודרכות?")[0]?.url, "https://deepsiam.co.il/he/scuba-diving/diving-with-instructor/guided/guided-dive.html?execute=addToCart");
  assert.equal(bookablesIn("מתי יש צלילת רענון?")[0]?.url, "https://deepsiam.co.il/he/scuba-diving/diving-with-instructor/refresh-dives/refresh-dive.html?execute=addToCart");
  assert.match(bookablesIn("כמה צלילות יש בהתמחות ניווט?")[0]?.url ?? "", /uw-navigation-diving\.html\?execute=addToCart$/);
  // Freediving options are bookable on sochnim.net with the product page's add-to-cart link.
  assert.deepEqual(bookablesIn("מה כולל קורס צלילה חופשית?").map(b => b.label), ["קורס צלילה חופשית בסיסי", "סדנת צלילה חופשית", "ריטריט צלילה חופשית"]);
  assert.ok(bookablesIn("מה כולל קורס צלילה חופשית?").every(b => /execute=addToCart$/.test(b.url)));
});

test("yes after offer returns the link; offer replaces call suggestion", () => {
  const offer = withBookingOffer("מחר יש מקום לצלילה מודרכת. אפשר להתקשר ל-054-2444505.", [{ role: "user", content: "מתי יש צלילות מודרכות?" }]);
  assert.ok(offer.endsWith(BOOK_QUESTION));
  assert.doesNotMatch(offer, /054-2444505/);
  const link = bookingFollowUp([
    { role: "user", content: "מתי יש צלילות מודרכות?" },
    { role: "assistant", content: offer },
    { role: "user", content: "כן בבקשה" },
  ]);
  assert.match(link ?? "", /deepsiam\.co\.il\/he\/scuba-diving\/diving-with-instructor\/guided\/guided-dive\.html\?execute=addToCart/);
  assert.equal(bookingFollowUp([
    { role: "user", content: "מתי יש צלילות מודרכות?" },
    { role: "assistant", content: offer },
    { role: "user", content: "לא תודה" },
  ]), null);
});
