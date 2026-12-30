import assert from "node:assert/strict";
import test from "node:test";
import { lastDiveAnswer, LAST_DIVE_QUESTION, REFRESHER_URLS } from "./lastDive";
import { answerWelcome, type ChatTurn } from "./reply";
import { PRODUCTS } from "@/app/(content)/deepsiam/catalog";

const NOW = new Date("2026-12-16T07:39:00Z");
const lookup = async () => ({ ok: false }) as never;
const user = (content: string): ChatTurn[] => [{ role: "user", content }];

test("refresher URLs are the public 054 catalog product pages", () => {
  const pathOf = (id: string) => PRODUCTS.find(p => p.id === id)?.path;
  assert.equal(REFRESHER_URLS.basic, "https://www.0542444505.com" + pathOf("801"));
  assert.equal(REFRESHER_URLS.private, "https://www.0542444505.com" + pathOf("802"));
  assert.equal(REFRESHER_URLS.extended, "https://www.0542444505.com" + pathOf("803"));
  assert.match(REFRESHER_URLS.basic, /\/deepsiam\/scuba-diving\/diving-with-instructor\/refresh-dives\/refresh-dive$/);
});

test("a guided dive inquiry asks when they last dived", async () => {
  assert.equal(lastDiveAnswer(user("אני רוצה צלילה מודרכת"), NOW), LAST_DIVE_QUESTION);
  assert.match(await answerWelcome(user("אני רוצה צלילה מודרכת"), lookup, NOW), /הצלילה האחרונה/);
});

test("כוכב 2, כוכב 3 and advanced or specialty courses ask for the last dive", () => {
  for (const q of [
    "מתעניין בקורס כוכב 2",
    "קורס כוכב 3",
    "קורס צלילה מתקדם",
    "advanced course",
    "התמחות ניווט",
    "specialty course",
    "קורס דייבמאסטר",
  ]) {
    assert.equal(lastDiveAnswer(user(q), NOW), LAST_DIVE_QUESTION, q);
  }
});

test("כוכב 1, כוכב 1+2 and צלילת היכרות do not ask for the last dive", async () => {
  for (const q of ["אני רוצה קורס כוכב 1", "קורס כוכב 1+2", "קורס כוכב אחד ושתיים", "צלילת היכרות", "אני רוצה צלילת היכרות"]) {
    assert.equal(lastDiveAnswer(user(q), NOW), null, q);
    assert.doesNotMatch(await answerWelcome(user(q), lookup, NOW), /הצלילה האחרונה/, q);
  }
});

test("last dive a year ago requires a refresher explanation and the matching link", async () => {
  const history: ChatTurn[] = [
    { role: "user", content: "אני רוצה צלילה מודרכת" },
    { role: "assistant", content: LAST_DIVE_QUESTION },
    { role: "user", content: "לפני שנה" },
  ];
  const reply = lastDiveAnswer(history, NOW);
  assert.ok(reply);
  assert.match(reply!, /חוק/);
  assert.match(reply!, /רענון/);
  assert.match(reply!, new RegExp(REFRESHER_URLS.basic.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")));
  assert.equal(await answerWelcome(history, lookup, NOW), reply);
});

test("last dive two months ago does not require a refresher", async () => {
  const history: ChatTurn[] = [
    { role: "user", content: "אני רוצה צלילה מודרכת" },
    { role: "assistant", content: LAST_DIVE_QUESTION },
    { role: "user", content: "לפני חודשיים" },
  ];
  assert.equal(lastDiveAnswer(history, NOW), null);
  const reply = await answerWelcome(history, lookup, NOW);
  assert.doesNotMatch(reply, /צריך צלילת רענון|נדרשת צלילת רענון/);
});

test("after a recent last dive, a כוכב 2 inquiry continues with the כוכב 2 course", async () => {
  const history: ChatTurn[] = [
    { role: "user", content: "מתעניין בקורס כוכב 2" },
    { role: "assistant", content: LAST_DIVE_QUESTION },
    { role: "user", content: "לפני 3 חודשים" },
  ];
  assert.equal(lastDiveAnswer(history, NOW), null);
  const reply = await answerWelcome(history, lookup, NOW);
  assert.match(reply, /כוכב 2/);
  assert.match(reply, /0542444505\.com\/deepsiam\/diving-school\/basic-courses\/aa/);
  assert.doesNotMatch(reply, /1\+2|7 ימים|רענון|לא מצאתי באתר|הצלילה האחרונה/);
});

test("after a recent last dive, a guided dive inquiry continues with guided-dive info", async () => {
  const history: ChatTurn[] = [
    { role: "user", content: "אני רוצה צלילה מודרכת" },
    { role: "assistant", content: LAST_DIVE_QUESTION },
    { role: "user", content: "לפני חודשיים" },
  ];
  assert.equal(lastDiveAnswer(history, NOW), null);
  const reply = await answerWelcome(history, lookup, NOW);
  assert.match(reply, /מודרכת|מדריך/);
  assert.match(reply, /0542444505\.com\/deepsiam\/scuba-diving\/diving-with-instructor\/guided\/guided-dive/);
  assert.doesNotMatch(reply, /רענון|1\+2|לא מצאתי באתר|הצלילה האחרונה/);
});

test("צללתי לפני שנה is read as more than half a year", () => {
  const reply = lastDiveAnswer(user("צלילה מודרכת, צללתי לפני שנה"), NOW);
  assert.ok(reply);
  assert.match(reply!, /רענון/);
});

test("a stated last-dive date is not asked again", () => {
  assert.equal(lastDiveAnswer(user("אני רוצה צלילה מודרכת, צללתי לפני חודשיים"), NOW), null);
  const year = lastDiveAnswer(user("צלילה מודרכת, הצלילה האחרונה לפני שנה וחצי"), NOW);
  assert.ok(year);
  assert.match(year!, /רענון/);
  assert.doesNotMatch(year!, /מתי הייתה הצלילה האחרונה/);
});
