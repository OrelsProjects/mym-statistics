import assert from "node:assert/strict";
import test from "node:test";
import { CANNOT_CONFIRM } from "./copy";
import type { AvailabilityResult } from "./publicAvailability";
import { answerWelcome, asksAvailability, type ChatTurn } from "./reply";

const NOW = new Date("2026-12-16T07:39:00Z");

function user(content: string): ChatTurn[] {
  return [{ role: "assistant", content: "ברוך הבא" }, { role: "user", content }];
}

test("an intro dive today is answered from the lookup, with the catalog price", async () => {
  const seen: string[] = [];
  const lookup = async (activity: "intro" | "guided" | "refresher", date: string): Promise<AvailabilityResult> => {
    seen.push(`${activity}|${date}`);
    return {
      ok: true,
      activity,
      date,
      times: [{ time: "12:45", free: 1 }],
      soldOut: false,
      allPassed: false,
      sourceUrl: "https://deepsiam.club/he/Home/product/1186/",
    };
  };
  const reply = await answerWelcome(user("יש לכם צלילת היכרות היום?"), lookup, NOW);
  assert.deepEqual(seen, ["intro|2026-12-16"]);
  assert.match(reply, /בשעה/);
  assert.match(reply, /12:45/);
  assert.match(reply, /יש מקום/);
  assert.match(reply, /363/);
  assert.doesNotMatch(reply, /וואטסאפ|whatsapp/i);
  assert.equal(asksAvailability(user("יש לכם צלילת היכרות היום?"), NOW), true);
});

test("a failed lookup never claims there is space", async () => {
  const lookup = async (): Promise<AvailabilityResult> => ({ ok: false });
  const reply = await answerWelcome(user("יש צלילת היכרות היום?"), lookup, NOW);
  assert.equal(reply, CANNOT_CONFIRM);
  assert.doesNotMatch(reply, /\d{2}:\d{2}/);
});

test("a sold-out day is said plainly", async () => {
  const lookup = async (activity: "intro" | "guided" | "refresher", date: string): Promise<AvailabilityResult> => ({
    ok: true,
    activity,
    date,
    times: [],
    soldOut: true,
    allPassed: false,
    sourceUrl: "https://deepsiam.club/he/Home/product/801/",
  });
  const reply = await answerWelcome(user("יש צלילת רענון היום?"), lookup, NOW);
  assert.match(reply, /אין כרגע מקום/);
  assert.doesNotMatch(reply, /יש מקום/);
});

test("a date follow-up keeps the activity from the previous line", async () => {
  const seen: string[] = [];
  const lookup = async (activity: "intro" | "guided" | "refresher", date: string): Promise<AvailabilityResult> => {
    seen.push(`${activity}|${date}`);
    return { ok: true, activity, date, times: [{ time: "09:00", free: null }], soldOut: false, allPassed: false, sourceUrl: "x" };
  };
  const history: ChatTurn[] = [
    { role: "user", content: "יש צלילת היכרות?" },
    { role: "assistant", content: "לאיזה תאריך?" },
    { role: "user", content: "מחר" },
  ];
  const reply = await answerWelcome(history, lookup, NOW);
  assert.deepEqual(seen, ["intro|2026-12-17"]);
  assert.match(reply, /09:00/);
});

test("a price question uses the catalog and does not invent a slot", async () => {
  let calls = 0;
  const lookup = async (): Promise<AvailabilityResult> => {
    calls += 1;
    return { ok: false };
  };
  const reply = await answerWelcome(user("כמה עולה צלילת היכרות?"), lookup, NOW);
  assert.equal(calls, 0);
  assert.match(reply, /363/);
  assert.match(reply, /544/);
  assert.doesNotMatch(reply, /\d{2}:\d{2}/);
});

test("a ready-question banner answers availability for the next three days", async () => {
  for (const [question, activity] of [
    ["מתי יש צלילת היכרות?", "intro"],
    ["מתי יש צלילות מודרכות?", "guided"],
    ["מתי יש צלילת רענון?", "refresher"],
  ] as const) {
    const seen: string[] = [];
    const lookup = async (act: "intro" | "guided" | "refresher", date: string): Promise<AvailabilityResult> => {
      seen.push(act + "|" + date);
      return { ok: true, activity: act, date, times: [{ time: "09:00", free: 2 }], soldOut: false, allPassed: false, sourceUrl: "" };
    };
    const history = activity === "guided"
      ? [
          { role: "assistant" as const, content: "ברוך הבא" },
          { role: "user" as const, content: "צללתי לפני חודשיים" },
          { role: "user" as const, content: question },
        ]
      : user(question);
    const reply = await answerWelcome(history, lookup, NOW);
    assert.deepEqual(seen.sort(), [activity + "|2026-12-16", activity + "|2026-12-17", activity + "|2026-12-18"]);
    assert.match(reply, /היום/);
    assert.match(reply, /מחר/);
    assert.match(reply, /מחרתיים/);
  }
});

test("a ready-question banner never guesses when every lookup fails", async () => {
  const reply = await answerWelcome(user("מתי יש צלילת היכרות?"), async () => ({ ok: false }), NOW);
  assert.equal(reply, CANNOT_CONFIRM);
});
