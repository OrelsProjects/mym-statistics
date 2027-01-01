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

test("decideSignIn lets a messages-allowlisted email sign in as staff, without becoming the owner", () => {
  assert.equal(decideSignIn({ email: "admin@example.com", messagesAdmin: true }), "staff");
  assert.equal(decideSignIn({ email: " Admin@Example.com ", messagesAdmin: true }), "staff");
  assert.equal(decideSignIn({ email: "admin@example.com", messagesAdmin: true, agentLogin: true, agentRecord: true }), "staff");
  assert.equal(decideSignIn({ email: OWNER, messagesAdmin: true, agentLogin: true }), "owner");
  assert.equal(decideSignIn({ email: "", messagesAdmin: true }), "deny");
});

test("decideSignIn lets a listed supplier viewer sign in with a limited identity, without becoming staff", () => {
  assert.equal(decideSignIn({ email: "rodrigo@deepsiam.co.il", limitedGrant: true }), "limited");
  assert.equal(decideSignIn({ email: "Rodrigo@DeepSiam.co.il", limitedGrant: true }), "limited");
  assert.equal(decideSignIn({ email: "viewer@example.com", limitedGrant: true, agentLogin: true, agentRecord: true }), "limited");
  assert.equal(decideSignIn({ email: "rodrigo@deepsiam.co.il", messagesAdmin: true, limitedGrant: true }), "staff");
  assert.equal(decideSignIn({ email: OWNER, limitedGrant: true }), "owner");
  assert.equal(decideSignIn({ email: "rodrigo@deepsiam.co.il" }), "deny");
});

test("decideSignIn denies a Google user who was not granted messages access, and anyone with no email", () => {
  assert.equal(decideSignIn({ email: "someone@gmail.com" }), "deny");
  assert.equal(decideSignIn({ email: "someone@gmail.com", messagesAdmin: false, agentLogin: false, agentRecord: false }), "deny");
  assert.equal(decideSignIn({ email: "" }), "deny");
  assert.equal(decideSignIn({}), "deny");
});

test("SIGN_IN_DENIED_PATH lands on /login with AccessDenied so the Hebrew message can be shown", () => {
  assert.equal(SIGN_IN_DENIED_PATH, "/login?error=AccessDenied");
});

test("staffUserIdForSession attaches app_users id for the owner, a granted messages admin, and a supplier viewer", () => {
  assert.equal(staffUserIdForSession({ email: OWNER, appUserEmail: OWNER, appUserId: "owner-id" }), "owner-id");
  assert.equal(staffUserIdForSession({ email: "other@gmail.com", appUserEmail: OWNER, appUserId: "owner-id" }), "owner-id");
  assert.equal(staffUserIdForSession({ email: OWNER, appUserEmail: "other@gmail.com", appUserId: "owner-id" }), "owner-id");
  assert.equal(staffUserIdForSession({ email: "admin@example.com", appUserEmail: "admin@example.com", appUserId: "admin-id", messagesAdmin: true }), "admin-id");
  assert.equal(staffUserIdForSession({ email: "rodrigo@deepsiam.co.il", appUserEmail: "rodrigo@deepsiam.co.il", appUserId: "rodrigo-id", limitedGrant: true }), "rodrigo-id");
  assert.equal(staffUserIdForSession({ email: "other@gmail.com", appUserEmail: "other@gmail.com", appUserId: "existing-staff-id" }), undefined);
  assert.equal(staffUserIdForSession({ email: "other@gmail.com", appUserEmail: "other@gmail.com", appUserId: "existing-staff-id", messagesAdmin: false }), undefined);
  assert.equal(staffUserIdForSession({ email: "other@gmail.com", appUserId: "existing-staff-id" }), undefined);
  assert.equal(staffUserIdForSession({ email: OWNER, appUserId: null }), undefined);
  assert.equal(staffUserIdForSession({ email: "admin@example.com", appUserId: null, messagesAdmin: true }), undefined);
  assert.equal(staffUserIdForSession({ email: "rodrigo@deepsiam.co.il", appUserId: null, limitedGrant: true }), undefined);
});
