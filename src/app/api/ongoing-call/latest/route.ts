import { NextResponse } from "next/server";
import Logger from "../../../../loggerServer";
import prisma from "../../_db/db";
import { requireStaff } from "../../_utils/requireStaff";
import { LOG_PREFIX } from "../../_utils/appLog";
import {
  isOngoingCallActive,
  parseStoredNumber,
  toPublicLastCall,
  toPublicOngoingCall,
} from "../../_utils/ongoingCall";

export const dynamic = "force-dynamic";

const NO_STORE = { "Cache-Control": "no-store, max-age=0" };

/**
 * The user's current ongoing call (or null) and, when the app reported
 * the call ended in the last 30 minutes, `lastCall`. A call with no end
 * report stops being active after ONGOING_CALL_NO_END_TIMEOUT_MS.
 * Polled by the website banner every couple of seconds.
 */
export async function GET(): Promise<NextResponse> {
  const auth = await requireStaff();
  if (!auth.ok) return auth.response;

  try {
    const { userId } = auth;
    const ongoingCall = await prisma.ongoingCall.findFirst({
      where: { userId, NOT: { number: { startsWith: LOG_PREFIX } } },
      select: { number: true, contactName: true, createdAt: true },
      orderBy: { createdAt: "desc" },
    });

    let active = false;
    if (ongoingCall && !parseStoredNumber(ongoingCall.number).endedAt) {
      // Safety net if the app never sent DELETE: a completed call for the
      // same number that started with this one means it is over.
      const completed = await prisma.phoneCall.findFirst({
        where: {
          userId,
          number: parseStoredNumber(ongoingCall.number).number,
          endDate: { not: null },
        },
        select: { startDate: true },
        orderBy: { startDate: "desc" },
      });
      active = isOngoingCallActive(ongoingCall, completed?.startDate);
    }

    return NextResponse.json(
      {
        ongoingCall:
          active && ongoingCall ? toPublicOngoingCall(ongoingCall) : null,
        lastCall: active
          ? null
          : toPublicLastCall(ongoingCall, new Date(), true),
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
