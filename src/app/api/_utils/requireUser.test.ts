import assert from "node:assert/strict";
import test from "node:test";
import { Session } from "next-auth";
import { CognitoAccessTokenError } from "./cognitoAccessToken";
import { requireUser } from "./requireUser";

function cookieSession(userId: string): Session {
  return {
    expires: new Date(Date.now() + 60_000).toISOString(),
    user: { userId, name: "Cookie User" },
  } as Session;
}

test("requireUser keeps cookie session auth unchanged", async () => {
  const result = await requireUser({
    getSession: async () => cookieSession("cookie-user-id"),
    getAuthorizationHeader: () => null,
  });
  assert.equal(result.ok, true);
  if (result.ok) {
    assert.equal(result.userId, "cookie-user-id");
    assert.equal(result.session.user?.userId, "cookie-user-id");
  }
});

test("requireUser prefers the cookie session over a bearer token", async () => {
  let verified = false;
  const result = await requireUser({
    getSession: async () => cookieSession("cookie-user-id"),
    getAuthorizationHeader: () => "Bearer ignored",
    verifyAccessToken: async () => {
      verified = true;
      return { sub: "bearer-sub" };
    },
  });
  assert.equal(result.ok, true);
  if (result.ok) {
    assert.equal(result.userId, "cookie-user-id");
  }
  assert.equal(verified, false);
});

test("requireUser returns 401 when there is no session and no bearer token", async () => {
  const result = await requireUser({
    getSession: async () => null,
    getAuthorizationHeader: () => null,
  });
  assert.equal(result.ok, false);
  if (!result.ok) {
    assert.equal(result.response.status, 401);
    assert.deepEqual(await result.response.json(), { error: "Unauthorized" });
  }
});

test("requireUser returns 401 for a non-Bearer authorization header", async () => {
  const result = await requireUser({
    getSession: async () => null,
    getAuthorizationHeader: () => "Basic abc",
  });
  assert.equal(result.ok, false);
  if (!result.ok) {
    assert.equal(result.response.status, 401);
  }
});

test("requireUser maps a verified access token sub to app_users.id", async () => {
  const result = await requireUser({
    getSession: async () => null,
    getAuthorizationHeader: () => "Bearer good-token",
    verifyAccessToken: async token => {
      assert.equal(token, "good-token");
      return { sub: "cognito-sub-1" };
    },
    findUserById: async id => {
      assert.equal(id, "cognito-sub-1");
      return { id };
    },
  });
  assert.equal(result.ok, true);
  if (result.ok) {
    assert.equal(result.userId, "cognito-sub-1");
    assert.equal(result.session.user?.userId, "cognito-sub-1");
  }
});

test("requireUser returns 401 when the sub is not an app user", async () => {
  const result = await requireUser({
    getSession: async () => null,
    getAuthorizationHeader: () => "Bearer good-token",
    verifyAccessToken: async () => ({ sub: "missing-sub" }),
    findUserById: async () => null,
  });
  assert.equal(result.ok, false);
  if (!result.ok) {
    assert.equal(result.response.status, 401);
  }
});

test("requireUser returns 401 when token verification fails", async () => {
  const result = await requireUser({
    getSession: async () => null,
    getAuthorizationHeader: () => "Bearer bad-token",
    verifyAccessToken: async () => {
      throw new CognitoAccessTokenError("invalid_access_token");
    },
  });
  assert.equal(result.ok, false);
  if (!result.ok) {
    assert.equal(result.response.status, 401);
  }
});

test("requireUser returns 401 when a cookie session has no userId and the bearer is missing", async () => {
  const result = await requireUser({
    getSession: async () =>
      ({ expires: new Date().toISOString(), user: { name: "No Id" } }) as Session,
    getAuthorizationHeader: () => null,
  });
  assert.equal(result.ok, false);
  if (!result.ok) {
    assert.equal(result.response.status, 401);
  }
});
