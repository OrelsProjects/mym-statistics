import test from "node:test";
import assert from "node:assert/strict";
import { GENERIC_LODGING_BOOKING, lodgingBookingAnswer, lodgingDescriptionAnswer, namedStay, rewriteLodgingLeak, stayProductUrl } from "./lodgingBooking";
import { otherLodgingAnswer } from "./lodgingGuard";
import { answerWelcome } from "./reply";
import { readFileSync } from "node:fs";

const lookup = async () => ({ ok: false }) as never;
const NOW = new Date("2026-12-16T07:39:00Z");

test("generic lodging booking points at the lodging page, not the phone", async () => {
  const q = "איך מזמינים לינה?";
  assert.equal(lodgingBookingAnswer(q), GENERIC_LODGING_BOOKING);
  assert.match(GENERIC_LODGING_BOOKING, /https:\/\/www\.0542444505\.com\/lodging/);
  assert.match(GENERIC_LODGING_BOOKING, /בכל יחידה יש קישור להזמנה/);
  assert.doesNotMatch(GENERIC_LODGING_BOOKING, /054-2444505|אי אפשר לבדוק זמינות כאן|הפנו אותי/);
  assert.equal(await answerWelcome([{ role: "user", content: q }], lookup, NOW), GENERIC_LODGING_BOOKING);
});

test("villa question uses the generic lodging template and does not claim a villa exists or not", () => {
  const reply = lodgingBookingAnswer("אנחנו זוג, יש לכם וילה זוגית עם בריכה?");
  assert.equal(reply, GENERIC_LODGING_BOOKING);
  assert.doesNotMatch(reply!, /וילה/);
});

test("a specific unit gets that unit's real product link", () => {
  const stay = namedStay("איך מזמינים את סטודיו רקפת?");
  assert.ok(stay);
  const url = stayProductUrl(stay!);
  assert.ok(url);
  assert.match(url!, /^https:\/\/www\.0542444505\.com\//);
  const reply = lodgingBookingAnswer("איך מזמינים את סטודיו רקפת?");
  assert.equal(reply, `להזמנה בקישור של היחידה:\n${url}`);
  assert.doesNotMatch(reply!, /054-2444505/);
});

test("dated Rakefet availability stays on the existing live flow", async () => {
  assert.equal(lodgingBookingAnswer("יש מקום ברקפת מ 21/12 עד 24/12 לשני מבוגרים?"), null);
  const reply = await otherLodgingAnswer([{ role: "user", content: "יש מקום ברקפת 21/12 עד 24/12?" }], NOW);
  assert.ok(reply);
  assert.match(reply!, /כדי לבדוק זמינות ומחיר ברקפת ובאגס/);
});

test("a studio description question gets the unit summary and link, not a date request", async () => {
  const q = "מה זה סטודיו רקפת?";
  const reply = lodgingDescriptionAnswer(q);
  assert.ok(reply);
  assert.match(reply!, /סטודיו רקפת/);
  assert.match(reply!, /https:\/\/www\.0542444505\.com\/deepsiam\/promotions\/lina-pratit\/couples-studio/);
  assert.match(reply!, /לבדוק זמינות/);
  assert.doesNotMatch(reply!, /תאריך כניסה|כדי לבדוק זמינות ומחיר/);
  assert.equal(await otherLodgingAnswer([{ role: "user", content: q }], NOW), null);
  assert.equal(await answerWelcome([{ role: "user", content: q }], lookup, NOW), reply);
});

test("address and check-in questions are not replaced by the booking template", () => {
  assert.equal(lodgingBookingAnswer("איפה הלינה ברקפת?"), null);
  assert.equal(lodgingBookingAnswer("מתי הכניסה ללינה?"), null);
});

test("leaked model instructions are rewritten to the lodging booking template", () => {
  const leaked = "אי אפשר לבדוק זמינות כאן. הפנו אותי לכפתור ההזמנה של היחידה בעמוד https://www.0542444505.com/lodging או לטלפון 054-2444505.";
  assert.equal(rewriteLodgingLeak(leaked, "אנחנו זוג, יש לכם וילה זוגית עם בריכה?"), GENERIC_LODGING_BOOKING);
  const prompt = readFileSync("src/lib/welcomeChat/llm.ts", "utf8");
  assert.doesNotMatch(prompt, /והפנה לכפתור ההזמנה/);
  assert.match(prompt, /אל תעתיק לתשובה ניסוחים מההנחיות כמו הפנה או הפנו אותי/);
});
