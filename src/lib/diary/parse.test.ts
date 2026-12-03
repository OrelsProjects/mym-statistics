import test from "node:test";
import assert from "node:assert/strict";
import { parseDiaryText } from "./parse";

// Thursday 3 December 2026, 16:42 Jerusalem (UTC+2)
const NOW = new Date("2026-12-03T14:42:00Z");
const p = (t: string) => parseDiaryText(t, NOW);

test("the example from Itzik: meeting with Shlomi on Sunday 14:00, remind an hour before", () => {
  const d = p("מורן, תרשמי לי פגישה עם שלומי ביום ראשון ב-14:00 ותזכירי שעה לפני");
  assert.equal(d.title, "פגישה עם שלומי");
  assert.equal(d.type, "meeting");
  assert.equal(d.date, "2026-12-06");
  assert.equal(d.time, "14:00");
  assert.equal(d.remindDate, "2026-12-06");
  assert.equal(d.remindTime, "13:00");
});

test("relative days", () => {
  assert.equal(p("תרשמי לי צלילת היכרות היום ב-09:30").date, "2026-12-03");
  assert.equal(p("תרשמי לי צלילת היכרות מחר ב-09:30").date, "2026-12-04");
  assert.equal(p("טיול ג'יפים מחרתיים ב-08:00").date, "2026-12-05");
  assert.equal(p("פגישה בעוד 3 ימים").date, "2026-12-06");
  assert.equal(p("פגישה בעוד שבוע ב-10:00").date, "2026-12-10");
});

test("weekday names are always upcoming", () => {
  assert.equal(p("פגישה ביום חמישי ב-10:00").date, "2026-12-10"); // today is Thursday -> next one
  assert.equal(p("פגישה ביום שני").date, "2026-12-07");
  assert.equal(p("פגישה בשבת").date, "2026-12-05");
  assert.equal(p("פגישה ביום ראשון בשבוע הבא").date, "2026-12-06");
});

test("numeric and named dates", () => {
  assert.equal(p("פגישה ב-12/12 ב-11:00").date, "2026-12-12");
  assert.equal(p("פגישה 15.12 בשעה 9:00").date, "2026-12-15");
  assert.equal(p("פגישה ב-20 לדצמבר").date, "2026-12-20");
  assert.equal(p("פגישה 5 בינואר").date, "2027-01-05"); // already passed this year
  assert.equal(p("פגישה 12/12/2027").date, "2027-12-12");
});

test("times", () => {
  assert.equal(p("פגישה מחר ב-14:00").time, "14:00");
  assert.equal(p("פגישה מחר בשעה 8").time, "08:00");
  assert.equal(p("פגישה מחר ב-8 בערב").time, "20:00");
  assert.equal(p("פגישה מחר בשלוש וחצי אחר הצהריים").time, "15:30");
  assert.equal(p("פגישה מחר בבוקר").time, "09:00");
  assert.equal(p("פגישה מחר").time, null);
});

test("reminder offsets", () => {
  const a = p("פגישה מחר ב-10:00 ותזכירי לי 30 דקות לפני");
  assert.equal(a.remindTime, "09:30");
  const b = p("פגישה מחר ב-10:00 ותזכירי חצי שעה לפני");
  assert.equal(b.remindTime, "09:30");
  const c = p("פגישה ב-12/12 ב-10:00 ותזכירי לי יום לפני");
  assert.equal(c.remindDate, "2026-12-11");
  assert.equal(c.remindTime, "10:00");
  const d = p("פגישה מחר ב-15:00 ותזכירי לי ב-14:00");
  assert.equal(d.remindDate, "2026-12-04");
  assert.equal(d.remindTime, "14:00");
  assert.equal(d.time, "15:00");
});

test("types by keyword", () => {
  assert.equal(p("צלילת היכרות מחר ב-09:00").type, "dive");
  assert.equal(p("קורס OWD ביום ראשון").type, "dive");
  assert.equal(p("טיול גיפים מחר").type, "jeep");
  assert.equal(p("טיול ג'יפים לטימנע מחר ב-14:00").type, "jeep");
  assert.equal(p("פגישה עם אנג'ל מחר").type, "meeting");
  assert.equal(p("תרשמי לי תזכורת להתקשר לאנג'ל מחר ב-16:30").type, "reminder");
  assert.equal(p("תזכירי לי לחדש ביטוח ביום שני").type, "reminder");
  assert.equal(p("לקנות מים").type, "reminder");
});

test("titles are cleaned", () => {
  assert.equal(p("תרשמי לי תזכורת להתקשר לאנג'ל מחר ב-16:30").title, "להתקשר לאנג'ל");
  assert.equal(p("תזכירי לי לחדש ביטוח ביום שני").title, "לחדש ביטוח");
  assert.equal(p("מורן, תוסיפי ליומן צלילת היכרות עם משפחת כהן מחר בשעה 09:00").title, "צלילת היכרות עם משפחת כהן");
  assert.equal(p("מחר").title, "תזכורת");
});

test("defaults and notes", () => {
  const d = p("פגישה עם שלומי");
  assert.equal(d.date, "2026-12-03");
  assert.ok(d.notes.some(n => n.includes("תאריך")));
  assert.ok(d.notes.some(n => n.includes("שעה")));
});

test("DST: Jerusalem summer time (UTC+3)", () => {
  const summer = new Date("2027-07-01T09:00:00Z");
  const d = parseDiaryText("פגישה מחר ב-14:00 ותזכירי שעה לפני", summer);
  assert.equal(d.date, "2027-07-02");
  assert.equal(d.remindTime, "13:00");
});
