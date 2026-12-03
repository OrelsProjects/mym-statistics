import assert from "node:assert/strict";
import test from "node:test";
import { makeAttemptLimiter, signAgentSession, verifyAgentSession } from "./agentCodeSession";

const secret = "test-secret-for-agent-session";

test("a signed session verifies and returns the code", () => {
  const tok = signAgentSession("r125", secret, 1_000_000);
  assert.deepEqual(verifyAgentSession(tok, secret, 1_000_000), { code: "r125" });
});

test("a tampered token is rejected", () => {
  const tok = signAgentSession("r125", secret, 1_000_000);
  assert.equal(verifyAgentSession(tok + "x", secret, 1_000_000), null);
  assert.equal(verifyAgentSession(tok, "other-secret", 1_000_000), null);
});

test("an expired token is rejected", () => {
  const tok = signAgentSession("r125", secret, 1_000_000, 10);
  assert.equal(verifyAgentSession(tok, secret, 1_000_000 + 11_000), null);
});

test("the limiter trips after too many failures", () => {
  const lim = makeAttemptLimiter(3, 60_000);
  assert.equal(lim.blocked("ip"), false);
  assert.equal(lim.failed("ip"), false);
  assert.equal(lim.failed("ip"), false);
  assert.equal(lim.failed("ip"), true);
  assert.equal(lim.blocked("ip"), true);
  lim.clear("ip");
  assert.equal(lim.blocked("ip"), false);
  assert.equal(lim.failed("ip"), false);
});
