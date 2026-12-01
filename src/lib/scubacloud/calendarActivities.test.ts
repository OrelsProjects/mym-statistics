import { test } from "node:test";
import assert from "node:assert/strict";
import { classifyActivity, datesBetween, groupDay, type ReservationLine } from "./calendarActivities";

test("classifies activity names", () => {
  assert.equal(classifyActivity("צלילת היכרות"), "intro");
  assert.equal(classifyActivity("צלילת רענון"), "refresher");
  assert.equal(classifyActivity("צלילה מודרכת"), "guided");
  assert.equal(classifyActivity("קורס דייבמאסטר"), "course");
  assert.equal(classifyActivity("חבילת OW + AA"), "course");
  assert.equal(classifyActivity("קורס נייטרוקס"), "course");
  assert.equal(classifyActivity("צלילת הכרות קצרה"), "intro");
  assert.equal(classifyActivity("התמחות עומק"), "course");
  assert.equal(classifyActivity("צולל סיידמאונט"), "course");
  assert.equal(classifyActivity("לינה בלבד"), null);
  assert.equal(classifyActivity("השכרת ציוד"), null);
});

test("groups a day's lines by activity and time, skipping cancelled and other dates", () => {
  const l = (id: string, activity: string, time: string, instructor: string, status = "שובץ", date = "01.12.26", name = "n" + id): ReservationLine =>
    ({ id, activity, name, date, time, status, instructor });
  const events = groupDay("2026-12-01", [
    l("1", "צלילה מודרכת", "11:30", "תם רדאי"),
    l("2", "צלילה מודרכת", "11:30", "תם רדאי"),
    l("3", "צלילה מודרכת", "11:30", "לא נקבע", "מבוטל"),
    l("4", "צלילה מודרכת", "13:30", "ארז"),
    l("5", "צלילת רענון", "11:30", "איתי"),
    l("6", "לינה בלבד", "", ""),
    l("7", "צלילה מודרכת", "11:30", "x", "שובץ", "02.12.26"),
    l("1", "צלילה מודרכת", "11:30", "תם רדאי"),
  ]);
  assert.equal(events.length, 3);
  const g = events.find(e => e.kind === "guided" && e.startTime === "11:30")!;
  assert.equal(g.participants, 2);
  assert.deepEqual(g.instructors, ["תם רדאי"]);
  assert.deepEqual(g.names, ["n1", "n2"]);
  assert.equal(events.find(e => e.kind === "refresher")!.participants, 1);
});

test("datesBetween is inclusive and capped", () => {
  assert.deepEqual(datesBetween("2026-12-30", "2027-01-02"), ["2026-12-30", "2026-12-31", "2027-01-01", "2027-01-02"]);
  assert.equal(datesBetween("2026-01-01", "2026-12-31").length, 14);
});
