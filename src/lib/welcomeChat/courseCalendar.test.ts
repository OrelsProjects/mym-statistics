import test from "node:test";
import assert from "node:assert/strict";
import { courseDateQuestion, courseOfTitle, formatCourseAnswer, parseCourseCalendar, toPublicCourseEvents } from "./courseCalendar";

const ICS = [
  "BEGIN:VCALENDAR",
  "BEGIN:VEVENT",
  "UID:deep",
  "DTSTART;VALUE=DATE:20260913",
  "DTEND;VALUE=DATE:20260915",
  "RRULE:FREQ=MONTHLY;BYDAY=2SU",
  "EXDATE;VALUE=DATE:20261011",
  "SUMMARY:התמחות עומק",
  "END:VEVENT",
  "BEGIN:VEVENT",
  "UID:priv",
  "DTSTART;VALUE=DATE:20270105",
  "DTEND;VALUE=DATE:20270106",
  "SUMMARY:(T) רוני הרשקו",
  "END:VEVENT",
  "BEGIN:VEVENT",
  "UID:named",
  "DTSTART;VALUE=DATE:20270106",
  "DTEND;VALUE=DATE:20270107",
  "SUMMARY:התמחות עומק אלעד ויובל",
  "END:VEVENT",
  "BEGIN:VEVENT",
  "UID:moved",
  "DTSTART;VALUE=DATE:20270112",
  "DTEND;VALUE=DATE:20270114",
  "RRULE:FREQ=MONTHLY;BYDAY=1TU",
  "SUMMARY:התמחות איזון",
  "END:VEVENT",
  "BEGIN:VEVENT",
  "UID:moved",
  "RECURRENCE-ID;VALUE=DATE:20270202",
  "DTSTART;VALUE=DATE:20270203",
  "DTEND;VALUE=DATE:20270205",
  "SUMMARY:התמחות איזון",
  "END:VEVENT",
  "END:VCALENDAR",
].join("\r\n");

test("expands monthly rules, skips excluded dates and applies moved occurrences", () => {
  const all = parseCourseCalendar(ICS, "2026-12-16", "2027-03-31");
  assert.deepEqual(all.filter(o => o.course === "deep").map(o => o.start + "/" + o.end), [
    "2027-01-10/2027-01-11",
    "2027-02-14/2027-02-15",
    "2027-03-14/2027-03-15",
  ]);
  assert.deepEqual(all.filter(o => o.course === "buoyancy").map(o => o.start), ["2027-01-12", "2027-02-03", "2027-03-02"]);
});

test("private and named entries are not treated as courses", () => {
  assert.equal(courseOfTitle("(T) רוני הרשקו"), null);
  assert.equal(courseOfTitle("התמחות עומק אלעד ויובל"), null);
  assert.equal(courseOfTitle("גולן פרץ 0543216248"), null);
  assert.equal(courseOfTitle(" צולל עומק ")?.course.key, "deep");
  assert.equal(courseOfTitle("התמחות עומק- ההתמחות מלאה")?.full, true);
});

test("detects course date questions and leaves the banners alone", () => {
  const q = (t: string) => courseDateQuestion([{ role: "user", content: t }]);
  assert.deepEqual(q("מתי יש התמחות עומק?")?.courses, ["deep"]);
  assert.deepEqual(q("מתי יש התמחות ניווט?")?.courses, ["nav"]);
  assert.equal(q("מתי יש צלילת היכרות?"), null);
  assert.equal(q("מתי יש צלילות מודרכות?"), null);
  assert.equal(q("מתי יש צלילת רענון?"), null);
  assert.equal(q("כמה עולה התמחות עומק?"), null);
  assert.deepEqual(q("מתי מתחיל קורס צלילה?")?.courses, ["ow12"]);
});

test("public calendar events keep exclusive end dates and drop private titles", () => {
  const all = parseCourseCalendar(ICS, "2026-12-16", "2027-03-31");
  const pub = toPublicCourseEvents(all);
  assert.deepEqual(pub.filter(o => o.k === "deep").map(o => o.s + "/" + o.e), [
    "2027-01-10/2027-01-12",
    "2027-02-14/2027-02-16",
    "2027-03-14/2027-03-16",
  ]);
  assert.equal(pub.some(o => o.k.includes("רוני") || o.s === "2027-01-05"), false);
  const keys = new Set(pub.map(o => o.s + "|" + o.k));
  assert.equal(keys.size, pub.length);
});

test("says honestly when the calendar can't be read", () => {
  const text = formatCourseAnswer({ courses: ["deep"], overview: false }, null, new Date("2026-12-16T10:00:00Z"));
  assert.match(text, /לא הצלחתי לקרוא/);
  assert.doesNotMatch(text, /\d+\.\d+/);
});
