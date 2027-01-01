import { NextRequest, NextResponse } from "next/server";
import prisma from "../_db/db";
import Logger from "../../../loggerServer";
import { requireStaff } from "../_utils/requireStaff";
import { isValidDateString, parseCalendarEventInput } from "@/lib/utils/calendarEvent";

export const dynamic = "force-dynamic";

export async function GET(req: NextRequest) {
  const auth = await requireStaff();
  if (!auth.ok) return auth.response;
  try {
    const from = req.nextUrl.searchParams.get("from");
    const to = req.nextUrl.searchParams.get("to");
    if (!isValidDateString(from) || !isValidDateString(to)) {
      return NextResponse.json({ error: "Invalid range" }, { status: 400 });
    }
    const events = await prisma.calendarEvent.findMany({
      where: { userId: auth.userId, date: { gte: from, lte: to } },
      orderBy: [{ date: "asc" }, { startTime: "asc" }, { createdAt: "asc" }],
    });
    return NextResponse.json({ events }, { status: 200, headers: { "Cache-Control": "no-store" } });
  } catch (error: any) {
    Logger.error("Error listing calendar events", auth.userId, { error });
    return NextResponse.json({ error: "Server error" }, { status: 500 });
  }
}

export async function POST(req: NextRequest) {
  const auth = await requireStaff();
  if (!auth.ok) return auth.response;
  try {
    const parsed = parseCalendarEventInput(await req.json().catch(() => null));
    if (!parsed.ok) return NextResponse.json({ error: parsed.error }, { status: 400 });
    const event = await prisma.calendarEvent.create({
      data: { ...parsed.value, userId: auth.userId },
    });
    return NextResponse.json({ event }, { status: 200 });
  } catch (error: any) {
    Logger.error("Error creating calendar event", auth.userId, { error });
    return NextResponse.json({ error: "Server error" }, { status: 500 });
  }
}
