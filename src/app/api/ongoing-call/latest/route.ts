import { NextResponse } from "next/server";
import Logger from "../../../../loggerServer";
import prisma from "../../_db/db";
import { requireUser } from "../../_utils/requireUser";
import {
  isOngoingCallActive,
  toPublicOngoingCall,
} from "../../_utils/ongoingCall";

export const dynamic = "force-dynamic";

const NO_STORE = { "Cache-Control": "no-store, max-age=0" };

/**
 * The user's current ongoing call, or `{ ongoingCall: null }`.
 * Polled by the website banner every couple of seconds.
 */
export async function GET(): Promise<NextResponse> {
  const auth = await requireUser();
  if (!auth.ok) return auth.response;

  try {
    const { userId } = auth;
    const ongoingCall = await prisma.ongoingCall.findFirst({
      where: { userId },
      select: { number: true, contactName: true, createdAt: true },
      orderBy: { createdAt: "desc" },
    });

    let active = false;
    if (ongoingCall) {
      // Safety net if the app never sent DELETE: a completed call for the
      // same number that started with this one means it is over.
      const completed = await prisma.phoneCall.findFirst({
        where: { userId, number: ongoingCall.number, endDate: { not: null } },
        select: { startDate: true },
        orderBy: { startDate: "desc" },
      });
      active = isOngoingCallActive(ongoingCall, completed?.startDate);
    }

    return NextResponse.json(
      {
        ongoingCall:
          active && ongoingCall ? toPublicOngoingCall(ongoingCall) : null,
      },
      { status: 200, headers: NO_STORE },
    );
  } catch (error: any) {
    Logger.error("Error getting latest ongoing call", auth.userId, { error });
    return NextResponse.json(
      { error: "Internal Server Error" },
      { status: 500, headers: NO_STORE },
    );
  }
}
