import assert from "node:assert/strict";
import test from "node:test";
import {
  CognitoAccessTokenError,
  assertCognitoAccessClaims,
  expectedCognitoIssuer,
  parseBearerToken,
  setCognitoAccessVerifierForTests,
  verifyCognitoAccessToken,
} from "./cognitoAccessToken";
import { DEFAULT_COGNITO_APP_CLIENT_ID, getCognitoConfig } from "./cognitoConfig";

test("parseBearerToken accepts a Bearer token and rejects anything else", () => {
  assert.equal(parseBearerToken("Bearer abc.def.ghi"), "abc.def.ghi");
  assert.equal(parseBearerToken("bearer abc.def.ghi"), "abc.def.ghi");
  assert.equal(parseBearerToken("  Bearer abc.def.ghi  "), "abc.def.ghi");
  assert.equal(parseBearerToken("Bearer tok extra"), null);
  assert.equal(parseBearerToken("Bearer"), null);
  assert.equal(parseBearerToken("abc.def.ghi"), null);
  assert.equal(parseBearerToken("Basic abc"), null);
  assert.equal(parseBearerToken(""), null);
  assert.equal(parseBearerToken(null), null);
  assert.equal(parseBearerToken(undefined), null);
});

test("assertCognitoAccessClaims requires token_use=access, matching client_id, and a sub", () => {
  const clientId = DEFAULT_COGNITO_APP_CLIENT_ID;
  const issuer = expectedCognitoIssuer();

  assertCognitoAccessClaims(
    { sub: "user-1", token_use: "access", client_id: clientId, iss: issuer },
    clientId,
    issuer,
  );

  assert.throws(
    () =>
      assertCognitoAccessClaims(
        { sub: "user-1", token_use: "id", client_id: clientId },
        clientId,
      ),
    CognitoAccessTokenError,
  );
  assert.throws(
    () =>
      assertCognitoAccessClaims(
        { sub: "user-1", token_use: "access", client_id: "other-client" },
        clientId,
      ),
    CognitoAccessTokenError,
  );
  assert.throws(
    () =>
      assertCognitoAccessClaims(
        { token_use: "access", client_id: clientId },
        clientId,
      ),
    CognitoAccessTokenError,
  );
  assert.throws(
    () =>
      assertCognitoAccessClaims(
        { sub: "user-1", token_use: "access", client_id: clientId, iss: "https://evil.example" },
        clientId,
        issuer,
      ),
    CognitoAccessTokenError,
  );
});

test("getCognitoConfig falls back to the app pool identifiers", () => {
  const config = getCognitoConfig();
  assert.equal(config.region, "us-east-1");
  assert.equal(config.userPoolId.startsWith("us-east-1_"), true);
  assert.equal(config.userPoolId.length, 19);
  assert.equal(config.clientId.length, 26);
  assert.equal(
    expectedCognitoIssuer(config),
    `https://cognito-idp.us-east-1.amazonaws.com/${config.userPoolId}`,
  );
});

test("verifyCognitoAccessToken returns the sub from a valid access token", async () => {
  setCognitoAccessVerifierForTests({
    verify: async () => ({
      sub: "11111111-2222-3333-4444-555555555555",
      token_use: "access",
      client_id: DEFAULT_COGNITO_APP_CLIENT_ID,
      iss: expectedCognitoIssuer(),
    }),
  });
  try {
    const result = await verifyCognitoAccessToken("fake-token");
    assert.equal(result.sub, "11111111-2222-3333-4444-555555555555");
  } finally {
    setCognitoAccessVerifierForTests(null);
  }
});

test("verifyCognitoAccessToken rejects an id token even if the verifier returns it", async () => {
  setCognitoAccessVerifierForTests({
    verify: async () => ({
      sub: "11111111-2222-3333-4444-555555555555",
      token_use: "id",
      client_id: DEFAULT_COGNITO_APP_CLIENT_ID,
      iss: expectedCognitoIssuer(),
    }),
  });
  try {
    await assert.rejects(
      () => verifyCognitoAccessToken("fake-token"),
      CognitoAccessTokenError,
    );
  } finally {
    setCognitoAccessVerifierForTests(null);
  }
});

test("verifyCognitoAccessToken rejects a token with the wrong client_id", async () => {
  setCognitoAccessVerifierForTests({
    verify: async () => ({
      sub: "11111111-2222-3333-4444-555555555555",
      token_use: "access",
      client_id: "wrong-client",
      iss: expectedCognitoIssuer(),
    }),
  });
  try {
    await assert.rejects(
      () => verifyCognitoAccessToken("fake-token"),
      CognitoAccessTokenError,
    );
  } finally {
    setCognitoAccessVerifierForTests(null);
  }
});

test("verifyCognitoAccessToken wraps verifier failures", async () => {
  setCognitoAccessVerifierForTests({
    verify: async () => {
      throw new Error("jwks failed");
    },
  });
  try {
    await assert.rejects(
      () => verifyCognitoAccessToken("fake-token"),
      (error: unknown) =>
        error instanceof CognitoAccessTokenError &&
        error.message === "invalid_access_token",
    );
  } finally {
    setCognitoAccessVerifierForTests(null);
  }
});
