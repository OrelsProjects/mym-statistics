import assert from "node:assert/strict";
import test from "node:test";
import {
  ENDED_CALL_TTL_MS,
  liveCallLabel,
  mergeLiveCall,
  sameLiveCall,
} from "./liveCall";

const server = {
  number: "0541234567",
  contactName: "דנה",
  startedAt: "2026-11-29T15:00:00.000Z",
};

test("a server call is shown as active", () => {
  assert.deepEqual(mergeLiveCall(undefined, server, 1), { ...server });
});

test("when the server clears the call it stays as ended, then expires", () => {
  const active = mergeLiveCall(undefined, server, 1);
  const ended = mergeLiveCall(active, null, 1000);
  assert.equal(ended?.ended, true);
  assert.equal(ended?.number, server.number);
  assert.equal(mergeLiveCall(ended, null, 1000 + ENDED_CALL_TTL_MS - 1), ended);
  assert.equal(mergeLiveCall(ended, null, 1001 + ENDED_CALL_TTL_MS), undefined);
});

test("a new call replaces an ended one", () => {
  const ended = { ...server, ended: true, endedAt: 5 };
  const next = {
    ...server,
    number: "0500000000",
    startedAt: "2026-11-29T15:10:00.000Z",
  };
  assert.deepEqual(mergeLiveCall(ended, next, 10), { ...next });
});

test("no call stays no call", () => {
  assert.equal(mergeLiveCall(undefined, null), undefined);
});

test("sameLiveCall and labels", () => {
  assert.equal(sameLiveCall({ ...server }, { ...server }), true);
  assert.equal(sameLiveCall({ ...server }, { ...server, ended: true }), false);
  assert.equal(sameLiveCall(undefined, { ...server }), false);
  assert.equal(liveCallLabel({ ...server }), "דנה · 0541234567");
  assert.equal(liveCallLabel({ ...server, contactName: null }), "0541234567");
});

test("after a reload, a recent lastCall from the server is shown as ended", () => {
  const now = Date.parse("2026-11-29T15:10:00.000Z");
  const lastCall = { ...server, endedAt: "2026-11-29T15:05:00.000Z" };
  const merged = mergeLiveCall(undefined, null, now, lastCall);
  assert.equal(merged?.ended, true);
  assert.equal(merged?.number, server.number);
  assert.equal(
    mergeLiveCall(undefined, null, now + ENDED_CALL_TTL_MS, lastCall),
    undefined,
  );
});
