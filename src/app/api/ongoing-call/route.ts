import { NextRequest, NextResponse } from "next/server";
import Logger from "../../../loggerServer";
import prisma from "../_db/db";
import { requireUser } from "../_utils/requireUser";
import {
  parseOngoingCallBody,
  toPublicOngoingCall,
} from "../_utils/ongoingCall";

export const dynamic = "force-dynamic";

const NO_STORE = { "Cache-Control": "no-store, max-age=0" };

/**
 * Set the user's current ongoing call (called by the Android app on
 * RINGING / OFFHOOK). Replaces any previous ongoing call for the user.
 * Body: { number, contact_name?, start_date? (epoch ms) }.
 */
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
  const parsed = parseOngoingCallBody(body);
  if (!parsed.ok) {
    return NextResponse.json(
      { error: parsed.error },
      { status: 400, headers: NO_STORE },
    );
  }

  try {
    const { number, contactName, startedAt } = parsed.value;
    const [, created] = await prisma.$transaction([
      prisma.ongoingCall.deleteMany({ where: { userId: auth.userId } }),
      prisma.ongoingCall.create({
        data: { userId: auth.userId, number, contactName, createdAt: startedAt },
        select: { number: true, contactName: true, createdAt: true },
      }),
    ]);
    return NextResponse.json(
      { ongoingCall: toPublicOngoingCall(created) },
      { status: 201, headers: NO_STORE },
    );
  } catch (error: any) {
    Logger.error("Error creating ongoing call", auth.userId, { error });
    return NextResponse.json(
      { error: "Internal Server Error" },
      { status: 500, headers: NO_STORE },
    );
  }
}

/**
 * Clear the user's ongoing call (called by the app when the phone is IDLE,
 * and by the website trash button).
 */
export async function DELETE(): Promise<NextResponse> {
  const auth = await requireUser();
  if (!auth.ok) return auth.response;

  try {
    const { count } = await prisma.ongoingCall.deleteMany({
      where: { userId: auth.userId },
    });
    return NextResponse.json(
      { cleared: count },
      { status: 200, headers: NO_STORE },
    );
  } catch (error: any) {
    Logger.error("Error clearing ongoing call", auth.userId, { error });
    return NextResponse.json(
      { error: "Internal Server Error" },
      { status: 500, headers: NO_STORE },
    );
  }
}
