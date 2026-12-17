import test from "node:test";
import assert from "node:assert/strict";
import { PRODUCTS } from "@/app/(content)/deepsiam/catalog";
import { bookablesIn, bookingFollowUp, withBookingOffer, withoutClubLinks, isVisitorBookingUrl, BOOK_QUESTION } from "./booking";
import type { ChatTurn } from "./reply";

const CLUB = /deepsiam\.club/i;
const LODGING = "https://frame1.hotelpms.io/BookingFrameClient/hotel/20C6E5743A6C0F557D420F76738BAF43/6373bb8a-5622-4976-87ff-a3717a322943/book/rooms";
const INSURANCE: Record<string, string> = {
  "1795": "https://insurance.idive.co.il/Insurance/Buy?agentid=21627&onlyOneInsurance=1533",
  "1798": "https://insurance.idive.co.il/Insurance/Buy?agentid=21627&onlyOneInsurance=1560",
  "1799": "https://insurance.idive.co.il/Insurance/Buy?agentid=21627&onlyOneInsurance=1562",
  "1800": "https://insurance.idive.co.il/Insurance/Buy?agentid=21627&onlyOneInsurance=1531",
  "1801": "https://insurance.idive.co.il/Insurance/Buy?agentid=21627&onlyOneInsurance=1532",
};

const INTRO = "https://deepsiam.co.il/he/scuba-diving/diving-with-instructor/Introductory/short-intro.html?execute=addToCart";
const REFRESH = "https://deepsiam.co.il/he/scuba-diving/diving-with-instructor/refresh-dives/refresh-dive.html?execute=addToCart";
const GUIDED = "https://deepsiam.co.il/he/scuba-diving/diving-with-instructor/guided/guided-dive.html?execute=addToCart";

function yesAfter(question: string, answer = "פרטים על הפעילות.\n" + BOOK_QUESTION): string {
  const history: ChatTurn[] = [
    { role: "user", content: question },
    { role: "assistant", content: answer },
    { role: "user", content: "כן" },
  ];
  return bookingFollowUp(history) ?? "";
}

test("dive booking links are the public deepsiam.co.il purchase pages", () => {
  assert.equal(bookablesIn("כמה עולה צלילת היכרות?")[0]?.url, INTRO);
  assert.equal(bookablesIn("צלילת רענון")[0]?.url, REFRESH);
  assert.equal(bookablesIn("צלילה מודרכת")[0]?.url, GUIDED);
});

test("saying yes to 'תרצו להזמין?' never returns a deepsiam.club link", () => {
  const questions = [
    "כמה עולה צלילת היכרות?", "מתי יש צלילת היכרות?", "צלילת היכרות מלאה", "איך מזמינים צלילת היכרות?",
    "צלילת רענון", "אני רוצה להזמין צלילת רענון", "יש צלילת רענון מחר?",
    "צלילה מודרכת", "קישור להזמנת צלילה מודרכת", "יש מקום לצלילה מודרכת מחר?",
    "קורס כוכב 1", "קורס כוכב 2", "קורס ניווט", "התמחות עומק", "קורס הצלה", "קורס צלילת לילה",
    "השכרת ציוד צלילה", "השכרת ציוד", "צלילה חופשית", "סדנת צלילה חופשית",
    "לינת צוללים", "לינת צוללים זהב", "לינת צוללים חיסכון", "לינה", "רקפת", "סנטרל פארק",
    "ביטוח צלילה", "קורס דייבמאסטר", "קורס מדריך צלילה",
  ];
  for (const q of questions) {
    const reply = yesAfter(q);
    assert.doesNotMatch(reply, CLUB, q + " -> " + reply);
    for (const b of bookablesIn(q)) assert.ok(isVisitorBookingUrl(b.url), q + " -> " + b.url);
  }
});

