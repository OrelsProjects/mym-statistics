import { NextRequest, NextResponse } from "next/server";
import { Session } from "next-auth";
import loggerServer from "@/loggerServer";
import {
  requireUser,
  type AuthorizedUser,
  type RequireUserDeps,
} from "@/app/api/_utils/requireUser";
import { parseBearerToken } from "@/app/api/_utils/cognitoAccessToken";
import { parseIngestBody } from "./parseIngest";
import {
  IngestError,
  ingestStatisticsEvents,
  type IngestStore,
} from "./ingestEvents";
import { createPrismaIngestStore } from "./prismaStore";
import { resolveUserIdFromIngestToken } from "./ingestToken";

const NO_STORE = { "Cache-Control": "no-store, max-age=0" };

export type IngestRouteDeps = {
  requireUser?: (deps?: RequireUserDeps) => Promise<AuthorizedUser>;
  resolveIngestUserId?: (token: string) => Promise<string | null>;
  store?: IngestStore;
};

function sessionForUserId(userId: string): Session {
  return {
    expires: new Date(Date.now() + 60 * 60 * 1000).toISOString(),
    user: { userId },
  } as Session;
}

/**
 * Cookie / Cognito auth first (`requireUser`). If that fails, accept
 * `Authorization: Bearer <ingest-token>` hashed in `statistics_ingest_tokens`.
 */
export async function authenticateStatisticsIngest(
  req: NextRequest,
  deps: IngestRouteDeps = {},
): Promise<AuthorizedUser> {
  const authenticate = deps.requireUser ?? requireUser;
  const auth = await authenticate();
  if (auth.ok) return auth;

  const token = parseBearerToken(
    req.headers.get("authorization") ?? req.headers.get("Authorization"),
  );
  if (!token) return auth;

  try {
    const resolve = deps.resolveIngestUserId ?? resolveUserIdFromIngestToken;
    const userId = await resolve(token);
    if (!userId) return auth;
    return { ok: true, session: sessionForUserId(userId), userId };
  } catch {
    return auth;
  }
}

/**
 * Write completed calls and sent messages into the statistics tables.
 * Auth is a NextAuth cookie, a Cognito Bearer token, or a per-user ingest token.
 */
export async function handleStatisticsIngest(
  req: NextRequest,
  deps: IngestRouteDeps = {},
): Promise<NextResponse> {
  const auth = await authenticateStatisticsIngest(req, deps);
  if (!auth.ok) return auth.response;

  let body: unknown;
  try {
    body = await req.json();
  } catch {
    return NextResponse.json(
      { error: "Invalid JSON" },
      { status: 400, headers: NO_STORE },
    );
  }

  const parsed = parseIngestBody(body);
  if (!parsed.ok) {
    return NextResponse.json(
      { error: parsed.error },
      { status: 400, headers: NO_STORE },
    );
  }

  try {
    const store = deps.store ?? createPrismaIngestStore();
    const result = await ingestStatisticsEvents(store, auth.userId, parsed.value);
    const inserted = result.calls.inserted + result.messagesSent.inserted;
    return NextResponse.json(result, {
      status: inserted > 0 ? 201 : 200,
      headers: NO_STORE,
    });
  } catch (error) {
    if (error instanceof IngestError) {
      return NextResponse.json(
        { error: error.message },
        { status: error.status, headers: NO_STORE },
      );
    }
    loggerServer.error("Error in POST /api/statistics/ingest", auth.userId, {
      data: { error },
    });
    return NextResponse.json(
      { error: "Internal Server Error" },
      { status: 500, headers: NO_STORE },
    );
  }
}
