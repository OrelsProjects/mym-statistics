import assert from "node:assert/strict";
import test from "node:test";
import { ADMIN_HOME_PATH, AGENTS_CATALOG_PATH } from "../lib/rootDestination";
import { destinationForExistingSession, isAuthPage } from "./loginDestination";
import { authRedirectFor } from "./authRedirect";

test("isAuthPage matches /login and /register only", () => {
  assert.equal(isAuthPage("/login"), true);
  assert.equal(isAuthPage("/login/"), true);
  assert.equal(isAuthPage("/register"), true);
  assert.equal(isAuthPage("/messages"), false);
  assert.equal(isAuthPage("/"), false);
});

test("an existing staff session skips Google and returns to /messages", () => {
  assert.equal(destinationForExistingSession({ user: { userId: "staff-1", email: "owner@example.com" } }), ADMIN_HOME_PATH);
  assert.equal(ADMIN_HOME_PATH, "/messages");
});

test("a limited supplier viewer returns to the supplier pricelist, not /messages", () => {
  assert.equal(
    destinationForExistingSession({ user: { userId: "viewer-1", email: "rodrigo@deepsiam.co.il", limited: true, staff: false } }),
    "/prices?tab=suppliers",
  );
  assert.equal(
    destinationForExistingSession(
      { user: { userId: "viewer-1", email: "viewer@example.com", limited: true, staff: false } },
      "/activity",
    ),
    "/activity",
  );
});

test("an existing agent Google session goes to the catalog, not the staff messages screen", () => {
  assert.equal(destinationForExistingSession({ user: { email: "agent@example.com" } }), AGENTS_CATALOG_PATH);
  assert.equal(destinationForExistingSession({ user: { userId: null } }), AGENTS_CATALOG_PATH);
});

test("no session stays on the login form", () => {
  assert.equal(destinationForExistingSession(null), null);
  assert.equal(destinationForExistingSession(undefined), null);
  assert.equal(destinationForExistingSession({}), null);
});

test("opening /login after leaving /messages still redirects a signed-in owner to /messages", () => {
  assert.equal(
    authRedirectFor({
      status: "authenticated",
      pathname: "/login",
      publicShare: false,
      messagesGate: false,
      staff: true,
    }),
    "/messages",
  );
});

test("a signed-in owner on /messages or the public homepage is not bounced", () => {
  assert.equal(
    authRedirectFor({
      status: "authenticated",
      pathname: "/messages",
      publicShare: false,
      messagesGate: true,
      staff: true,
    }),
    null,
  );
  assert.equal(
    authRedirectFor({
      status: "authenticated",
      pathname: "/",
      publicShare: true,
      messagesGate: false,
      staff: true,
    }),
    null,
  );
});

test("a limited supplier viewer is sent to the supplier pricelist from staff pages and from /login", () => {
  assert.equal(
    authRedirectFor({
      status: "authenticated",
      pathname: "/login",
      publicShare: false,
      messagesGate: false,
      staff: false,
      limited: true,
    }),
    "/prices?tab=suppliers",
  );
  assert.equal(
    authRedirectFor({
      status: "authenticated",
      pathname: "/statistics",
      publicShare: false,
      messagesGate: false,
      staff: false,
      limited: true,
    }),
    "/prices?tab=suppliers",
  );
  assert.equal(
    authRedirectFor({
      status: "authenticated",
      pathname: "/prices",
      publicShare: true,
      messagesGate: false,
      staff: false,
      limited: true,
    }),
    null,
  );
});

test("agents who open /login go to the catalog, and guests on staff pages go to /login", () => {
  assert.equal(
    authRedirectFor({
      status: "authenticated",
      pathname: "/login",
      publicShare: false,
      messagesGate: false,
      staff: false,
    }),
    AGENTS_CATALOG_PATH,
  );
  assert.equal(
    authRedirectFor({
      status: "unauthenticated",
      pathname: "/statistics",
      publicShare: false,
      messagesGate: false,
      staff: false,
    }),
    "/login",
  );
  assert.equal(
    authRedirectFor({
      status: "unauthenticated",
      pathname: "/login",
      publicShare: false,
      messagesGate: false,
      staff: false,
    }),
    null,
  );
});
