import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { ADMIN_HOME_PATH, AGENTS_CATALOG_PATH, rootPathForSession } from "./rootDestination";

describe("rootPathForSession", () => {
  it("sends staff and the owner (session with userId) to the admin home", () => {
    assert.equal(rootPathForSession({ user: { userId: "112032106198036093254" } }), ADMIN_HOME_PATH);
    assert.equal(ADMIN_HOME_PATH, "/messages");
  });

  it("sends anonymous visitors to the agents catalog", () => {
    assert.equal(rootPathForSession(null), AGENTS_CATALOG_PATH);
    assert.equal(rootPathForSession(undefined), AGENTS_CATALOG_PATH);
    assert.equal(rootPathForSession({ user: {} }), AGENTS_CATALOG_PATH);
    assert.equal(AGENTS_CATALOG_PATH, "/c/uiMqxpklD6CyuyT6Hw6FAi_4");
  });

  it("sends agent-code or Google-agent sessions without userId to the catalog", () => {
    assert.equal(rootPathForSession({ user: { userId: null } }), AGENTS_CATALOG_PATH);
    assert.equal(rootPathForSession({ user: { userId: "" } }), AGENTS_CATALOG_PATH);
  });
});
