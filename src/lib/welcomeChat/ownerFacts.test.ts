import test from "node:test";
import assert from "node:assert/strict";
import { ownerFactAnswer, APPROVED_FACTS, CALL_FACTS, STAR_GAZING_REPLY } from "./ownerFacts";
import { BOT_REPLY, polishOwnerStyle, asksIfBot } from "./ownerStyle";
import { focusedSiteAnswer } from "./siteAnswer";
import { answerWelcome } from "./reply";
import { bookingFollowUp, withBookingOffer, BOOK_QUESTION } from "./booking";
import { readFileSync } from "node:fs";

const lookup = async () => ({ ok: false }) as never;
const user = (content: string) => [{ role: "user" as const, content }];

test("approved facts are present for the model and templates", () => {
  assert.equal(APPROVED_FACTS.length, 8);
  assert.equal(CALL_FACTS.length, 17);
  const llm = readFileSync("src/lib/welcomeChat/llm.ts", "utf8");
  assert.match(llm, /OWNER_STYLE_PROMPT/);
  assert.match(llm, /approvedFactsBrief/);
  assert.match(llm, /google\/gemini-2.5-flash-lite/);
  assert.match(llm, /lastDivePrompt/);
});

test("guided dive arrival and what to bring are answered from approved facts", async () => {
  const q = "יש צלילות מודרכות? מתי צריך להגיע ומה צריך להביא?";
  const a = ownerFactAnswer(q);
  assert.ok(a);
  assert.match(a!, /^יש\./);
  assert.match(a!, /נרשמים בקישור ומגיעים לדלפק/);
  assert.match(a!, /תעודת הסמכה/);
  assert.match(a!, /ביטוח צלילה/);
  assert.doesNotMatch(a!, /לאיזה תאריך|לאיזה יום לבדוק/);
  const asked = await answerWelcome(user(q), lookup);
  assert.match(asked, /הצלילה האחרונה/);
  const viaRules = await answerWelcome(
    [{ role: "user", content: "צללתי לפני חודשיים" }, { role: "user", content: q }],
    lookup,
  );
  assert.equal(viaRules, a);
});

test("star gazing is answered in the owner illustration, as a group activity", () => {
  const a = ownerFactAnswer("מה כוללת תצפית הכוכבים במדבר?");
  assert.equal(a, STAR_GAZING_REPLY);
  assert.match(a!, /שעה וחצי בהרי אילת/);
  assert.match(a!, /הטבעות של שבתאי/);
  assert.match(a!, /פעילות קבוצתית/);
});

test("couple villa with pool is left to the general lodging flow", async () => {
  const q = "אנחנו זוג, יש לכם וילה זוגית עם בריכה?";
  assert.equal(ownerFactAnswer(q), null);
  const viaRules = await answerWelcome(user(q), lookup);
  assert.doesNotMatch(viaRules, /אין וילה זוגית עם בריכה ברשימת הלינה באתר/);
  assert.doesNotMatch(viaRules, /יש וילה|אין וילה/);
  assert.match(viaRules, /0542444505\.com\/lodging/);
});

test("kids snorkel rental is not swallowed by the scuba rental price list", () => {
  const q = "אפשר לשכור ציוד שנורקלינג לילדים?";
  assert.equal(focusedSiteAnswer(q), null);
  const a = ownerFactAnswer(q);
  assert.ok(a);
  assert.match(a!, /אפשר לשכור ציוד שנורקלינג, גם לילדים/);
  assert.doesNotMatch(a!, /ציוד צלילה ליום|equipment-rental|₪220/);
  assert.match(a!, /₪45|snorkel-gear-set/);
});

test("scuba rental questions still use the scuba price list", () => {
  const a = focusedSiteAnswer("כמה עולה השכרת ציוד צלילה?");
  assert.ok(a);
  assert.match(a!, /ציוד צלילה ליום/);
});

test("asking whether a refresher must be booked ahead is answered, not with open slots", async () => {
  const q = "צריך לקבוע רענון מראש?";
  const a = ownerFactAnswer(q);
  assert.equal(a, "רענון צריך לקבוע מראש.");
  const viaRules = await answerWelcome(user(q), lookup);
  assert.equal(viaRules, a);
  assert.doesNotMatch(viaRules, /היום|מחר|יש מקום|נותר/);
});

test("refresher before an advanced course is the day before", () => {
  assert.equal(ownerFactAnswer("רענון לפני קורס מתקדם באותו יום?"), APPROVED_FACTS[3]);
});

test("wreck dive usually leaves on Friday", () => {
  assert.equal(ownerFactAnswer("מתי יוצאת צלילה לספינה טרופה?"), APPROVED_FACTS[5]);
});

test("bot question is answered with the exact owner line, emoji kept, no booking prompt", () => {
  assert.equal(asksIfBot("אתה בוט?"), true);
  const a = ownerFactAnswer("אתה בוט?");
  assert.equal(a, "אני איציק, אבל וירטואלי 😊");
  assert.equal(a, BOT_REPLY);
  assert.equal(polishOwnerStyle(a!), BOT_REPLY);
  assert.match(polishOwnerStyle(a!), /😊/);
  const offered = withBookingOffer(polishOwnerStyle(a!), user("אתה בוט?"));
  assert.equal(offered, BOT_REPLY);
  assert.doesNotMatch(offered, new RegExp(BOOK_QUESTION));
});

