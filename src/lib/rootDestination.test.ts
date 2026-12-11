import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { ADMIN_HOME_PATH, AGENT_ENTRY_PATH, AGENTS_CATALOG_PATH, OWNER_LOGIN_PATH, rootPathForSession } from "./rootDestination";

describe("rootPathForSession", () => {
  it("keeps every visitor on the public landing page", () => {
    assert.equal(rootPathForSession(null), "/");
    assert.equal(rootPathForSession(undefined), "/");
    assert.equal(rootPathForSession({ user: {} }), "/");
    assert.equal(rootPathForSession({ user: { userId: "112032106198036093254" } }), "/");
    assert.equal(rootPathForSession({ user: { userId: null } }), "/");
    assert.equal(rootPathForSession({ user: { userId: "" } }), "/");
  });

  it("still points the entry banners at the catalog, the agent area, login and messages", () => {
    assert.equal(AGENTS_CATALOG_PATH, "/c/uiMqxpklD6CyuyT6Hw6FAi_4");
    assert.equal(AGENT_ENTRY_PATH, "/agent");
    assert.equal(OWNER_LOGIN_PATH, "/login");
    assert.equal(ADMIN_HOME_PATH, "/messages");
  });
});