test("every bookable link from the catalog equals the site's own לרכישה link", () => {
  // Same rule as the site's "לרכישה" button (deepsiam/views.tsx cartUrl).
  const siteCart = (p: (typeof PRODUCTS)[number]) =>
    (p.categories ?? []).includes("/deepsiam/promotions/lina-pratit")
      ? LODGING
      : INSURANCE[p.id] ?? `${p.source}?execute=addToCart`;
  const byUrl = new Set(PRODUCTS.map(siteCart));
  const questions = ["קורס כוכב 1", "קורס ניווט", "התמחות ציפה", "קורס סירה טבועה", "קורס נייטרוקס", "קורס חליפה יבשה", "ביטוח צלילה", "צלילת היכרות", "צלילת רענון", "צלילה מודרכת"];
  for (const q of questions) {
    for (const b of bookablesIn(q)) {
      if (/sochnim\.net|0542444505\.com|hotelpms|livostay|idive/.test(b.url)) continue;
      assert.ok(byUrl.has(b.url), q + " -> " + b.url + " is not a site לרכישה link");
    }
  }
});

test("freediving keeps its sochnim.net links", () => {
  const reply = yesAfter("צלילה חופשית");
  assert.match(reply, /sochnim\.net/);
  assert.doesNotMatch(reply, CLUB);
});

test("the offer itself does not add links", () => {
  const offer = withBookingOffer("צלילת היכרות עולה 363 שקלים.", [{ role: "user", content: "כמה עולה צלילת היכרות?" }]);
  assert.doesNotMatch(offer, CLUB);
});

test("safety net swaps club product links for the public purchase link and drops unknown ones", () => {
  assert.equal(withoutClubLinks("כאן: https://deepsiam.club/he/Home/product/1186/"), "כאן: " + INTRO);
  assert.equal(withoutClubLinks("כאן: https://deepsiam.club/he/Home/product/801/"), "כאן: " + REFRESH);
  assert.equal(withoutClubLinks("כאן: https://deepsiam.club/he/Home/product/804/"), "כאן: " + GUIDED);
  const unknown = withoutClubLinks("להזמנה: https://deepsiam.club/he/CMS/DivingSchool/\nאפשר להתקשר ל-054-2444505.");
  assert.doesNotMatch(unknown, CLUB);
  assert.match(unknown, /054-2444505/);
  const fine = "להזמנה: " + GUIDED;
  assert.equal(withoutClubLinks(fine), fine);
});

const FULL_INTRO = "https://deepsiam.co.il/he/scuba-diving/diving-with-instructor/Introductory/full-intro.html?execute=addToCart";

test("the full intro dive gets its own purchase link; a plain intro question keeps the short intro", () => {
  for (const q of ["צלילת היכרות מלאה", "כמה עולה צלילת היכרות מלאה?", "היכרות מלאה", "מה כוללת צלילת היכרות מלאה?"]) {
    const reply = yesAfter(q);
    assert.match(reply, /צלילת היכרות מלאה/, q);
    assert.ok(reply.includes(FULL_INTRO), q + " -> " + reply);
    assert.ok(!reply.includes(INTRO), q + " -> " + reply);
  }
  for (const q of ["צלילת היכרות", "כמה עולה צלילת היכרות?", "מתי יש צלילת היכרות?", "צלילת היכרות קצרה", "מה ההבדל בין צלילת היכרות קצרה למלאה?"]) {
    const reply = yesAfter(q);
    assert.ok(reply.includes(INTRO), q + " -> " + reply);
    assert.ok(!reply.includes(FULL_INTRO), q + " -> " + reply);
  }
  // The assistant listing both options does not turn a plain intro question into the full one.
  const both = yesAfter("צלילת היכרות", "צלילת היכרות קצרה 363 ש\"ח או צלילת היכרות מלאה 544 ש\"ח.\n" + BOOK_QUESTION);
  assert.ok(both.includes(INTRO) && !both.includes(FULL_INTRO), both);
});