test("numbered questions keep numbering", () => {
  const a = ownerFactAnswer("1. יש צלילות מודרכות?\n2. מתי צריך להגיע?\n3. מה צריך להביא?");
  assert.ok(a);
  assert.match(a!, /^1\. /);
  assert.match(a!, /\n2\. /);
});

test("style polish drops emoji, bangs and banned openers", () => {
  assert.equal(polishOwnerStyle("בשמחה! יש מקום 😊"), "יש מקום");
  assert.equal(polishOwnerStyle("לגבי הרענון, צריך לקבוע מראש."), "צריך לקבוע מראש.");
});

test("booking follow-up still matches תרצו להזמין and uses a short link instruction", () => {
  const offer = withBookingOffer("יש צלילה מודרכת.", user("צלילה מודרכת"));
  assert.ok(offer.endsWith(BOOK_QUESTION));
  const link = bookingFollowUp([
    { role: "user", content: "צלילה מודרכת" },
    { role: "assistant", content: offer },
    { role: "user", content: "כן" },
  ]);
  assert.match(link ?? "", /להירשם בקישור/);
  assert.match(link ?? "", /guided-dive\.html\?execute=addToCart/);
  assert.doesNotMatch(link ?? "", /בשמחה/);
});

test("the new owner facts answer the approved questions", () => {
  const cases: Array<[string, RegExp]> = [
    ["אפשר להזמין לילה אחד?", /שני לילות|מינימום שני/],
    ["הקורס כולל לינה?", /לא כולל לינה/],
    ["מה ההבדל בין זהב לחיסכון?", /הנחת לינת הצוללים|בערך בשליש/],
    ["אני וחברה רוצים להירשם, אפשר בהזמנה אחת?", /בנפרד ובשם שלו/],
    ["עד מתי המועדון פתוח?", /08:30 עד 16:30/],
    ["צריך להזמין ציוד מראש?", /בלי להזמין מראש/],
    ["מה זה המחיר הסגול?", /זכאי הנחה/],
    ["אפשר לבטל צלילה?", /cancellation-policy/],
    ["מתי מתחיל קורס כוכב?", /בכל יום ראשון/],
    ["אני שומר שבת", /לא צוללים בשבת/],
    ["לא צללתי 6 שנים", /יום רענון מורחב|רענון פרטי/],
    ["אני מוסמך והחבר עושה היכרות, אפשר לצלול יחד?", /אחד על אחד|בן זוג/],
    ["יש סיידמאונט?", /054-2444505/],
    ["מה זה קרייזי שארק?", /מתנפח נגרר/],
    ["אנחנו 20 איש לג׳יפים", /עד 7 משתתפים/],
    ["יש אוכל בטיול הג׳יפים?", /בלי אוכל/],
  ];
  for (const [q, re] of cases) {
    const a = ownerFactAnswer(q);
    assert.ok(a, q);
    assert.match(a!, re, q + " -> " + a);
    assert.doesNotMatch(a!, /😊/, q);
  }
  const brief = readFileSync("src/lib/welcomeChat/ownerFacts.ts", "utf8");
  assert.match(brief, /CALL_FACTS/);
  const style = readFileSync("src/lib/welcomeChat/ownerStyle.ts", "utf8");
  assert.match(style, /משפט קצר אחד שמסביר את הסיבה/);
  assert.match(style, /deepsiam\/calendar/);
});

test("availability questions with a date are not stolen by fact handlers", () => {
  assert.equal(ownerFactAnswer("יש צלילה מודרכת מחר?"), null);
  assert.equal(ownerFactAnswer("יש צלילת רענון היום?"), null);
  assert.equal(ownerFactAnswer("מתי יש צלילות מודרכות?"), null);
  assert.equal(ownerFactAnswer("מתעניין בקורס כוכב 2"), null);
});

test("cancellation questions summarize the terms and link the public policy page", async () => {
  for (const q of ["אפשר לבטל צלילה?", "מה תנאי הביטול לקבוצה?", "מה תנאי הביטול בלינה?"]) {
    const a = ownerFactAnswer(q);
    assert.ok(a, q);
    assert.match(a!, /מעל 48 שעות/);
    assert.match(a!, /בין 24 ל-48 שעות 50%/);
    assert.match(a!, /פחות מ-24 שעות או אי הגעה חיוב מלא/);
    assert.match(a!, /200 ₪/);
    assert.match(a!, /פחות מ-72 שעות/);
    assert.match(a!, /מעל 21 ימים/);
    assert.match(a!, /בין 14 ל-21 ימים 25%/);
    assert.match(a!, /רקפת ובאגס/);
    assert.match(a!, /עד שבוע לפני/);
    assert.match(a!, /10 ימים/);
    assert.match(a!, /סנטרל פארק עד 7 ימים/);
    assert.match(a!, /הדירות הפרטיות עד 5 ימים/);
    assert.match(a!, /https:\/\/www\.0542444505\.com\/cancellation-policy/);
    assert.doesNotMatch(a!, /עד יום לפני/);
    assert.doesNotMatch(a!, /לתנאי הביטול המדויקים אפשר לפנות/);
    assert.equal(await answerWelcome(user(q), lookup), a);
  }
});
