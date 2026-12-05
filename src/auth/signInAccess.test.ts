import assert from "node:assert/strict";
import test from "node:test";
import { decideSignIn, staffUserIdForSession, SIGN_IN_DENIED_PATH } from "./signInAccess";

const OWNER = "i0542444505@gmail.com";

test("decideSignIn allows the owner email, including case and surrounding spaces", () => {
  assert.equal(decideSignIn({ email: OWNER }), "owner");
  assert.equal(decideSignIn({ email: "I0542444505@Gmail.com" }), "owner");
  assert.equal(decideSignIn({ email: `  ${OWNER}  ` }), "owner");
});

test("decideSignIn allows a travel agent (cookie or existing code) without making them the owner", () => {
  assert.equal(decideSignIn({ email: "agent@example.com", agentLogin: true }), "agent");
  assert.equal(decideSignIn({ email: "agent@example.com", agentRecord: true }), "agent");
  assert.equal(decideSignIn({ email: OWNER, agentLogin: true }), "owner");
});

test("decideSignIn denies a random Google user, even a messages-allowlisted one, and anyone with no email", () => {
  assert.equal(decideSignIn({ email: "someone@gmail.com" }), "deny");
  assert.equal(decideSignIn({ email: "someone@gmail.com", agentLogin: false, agentRecord: false }), "deny");
  assert.equal(decideSignIn({ email: "" }), "deny");
  assert.equal(decideSignIn({}), "deny");
});

test("SIGN_IN_DENIED_PATH lands on /login with AccessDenied so the Hebrew message can be shown", () => {
  assert.equal(SIGN_IN_DENIED_PATH, "/login?error=AccessDenied");
});

test("staffUserIdForSession attaches the app_users id only when the email is the owner's", () => {
  assert.equal(staffUserIdForSession({ email: OWNER, appUserEmail: OWNER, appUserId: "owner-id" }), "owner-id");
  assert.equal(staffUserIdForSession({ email: "other@gmail.com", appUserEmail: OWNER, appUserId: "owner-id" }), "owner-id");
  assert.equal(staffUserIdForSession({ email: OWNER, appUserEmail: "other@gmail.com", appUserId: "owner-id" }), "owner-id");
  assert.equal(staffUserIdForSession({ email: "other@gmail.com", appUserEmail: "other@gmail.com", appUserId: "existing-staff-id" }), undefined);
  assert.equal(staffUserIdForSession({ email: "other@gmail.com", appUserId: "existing-staff-id" }), undefined);
  assert.equal(staffUserIdForSession({ email: OWNER, appUserId: null }), undefined);
});
