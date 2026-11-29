import assert from "node:assert/strict";
import test from "node:test";
import {
  ONGOING_CALL_MAX_AGE_MS,
  isOngoingCallActive,
  parseOngoingCallBody,
  toPublicOngoingCall,
} from "./ongoingCall";

const now = new Date("2026-11-29T15:00:00.000Z");

test("parses the Android app body (snake_case, epoch ms)", () => {
  const startMs = now.getTime() - 5_000;
  const result = parseOngoingCallBody(
    { number: "054-244 4505", contact_name: " Dana ", start_date: startMs },
    now,
  );
  assert.equal(result.ok, true);
  if (result.ok) {
    assert.equal(result.value.number, "0542444505");
    assert.equal(result.value.contactName, "Dana");
    assert.equal(result.value.startedAt.getTime(), startMs);
  }
});

test("accepts camelCase, ISO dates and a missing contact name", () => {
  const iso = new Date(now.getTime() - 60_000).toISOString();
  const result = parseOngoingCallBody(
    { number: "+972542444505", startedAt: iso },
    now,
  );
  assert.equal(result.ok, true);
  if (result.ok) {
    assert.equal(result.value.number, "+972542444505");
    assert.equal(result.value.contactName, "");
    assert.equal(result.value.startedAt.toISOString(), iso);
  }
});

test("accepts epoch seconds", () => {
  const seconds = Math.floor(now.getTime() / 1000) - 10;
  const result = parseOngoingCallBody({ number: "123", start_date: seconds }, now);
  assert.equal(result.ok && result.value.startedAt.getTime(), seconds * 1000);
});

test("falls back to now for missing, future or very old start dates", () => {
  for (const start_date of [undefined, "garbage", now.getTime() + 3_600_000, now.getTime() - ONGOING_CALL_MAX_AGE_MS - 1]) {
    const result = parseOngoingCallBody({ number: "123", start_date }, now);
    assert.equal(result.ok && result.value.startedAt.getTime(), now.getTime());
  }
});

test("rejects bodies without a usable number", () => {
  assert.equal(parseOngoingCallBody(null, now).ok, false);
  assert.equal(parseOngoingCallBody([], now).ok, false);
  assert.equal(parseOngoingCallBody({}, now).ok, false);
  assert.equal(parseOngoingCallBody({ number: "abc" }, now).ok, false);
});

test("an ongoing call is active until it is stale or a completed call matches", () => {
  const call = { number: "1", contactName: "", createdAt: new Date(now.getTime() - 30_000) };
  assert.equal(isOngoingCallActive(call, null, now), true);
  assert.equal(isOngoingCallActive(null, null, now), false);
  // A completed call that started before this one (an earlier call) does not end it.
  assert.equal(isOngoingCallActive(call, new Date(now.getTime() - 10 * 60_000), now), true);
  // The completed row for this very call ends it.
  assert.equal(isOngoingCallActive(call, new Date(now.getTime() - 31_000), now), false);
  const stale = { ...call, createdAt: new Date(now.getTime() - ONGOING_CALL_MAX_AGE_MS - 1) };
  assert.equal(isOngoingCallActive(stale, null, now), false);
});

test("public shape uses null for an empty contact name", () => {
  const out = toPublicOngoingCall({ number: "1", contactName: "", createdAt: now });
  assert.deepEqual(out, { number: "1", contactName: null, startedAt: now.toISOString() });
});
