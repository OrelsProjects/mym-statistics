import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import test from "node:test";
import { fileURLToPath } from "node:url";
import {
  buildCapacityActivity,
  parseCapacityRows,
  parseCapacityTargetDate,
} from "./capacityActivities";

const html = readFileSync(
  join(dirname(fileURLToPath(import.meta.url)), "fixtures/editCapacityIntro.html"),
  "utf8",
);

test("parses the EditCapacity target date", () => {
  assert.equal(parseCapacityTargetDate(html), "2026-11-30");
});

test("parses time, capacity, reserved and free per row", () => {
  const rows = parseCapacityRows(html);
  assert.equal(rows.length, 7);
  assert.deepEqual(rows[0], { time: "08:45", capacity: 2, reserved: 1, free: 1 });
  assert.deepEqual(rows[6], { time: "14:45", capacity: 2, reserved: 0, free: 2 });
});

test("builds an activity with free totals and never negative free places", () => {
  const activity = buildCapacityActivity(
    "guided",
    [
      { time: "11:30", capacity: 6, reserved: 0, free: 6 },
      { time: "08:30", capacity: 6, reserved: 8, free: -2 },
    ],
    "2026-11-30",
  );
  assert.equal(activity.name, "צלילות מודרכות");
  assert.deepEqual(activity.slots.map(s => [s.time, s.free]), [["08:30", 0], ["11:30", 6]]);
  assert.equal(activity.totalFree, 6);
});
