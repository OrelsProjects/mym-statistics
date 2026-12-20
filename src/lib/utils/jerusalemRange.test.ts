import assert from "node:assert/strict";
import test from "node:test";
import {
  jerusalemDateKey,
  jerusalemDayRange,
  previousJerusalemPeriod,
} from "./jerusalemRange";

test("jerusalemDayRange covers Israel midnight through the last millisecond of the end day", () => {
  const winter = jerusalemDayRange("2026-12-20", "2026-12-20");
  assert.ok(winter);
  assert.equal(winter!.fromDate.toISOString(), "2026-12-19T22:00:00.000Z");
  assert.equal(winter!.toDate.toISOString(), "2026-12-20T21:59:59.999Z");

  const summer = jerusalemDayRange("2026-07-01", "2026-07-01");
  assert.ok(summer);
  assert.equal(summer!.fromDate.toISOString(), "2026-06-30T21:00:00.000Z");
  assert.equal(summer!.toDate.toISOString(), "2026-07-01T20:59:59.999Z");
});

test("jerusalemDateKey uses the Israel calendar, not UTC", () => {
  assert.equal(jerusalemDateKey(new Date("2026-12-19T22:30:00.000Z")), "2026-12-20");
  assert.equal(jerusalemDateKey(new Date("2026-12-20T21:30:00.000Z")), "2026-12-20");
  assert.equal(jerusalemDateKey(new Date("2026-12-20T22:30:00.000Z")), "2026-12-21");
});

test("previousJerusalemPeriod keeps the same inclusive length", () => {
  assert.deepEqual(previousJerusalemPeriod("2026-12-20", "2026-12-20"), {
    prevFrom: "2026-12-19",
    prevTo: "2026-12-19",
  });
  assert.deepEqual(previousJerusalemPeriod("2026-12-14", "2026-12-20"), {
    prevFrom: "2026-12-07",
    prevTo: "2026-12-13",
  });
});
