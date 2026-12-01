import { test } from "node:test";
import assert from "node:assert/strict";
import { isValidDateString, parseCalendarEventInput } from "./calendarEvent";

test("valid dates", () => {
  assert.equal(isValidDateString("2027-02-24"), true);
  assert.equal(isValidDateString("2027-02-30"), false);
  assert.equal(isValidDateString("24/2/2027"), false);
});

test("parses a full event", () => {
  const r = parseCalendarEventInput({
    title: "  אגד ספורט ימי ", date: "2027-02-24", startTime: "11:00", endTime: "13:00",
    notes: "", category: "sea", color: "#ff0000", participants: "50",
  });
  assert.ok(r.ok);
  if (r.ok) {
    assert.equal(r.value.title, "אגד ספורט ימי");
    assert.equal(r.value.participants, 50);
    assert.equal(r.value.notes, null);
    assert.equal(r.value.category, "sea");
  }
});

test("rejects bad input", () => {
  assert.equal(parseCalendarEventInput({ title: "", date: "2027-02-24" }).ok, false);
  assert.equal(parseCalendarEventInput({ title: "x", date: "2027-02-24", startTime: "12:00", endTime: "11:00" }).ok, false);
  assert.equal(parseCalendarEventInput({ title: "x", date: "2027-02-24", endTime: "11:00" }).ok, false);
  assert.equal(parseCalendarEventInput({ title: "x", date: "2027-02-24", participants: -1 }).ok, false);
});

test("unknown category falls back to other, all-day allowed", () => {
  const r = parseCalendarEventInput({ title: "x", date: "2027-02-24", category: "zzz" });
  assert.ok(r.ok && r.value.category === "other" && r.value.startTime === null);
});
