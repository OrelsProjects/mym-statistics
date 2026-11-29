import assert from "node:assert/strict";
import test from "node:test";
import {
  buildTodayActivities,
  collectDeskEntrySlots,
  datePartFromDeskDateTime,
  mapDeskActivityCode,
  timePartFromDeskDateTime,
} from "./deskActivities";

const timeline = {
  "4": {
    name: "פעילויות דלפק",
    events: {
      "2026-11-29": [
        {
          Id: 16,
          name: "INT",
          start: "2026-11-29 10:45:00",
          end: "2026-11-29 11:44:00",
          capacity: 2,
          entry_point: true,
          hash: "h1",
          type: 0,
          parent_id: 4,
        },
        {
          Id: 6,
          name: "GD",
          start: "2026-11-29 11:30:00",
          end: "2026-11-29 12:29:00",
          capacity: 6,
          entry_point: true,
          hash: "h2",
          type: 0,
          parent_id: 4,
        },
        {
          Id: 3,
          name: "REF",
          start: "2026-11-29 13:00:00",
          end: "2026-11-29 13:59:00",
          capacity: 6,
          entry_point: true,
          hash: "h3",
          type: 0,
          parent_id: 4,
        },
        {
          Id: 27,
          name: "TGD",
          start: "2026-11-29 09:00:00",
          end: "2026-11-29 13:03:00",
          capacity: 6,
          entry_point: true,
          hash: "h4",
          type: 0,
          parent_id: 4,
        },
        {
          Id: 99,
          name: "INT",
          start: "2026-11-28 10:45:00",
          end: "2026-11-28 11:44:00",
          capacity: 2,
          entry_point: true,
          hash: "yesterday",
          type: 0,
          parent_id: 4,
        },
      ],
    },
  },
  "3": {
    name: "קורסים בסיסיים",
    events: {
      "2026-11-29": [
        {
          Id: 23,
          name: "OW+AA",
          start: "2026-11-29 09:00:00",
          end: "2026-11-29 16:07:00",
          capacity: 60,
          entry_point: true,
          hash: "course",
          type: 0,
          parent_id: 3,
        },
      ],
    },
  },
};

test("date and time helpers read desk timestamps", () => {
  assert.equal(datePartFromDeskDateTime("2026-11-29 09:45:00"), "2026-11-29");
  assert.equal(timePartFromDeskDateTime("2026-11-29 09:45:00"), "09:45");
});

test("mapDeskActivityCode maps INT, GD and REF only", () => {
  assert.equal(mapDeskActivityCode("INT")?.name, "צלילות היכרות");
  assert.equal(mapDeskActivityCode("gd")?.name, "צלילות מודרכות");
  assert.equal(mapDeskActivityCode("REF")?.name, "צלילות רענון");
  assert.equal(mapDeskActivityCode("TGD"), null);
  assert.equal(mapDeskActivityCode("OW+AA"), null);
});

test("collectDeskEntrySlots keeps only today's desk-activity entry points", () => {
  const slots = collectDeskEntrySlots(timeline, "2026-11-29");
  assert.deepEqual(
    slots.map(s => s.name).sort(),
    ["GD", "INT", "REF", "TGD"],
  );
  assert.ok(slots.every(s => s.start.startsWith("2026-11-29")));
});

test("buildTodayActivities groups leftover places by type and time", () => {
  const slots = collectDeskEntrySlots(timeline, "2026-11-29").map(slot => ({
    ...slot,
    booked: slot.name === "INT" ? 1 : 0,
  }));
  const activities = buildTodayActivities(slots, "2026-11-29");
  assert.equal(activities[0].name, "צלילות היכרות");
  assert.equal(activities[0].slots.length, 1);
  assert.equal(activities[0].slots[0].time, "10:45");
  assert.equal(activities[0].slots[0].free, 1);
  assert.equal(activities[1].slots[0].time, "11:30");
  assert.equal(activities[1].slots[0].free, 6);
  assert.equal(activities[2].slots[0].time, "13:00");
  assert.equal(activities[2].totalFree, 6);
  assert.ok(activities.every(a => a.sourceCode !== "TGD"));
});
