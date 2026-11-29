/**
 * Cognito user-pool identifiers used to verify access tokens from the
 * CommunicAid Android app. These are public client identifiers (they
 * already ship in the app), not secrets. Env vars override the defaults.
 */
export const DEFAULT_COGNITO_REGION = "us-east-1";
export const DEFAULT_COGNITO_USER_POOL_ID = "us-east-1_tvavzzEVh";
export const DEFAULT_COGNITO_APP_CLIENT_ID = "24e3r44qqpgkgvmen5elfu12ts";

export function getCognitoConfig(): {
  region: string;
  userPoolId: string;
  clientId: string;
} {
  return {
    region: process.env.COGNITO_REGION || DEFAULT_COGNITO_REGION,
    userPoolId: process.env.COGNITO_USER_POOL_ID || DEFAULT_COGNITO_USER_POOL_ID,
    clientId: process.env.COGNITO_APP_CLIENT_ID || DEFAULT_COGNITO_APP_CLIENT_ID,
  };
}
