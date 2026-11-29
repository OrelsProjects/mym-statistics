import { CognitoJwtVerifier } from "aws-jwt-verify";
import { getCognitoConfig } from "./cognitoConfig";

export type VerifiedAccessToken = {
  sub: string;
};

export type AccessTokenPayload = {
  sub?: unknown;
  token_use?: unknown;
  client_id?: unknown;
  iss?: unknown;
};

export class CognitoAccessTokenError extends Error {
  constructor(message: string) {
    super(message);
    this.name = "CognitoAccessTokenError";
  }
}

/**
 * Accepts only `Authorization: Bearer <token>`. Returns null otherwise.
 */
export function parseBearerToken(authorization: string | null | undefined): string | null {
  if (!authorization) return null;
  const match = /^Bearer\s+(\S+)$/i.exec(authorization.trim());
  if (!match) return null;
  return match[1];
}

export function assertCognitoAccessClaims(
  payload: AccessTokenPayload,
  expectedClientId: string,
  expectedIssuer?: string,
): asserts payload is { sub: string; token_use: "access"; client_id: string } {
  if (payload.token_use !== "access") {
    throw new CognitoAccessTokenError("invalid_token_use");
  }
  if (typeof payload.client_id !== "string" || payload.client_id !== expectedClientId) {
    throw new CognitoAccessTokenError("invalid_client_id");
  }
  if (typeof payload.sub !== "string" || payload.sub.length === 0) {
    throw new CognitoAccessTokenError("invalid_sub");
  }
  if (expectedIssuer && payload.iss !== expectedIssuer) {
    throw new CognitoAccessTokenError("invalid_issuer");
  }
}

export function expectedCognitoIssuer(config = getCognitoConfig()): string {
  return `https://cognito-idp.${config.region}.amazonaws.com/${config.userPoolId}`;
}

type Verifier = {
  verify: (token: string) => Promise<AccessTokenPayload>;
};

let cachedVerifier: Verifier | null = null;

export function createCognitoAccessVerifier(
  config = getCognitoConfig(),
): Verifier {
  return CognitoJwtVerifier.create({
    userPoolId: config.userPoolId,
    tokenUse: "access",
    clientId: config.clientId,
  });
}

function getVerifier(): Verifier {
  if (!cachedVerifier) {
    cachedVerifier = createCognitoAccessVerifier();
  }
  return cachedVerifier;
}

/** Test-only hook to replace or clear the cached JWKS verifier. */
export function setCognitoAccessVerifierForTests(verifier: Verifier | null): void {
  cachedVerifier = verifier;
}

export async function verifyCognitoAccessToken(
  token: string,
  verifier: Verifier = getVerifier(),
): Promise<VerifiedAccessToken> {
  try {
    const payload = await verifier.verify(token);
    const config = getCognitoConfig();
    assertCognitoAccessClaims(payload, config.clientId, expectedCognitoIssuer(config));
    return { sub: payload.sub };
  } catch (error) {
    if (error instanceof CognitoAccessTokenError) {
      throw error;
    }
    throw new CognitoAccessTokenError("invalid_access_token");
  }
}
