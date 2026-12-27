import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";
import { chatCopy, READY_QUESTIONS, READY_QUESTIONS_EN, THINKING_TEXT, THINKING_TEXT_EN } from "./copy";
import { chatLocaleFromPath, parseChatLocale } from "./locale";
import { englishCopyForPath, englishNameForProduct } from "./englishCopy";
import { answerWelcome, threeDayActivity, type ChatTurn } from "./reply";
import type { AvailabilityResult } from "./publicAvailability";
import { bookingFollowUp, withBookingOffer, BOOK_QUESTION } from "./booking";
import { BOOK_QUESTION_EN } from "./copy";
import { courseDateQuestion, formatCourseAnswer } from "./courseCalendar";
import { lodgingScope, safeOtherLodgingAnswer } from "./lodgingGuard";
import { expandEnglishQuery } from "./englishQuery";

const NOW = new Date("2026-12-16T07:39:00Z");
const chat = readFileSync("src/app/home/WelcomeChat.tsx", "utf8");
const launcher = readFileSync("src/components/siteChat/SiteChatLauncher.tsx", "utf8");
const launcherCss = readFileSync("src/components/siteChat/siteChatLauncher.css", "utf8");
const llm = readFileSync("src/lib/welcomeChat/llm.ts", "utf8");

function user(content: string): ChatTurn[] {
  return [{ role: "assistant", content: "hello" }, { role: "user", content }];
}

test("English Deep Siam paths select English chat, and Hebrew paths stay Hebrew", () => {
  assert.equal(chatLocaleFromPath("/en/deepsiam"), "en");
  assert.equal(chatLocaleFromPath("/en/deepsiam/scuba-diving/diving-with-instructor/Introductory/short-intro"), "en");
  assert.equal(chatLocaleFromPath("/deepsiam"), "he");
  assert.equal(chatLocaleFromPath("/"), "he");
  assert.equal(parseChatLocale("en"), "en");
  assert.equal(parseChatLocale("he"), "he");
  assert.equal(parseChatLocale("fr"), "he");
});

