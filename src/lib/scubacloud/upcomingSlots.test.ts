import assert from "node:assert/strict";
import test from "node:test";
import { israelNowStamp, withoutPastSlots } from "./upcomingSlots";
import type { TodayActivitiesData } from "./deskActivities";

const slot = (time: string, free: number) => ({
  time, start: `2026-11-30 ${time}:00`, end: "", capacity: 6, booked: 6 - free, free,
});

const data: TodayActivitiesData = {
  date: "2026-11-30",
  deskDate: "2026-11-30",
  sourceDateMatchesToday: true,
  source: "deskPlanEditCapacity",
  activities: [
    { key: "intro", name: "צלילות היכרות", sourceCode: "INT", slots: [slot("08:45", 1), slot("09:45", 1), slot("10:45", 1), slot("11:45", 1), slot("13:45", 2)], totalFree: 6 },
    { key: "guided", name: "צלילות מודרכות", sourceCode: "GD", slots: [slot("08:30", 6)], totalFree: 6 },
  ],
};

// 11:00 Israel time = 09:00 UTC (winter, UTC+2)
const at11 = new Date("2026-11-30T09:00:00Z");

test("israel stamp", () => {
  assert.equal(israelNowStamp(at11), "2026-11-30 11:00:00");
});

test("hides slots that already started", () => {
  const out = withoutPastSlots(data, at11);
  assert.deepEqual(out.activities[0].slots.map(s => s.time), ["11:45", "13:45"]);
  assert.equal(out.activities[0].totalFree, 3);
  assert.equal(out.activities[0].passedSlots, 3);
  assert.deepEqual(out.activities[1].slots, []);
  assert.equal(out.activities[1].passedSlots, 1);
  assert.equal(out.activities[1].totalFree, 0);
});

test("keeps everything early in the morning", () => {
  const out = withoutPastSlots(data, new Date("2026-11-30T04:00:00Z"));
  assert.equal(out.activities[0].slots.length, 5);
});
