import { NextRequest, NextResponse } from "next/server";
import Logger from "../../../loggerServer";
import prisma from "../_db/db";
import { requireUser } from "../_utils/requireUser";
import {
  LOG_PREFIX,
  MAX_LOG_ROWS_PER_USER,
  sanitizeAppLog,
  serializeAppLog,
} from "../_utils/appLog";

export const dynamic = "force-dynamic";
const NO_STORE = { "Cache-Control": "no-store, max-age=0" };

/** The app reports listener state / errors here (Cognito bearer or cookie). */
export async function POST(req: NextRequest): Promise<NextResponse> {
  const auth = await requireUser();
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
  const entries = (Array.isArray(body) ? body : [body])
    .slice(0, 20)
    .map(sanitizeAppLog)
    .filter((e): e is NonNullable<typeof e> => !!e);
  if (!entries.length) {
    return NextResponse.json(
      { error: "event is required" },
      { status: 400, headers: NO_STORE },
    );
  }
  try {
    const now = Date.now();
    await prisma.ongoingCall.createMany({
      data: entries.map((entry, i) => ({
        userId: auth.userId,
        number: LOG_PREFIX,
        contactName: serializeAppLog(entry),
        createdAt: new Date(now + i),
      })),
    });
    const old = await prisma.ongoingCall.findMany({
      where: { userId: auth.userId, number: LOG_PREFIX },
      orderBy: { createdAt: "desc" },
      skip: MAX_LOG_ROWS_PER_USER,
      select: { id: true },
    });
    if (old.length) {
      await prisma.ongoingCall.deleteMany({
        where: { id: { in: old.map(o => o.id) } },
      });
    }
    return NextResponse.json(
      { saved: entries.length },
      { status: 201, headers: NO_STORE },
    );
  } catch (error: any) {
    Logger.error("Error saving app log", auth.userId, { error });
    return NextResponse.json(
      { error: "Internal Server Error" },
      { status: 500, headers: NO_STORE },
    );
  }
}

/** Last app log entries for the signed-in user (newest first). */
export async function GET(): Promise<NextResponse> {
  const auth = await requireUser();
  if (!auth.ok) return auth.response;
  const rows = await prisma.ongoingCall.findMany({
    where: { userId: auth.userId, number: LOG_PREFIX },
    orderBy: { createdAt: "desc" },
    take: MAX_LOG_ROWS_PER_USER,
    select: { contactName: true, createdAt: true },
  });
  return NextResponse.json(
    {
      entries: rows.map(row => {
        let data: unknown = row.contactName;
        try {
          data = JSON.parse(row.contactName);
        } catch {}
        return { at: row.createdAt.toISOString(), ...(data as object) };
      }),
    },
    { headers: NO_STORE },
  );
}
