import { NextRequest, NextResponse } from "next/server";
import loggerServer from "@/loggerServer";
import {
  requireUser,
  type AuthorizedUser,
  type RequireUserDeps,
} from "@/app/api/_utils/requireUser";
import { parseIngestBody } from "./parseIngest";
import {
  IngestError,
  ingestStatisticsEvents,
  type IngestStore,
} from "./ingestEvents";
import { createPrismaIngestStore } from "./prismaStore";

const NO_STORE = { "Cache-Control": "no-store, max-age=0" };

export type IngestRouteDeps = {
  requireUser?: (deps?: RequireUserDeps) => Promise<AuthorizedUser>;
  store?: IngestStore;
};

/**
 * Write completed calls and sent messages into the statistics tables.
 * Auth is the same as /api/ongoing-call: NextAuth cookie or Cognito Bearer token.
 */
export async function handleStatisticsIngest(
  req: NextRequest,
  deps: IngestRouteDeps = {},
): Promise<NextResponse> {
  const authenticate = deps.requireUser ?? requireUser;
  const auth = await authenticate();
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
