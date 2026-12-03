import { authOptions } from "@/auth/authOptions";
import prisma from "@/app/api/_db/db";
import { getServerSession, Session } from "next-auth";
import { headers } from "next/headers";
import { NextResponse } from "next/server";
import {
  CognitoAccessTokenError,
  parseBearerToken,
  verifyCognitoAccessToken,
} from "./cognitoAccessToken";
import { isStaffEmail } from "@/lib/staffAllowlist.server";

export type AuthorizedUser =
  | { ok: true; session: Session; userId: string }
  | { ok: false; response: NextResponse };

const unauthorized = () =>
  NextResponse.json({ error: "Unauthorized" }, { status: 401 });

export type RequireUserDeps = {
  getSession?: () => Promise<Session | null>;
  getAuthorizationHeader?: () => string | null;
  verifyAccessToken?: (token: string) => Promise<{ sub: string }>;
  findUserById?: (id: string) => Promise<{ id: string } | null>;
};

function unauthorizedResult(): AuthorizedUser {
  return { ok: false, response: unauthorized() };
}

async function defaultFindUserById(id: string): Promise<{ id: string } | null> {
  const appUser = await prisma.appUser.findUnique({
    where: { id },
    select: { id: true, email: true },
  });
  if (!appUser) return null;
  if (!(await isStaffEmail(appUser.email))) return null;
  return { id: appUser.id };
}

function sessionForUserId(userId: string): Session {
  return {
    expires: new Date(Date.now() + 60 * 60 * 1000).toISOString(),
    user: { userId },
  } as Session;
}

/**
 * Authorize the current request with the existing NextAuth cookie session,
 * or with a Cognito access token in `Authorization: Bearer <token>`.
 * Cookie auth is unchanged and takes precedence.
 * A valid access token is mapped to app_users.id via the token `sub`.
 */
export async function requireUser(
  deps: RequireUserDeps = {},
): Promise<AuthorizedUser> {
  const getSession =
    deps.getSession ?? (() => getServerSession(authOptions));
  const session = await getSession();
  const userId = session?.user?.userId;
  if (session && userId) {
    return { ok: true, session, userId };
  }

  const getAuthorizationHeader =
    deps.getAuthorizationHeader ??
    (() => headers().get("authorization") ?? headers().get("Authorization"));
  const token = parseBearerToken(getAuthorizationHeader());
  if (!token) {
    return unauthorizedResult();
  }

  try {
    const verify = deps.verifyAccessToken ?? verifyCognitoAccessToken;
    const { sub } = await verify(token);
    const findUser = deps.findUserById ?? defaultFindUserById;
    const appUser = await findUser(sub);
    if (!appUser) {
      return unauthorizedResult();
    }
    return {
      ok: true,
      session: sessionForUserId(appUser.id),
      userId: appUser.id,
    };
  } catch (error) {
    if (!(error instanceof CognitoAccessTokenError)) {
      // Keep the response as 401 so a bad token cannot probe server errors.
    }
    return unauthorizedResult();
  }
}