test("English chat copy covers the launcher, greeting, thinking label and preset questions", () => {
  const copy = chatCopy("en");
  assert.equal(copy.launcher, "Chat");
  assert.equal(copy.thinking, "Itzik is thinking…");
  assert.equal(copy.title, "Itzik");
  assert.match(copy.welcome, /I'm Itzik/);
  assert.deepEqual([...copy.readyQuestions], [...READY_QUESTIONS_EN]);
  assert.equal(THINKING_TEXT, "איציק חושב…");
  assert.equal(THINKING_TEXT_EN, "Itzik is thinking…");
  assert.deepEqual([...READY_QUESTIONS], [
    "מתי יש צלילת היכרות?",
    "מתי יש צלילות מודרכות?",
    "מתי יש צלילת רענון?",
  ]);
  assert.match(chat, /chatLocaleFromPath/);
  assert.match(chat, /locale: requestLocale/);
  assert.match(launcher, /chatLocaleFromPath/);
  assert.match(launcherCss, /\.site-chat-launcher\[dir="ltr"\]/);
});

test("English answers reuse published Deep Siam English names and prices", () => {
  assert.equal(englishNameForProduct("1186", "fallback"), "Short introductory dive in Eilat");
  assert.equal(englishNameForProduct("804", "fallback"), "Guided dive including equipment");
  const intro = englishCopyForPath("/deepsiam/scuba-diving/diving-with-instructor/Introductory/short-intro");
  assert.ok(intro);
  assert.match(intro!.text, /no experience and no licence/i);
});

test("English preset questions answer the next three days in English", async () => {
  for (const [question, activity] of [
    ["When is there an introductory dive?", "intro"],
    ["When are there guided dives?", "guided"],
    ["When is there a refresher dive?", "refresher"],
  ] as const) {
    assert.equal(threeDayActivity(user(question), "en"), activity);
    const reply = await answerWelcome(user(question), async (act, date) => ({
      ok: true,
      activity: act,
      date,
      times: [{ time: "09:00", free: 2 }],
      soldOut: false,
      allPassed: false,
      sourceUrl: "",
    } satisfies AvailabilityResult), NOW, "en");
    assert.match(reply, /Today/);
    assert.match(reply, /Tomorrow/);
    assert.match(reply, /day after tomorrow/);
    assert.doesNotMatch(reply, /[\u0590-\u05FF]/);
  }
});

test("Hebrew preset answers stay Hebrew when locale is omitted", async () => {
  const reply = await answerWelcome(user("מתי יש צלילת היכרות?"), async (activity, date) => ({
    ok: true,
    activity,
    date,
    times: [{ time: "09:00", free: 2 }],
    soldOut: false,
    allPassed: false,
    sourceUrl: "",
  }), NOW);
  assert.match(reply, /היום/);
  assert.match(reply, /מחר/);
});

test("English price answers use English product names and the same catalog prices", async () => {
  const reply = await answerWelcome(user("How much is an introductory dive?"), async () => ({ ok: false }), NOW, "en");
  assert.match(reply, /Short introductory dive in Eilat/);
  assert.match(reply, /363/);
  assert.match(reply, /544/);
  assert.match(reply, /Discount eligible/);
  assert.doesNotMatch(reply, /זכאי הנחה/);
  assert.doesNotMatch(reply, /[\u0590-\u05FF]/);
});

test("English booking offer and yes-follow-up stay in English and use English checkout links", () => {
  const offer = withBookingOffer("The short introductory dive is ₪363.", user("introductory dive"), "en");
  assert.ok(offer.endsWith(BOOK_QUESTION_EN));
  assert.equal(offer.includes(BOOK_QUESTION), false);
  const yes = bookingFollowUp([
    { role: "user", content: "introductory dive" },
    { role: "assistant", content: offer },
    { role: "user", content: "yes" },
  ], "en");
  assert.ok(yes);
  assert.match(yes!, /deepsiam\.co\.il\/en\//);
  assert.doesNotMatch(yes!, /deepsiam\.club/);
});

test("English course questions use published English course names", () => {
  const q = courseDateQuestion(user("When is the Deep Diver Specialty?"), "en");
  assert.deepEqual(q, { courses: ["deep"], overview: false });
  const text = formatCourseAnswer({ courses: ["deep"], overview: false }, [], NOW, "en");
  assert.match(text, /Deep Diver Specialty/);
  assert.doesNotMatch(text, /[\u0590-\u05FF]/);
});

test("English lodging questions still hit the same safety scopes", () => {
  assert.equal(lodgingScope("Is the Rakefet studio available?", "en"), "rakefet");
  assert.equal(lodgingScope("diver lodging for 2 guests", "en"), "divers");
  const safe = safeOtherLodgingAnswer("other", { checkIn: "2026-12-20", checkOut: "2026-12-22", adults: 2, children: 0 }, "en");
  assert.match(safe, /I do not have a chat connection to availability/);
  assert.doesNotMatch(safe, /יש מקום|פנויה/);
});

test("English query expansion keeps retrieval on the existing Hebrew site facts", () => {
  assert.match(expandEnglishQuery("When is there an introductory dive?"), /צלילת היכרות/);
  assert.match(expandEnglishQuery("Central Park suite"), /סנטרל פארק/);
});

test("English canned answers for Hebrew-only sources do not keep Hebrew labels", async () => {
  const { renderEnglishReply, hasHebrew } = await import("./englishRender");
  const rental = renderEnglishReply("Scuba equipment rental prices on the site:\n• ציוד צלילה ליום: ₪220 (זכאי הנחה ₪176)\n• מיכל: ₪40 (זכאי הנחה ₪32)");
  assert.match(rental, /Scuba kit for a day/);
  assert.match(rental, /Tank/);
  assert.match(rental, /Discount eligible/);
  assert.match(rental, /220/);
  assert.equal(hasHebrew(rental), false);

  const lodging = renderEnglishReply("• סטודיו רקפת – יחידה זוגית במשעול רקפת 3 (עד 4 אורחים)\n• לינת צוללים זהב – חבילת זהב באילת (לינת צוללים): חבילת זהב ללילה ₪98");
  assert.match(lodging, /Rakefet Studio Unit/);
  assert.match(lodging, /Gold Diver Lodging/);
  assert.match(lodging, /up to 4 guests/);
  assert.match(lodging, /₪98/);
  assert.equal(hasHebrew(lodging), false);

  const freediving = renderEnglishReply("• קורס צלילה חופשית בסיסי: ₪2500");
  assert.match(freediving, /Basic freediving course/);
  assert.match(freediving, /2500/);
  assert.equal(hasHebrew(freediving), false);
});

test("English gear sample answers render catalog names without Hebrew", async () => {
  const { focusedSiteAnswer } = await import("./siteAnswer");
  const { renderEnglishReply, hasHebrew } = await import("./englishRender");
  for (const question of ["What diving masks do you sell?", "What regulators do you sell?", "What dive boots do you sell?"]) {
    const reply = renderEnglishReply(focusedSiteAnswer(question, "en") || "");
    assert.ok(reply, question);
    assert.equal(hasHebrew(reply), false, reply);
    assert.match(reply, /₪/);
  }
});

test("the chat model stays gemini-2.5-flash-lite and the English prompt asks for English answers", () => {
  assert.match(llm, /google\/gemini-2\.5-flash-lite/);
  assert.match(llm, /Speak English/);
  assert.match(llm, /Do not mention supplier, agent or customer price lists/);
});
