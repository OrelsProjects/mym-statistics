import { NextResponse } from "next/server";
import loggerServer from "@/loggerServer";
import {
  requireUser,
  type AuthorizedUser,
  type RequireUserDeps,
} from "@/app/api/_utils/requireUser";
import {
  createPrismaIngestTokenStore,
  issueIngestToken,
  type IngestTokenStore,
} from "../ingest/ingestToken";

const NO_STORE = { "Cache-Control": "no-store, max-age=0" };

export type IngestTokenRouteDeps = {
  requireUser?: (deps?: RequireUserDeps) => Promise<AuthorizedUser>;
  store?: IngestTokenStore;
};

/**
 * Mint a statistics ingest bearer token for the logged-in user.
 * The plaintext token is returned once; only its SHA-256 hash is stored.
 */
export async function handleStatisticsIngestToken(
  deps: IngestTokenRouteDeps = {},
): Promise<NextResponse> {
  const authenticate = deps.requireUser ?? requireUser;
  const auth = await authenticate();
  if (!auth.ok) {
    const unauthorized = auth.response;
    unauthorized.headers.set("Cache-Control", "no-store, max-age=0");
    return unauthorized;
  }

  try {
    const store = deps.store ?? createPrismaIngestTokenStore();
    const token = await issueIngestToken(auth.userId, store);
    return NextResponse.json(
      { ok: true, token },
      { status: 200, headers: NO_STORE },
    );
  } catch (error) {
    loggerServer.error(
      "Error in POST /api/statistics/ingest-token",
      auth.userId,
      { data: { error } },
    );
    return NextResponse.json(
      { error: "Internal Server Error" },
      { status: 500, headers: NO_STORE },
    );
  }
}
