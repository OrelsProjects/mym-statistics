import assert from "node:assert/strict";
import test from "node:test";
import { jerusalemInstant } from "@/lib/diary/tz";
import {
  calendarClock,
  courseStartVisible,
  dayIsPast,
  drawerShowsCategory,
  timedActivityVisible,
  upcomingDiveTimes,
  visibleCourseEvents,
  visibleDiveDays,
} from "./calendarVisibility";
import { CAT_NAME, COURSE_META, DIVE_META } from "./courseMeta";

const clockAt = (date: string, time: string) => calendarClock(jerusalemInstant(date, time));

test("past dates hide their activities and keep a course that is still running", () => {
  const clock = clockAt("2026-12-20", "11:10");
  assert.equal(dayIsPast("2026-12-19", clock), true);
  assert.equal(dayIsPast("2026-12-20", clock), false);
  const kept = visibleCourseEvents(
    [
      { k: "nitrox", s: "2026-12-18", e: "2026-12-19" },
      { k: "ow2", s: "2026-12-19", e: "2026-12-22" },
      { k: "deep", s: "2026-12-21", e: "2026-12-23" },
    ],
    clock,
  );
  assert.deepEqual(kept.map(event => event.k), ["ow2", "deep"]);
  assert.equal(courseStartVisible({ k: "ow2", s: "2026-12-19" }, clock), false);
});

test("today hides dive slots that already started in Asia/Jerusalem", () => {
  const clock = clockAt("2026-12-20", "11:10");
  const times = upcomingDiveTimes(
    { activity: "guided", date: "2026-12-20", times: ["08:30", "09:30", "10:30", "11:30", "11:45", "12:45", "13:30", "14:45"] },
    clock,
  );
  assert.deepEqual(times, ["11:30", "11:45", "12:45", "13:30", "14:45"]);
  assert.deepEqual(
    upcomingDiveTimes({ activity: "intro", date: "2026-12-21", times: ["08:30", "11:30"] }, clock),
    ["08:30", "11:30"],
  );
});

test("a dive disappears for today once every slot has passed", () => {
  const clock = clockAt("2026-12-20", "15:00");
  const days = visibleDiveDays(
    [
      { activity: "intro", date: "2026-12-20", times: ["08:30", "11:30", "14:45"] },
      { activity: "guided", date: "2026-12-20", times: ["15:30"] },
      { activity: "refresher", date: "2026-12-19", times: ["09:00"] },
    ],
    clock,
  );
  assert.deepEqual(days, [{ activity: "guided", date: "2026-12-20", times: ["15:30"], slots: [{ time: "15:30", free: null }] }]);
});

test("visible dive days keep the live remaining-spots count on each upcoming slot", () => {
  const clock = clockAt("2026-12-20", "11:10");
  const days = visibleDiveDays(
    [{
      activity: "intro",
      date: "2026-12-21",
      times: ["10:45", "13:45"],
      slots: [{ time: "10:45", free: 1 }, { time: "13:45", free: 2 }],
    }],
    clock,
  );
  assert.deepEqual(days[0].slots, [{ time: "10:45", free: 1 }, { time: "13:45", free: 2 }]);
});

test("כוכב 1 and כוכב 1+2 hide on today's start date from 10:00 Israel time", () => {
  const before = clockAt("2026-12-20", "09:59");
  const atCutoff = clockAt("2026-12-20", "10:00");
  assert.equal(courseStartVisible({ k: "ow1", s: "2026-12-20" }, before), true);
  assert.equal(courseStartVisible({ k: "ow12", s: "2026-12-20" }, before), true);
  assert.equal(courseStartVisible({ k: "ow1", s: "2026-12-20" }, atCutoff), false);
  assert.equal(courseStartVisible({ k: "ow12", s: "2026-12-20" }, atCutoff), false);
  assert.equal(courseStartVisible({ k: "ow1", s: "2026-12-21" }, atCutoff), true);
  assert.equal(courseStartVisible({ k: "ow12", s: "2026-12-21" }, atCutoff), true);
  assert.equal(courseStartVisible({ k: "nitrox", s: "2026-12-20" }, atCutoff), true);
});

test("another activity that starts today is hidden after its start time", () => {
  const clock = clockAt("2026-12-20", "11:10");
  assert.equal(timedActivityVisible("2026-12-20", "10:30", clock), false);
  assert.equal(timedActivityVisible("2026-12-20", "11:30", clock), true);
  assert.equal(courseStartVisible({ k: "nitrox", s: "2026-12-20", startTime: "10:30" }, clock), false);
  assert.equal(courseStartVisible({ k: "nitrox", s: "2026-12-20", startTime: "11:30" }, clock), true);
});

test("dive titles are the clean category names and the drawer omits a repeated badge", () => {
  assert.equal(DIVE_META.intro.t, "צלילת היכרות");
  assert.equal(DIVE_META.refresher.t, "צלילת רענון");
  assert.equal(DIVE_META.guided.t, "צלילה מודרכת");
  for (const meta of Object.values(DIVE_META)) {
    assert.equal(meta.t, CAT_NAME[meta.c]);
    assert.equal(drawerShowsCategory(meta), false);
    assert.doesNotMatch(meta.t, /קצרה|ארוכה|בסיסית|כולל ציוד/);
  }
  assert.equal(drawerShowsCategory(COURSE_META.ow1), true);
  assert.equal(CAT_NAME.courses, "קורסים");
});
