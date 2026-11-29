import assert from "node:assert/strict";
import test from "node:test";
import { sanitizeAppLog, serializeAppLog } from "./appLog";

test("app log keeps scalar fields and drops secrets", () => {
  const out = sanitizeAppLog({
    event: "post",
    ok: false,
    code: 401,
    token: "x",
    nested: { a: 1 },
    msg: "bad",
  });
  assert.deepEqual(out, { event: "post", ok: false, code: 401, msg: "bad" });
  assert.equal(sanitizeAppLog({}), null);
  assert.equal(sanitizeAppLog(null), null);
});

test("app log payload is size-capped", () => {
  const big = {
    event: "e",
    ok: true,
    a: "x".repeat(300),
    b: "y".repeat(300),
    c: "z".repeat(300),
    d: "w".repeat(300),
    e2: "v".repeat(300),
    f: "u".repeat(300),
  };
  assert.ok(serializeAppLog(sanitizeAppLog(big)!).length <= 1500);
});
