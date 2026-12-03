import assert from "node:assert/strict";
import test from "node:test";
import { staffMayUseAgentCode } from "./agentAccess";

test("plain agents may use a code whether or not they are allowlisted", () => {
  assert.equal(staffMayUseAgentCode(false, false), true);
  assert.equal(staffMayUseAgentCode(false, true), true);
});

test("staff may use a code only when the email is on the messages allowlist", () => {
  assert.equal(staffMayUseAgentCode(true, false), false);
  assert.equal(staffMayUseAgentCode(true, true), true);
});
