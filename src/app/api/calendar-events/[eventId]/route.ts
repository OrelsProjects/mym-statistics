import { NextRequest, NextResponse } from "next/server";
import prisma from "../../_db/db";
import Logger from "../../../../loggerServer";
import { requireStaff } from "../../_utils/requireStaff";
import { parseCalendarEventInput } from "@/lib/utils/calendarEvent";

export const dynamic = "force-dynamic";

type Params = { params: { eventId: string } };

export async function PATCH(req: NextRequest, { params }: Params) {
  const auth = await requireStaff();
  if (!auth.ok) return auth.response;
  try {
    const existing = await prisma.calendarEvent.findFirst({
      where: { id: params.eventId, userId: auth.userId },
    });
    if (!existing) return NextResponse.json({ error: "Not found" }, { status: 404 });
    const parsed = parseCalendarEventInput(await req.json().catch(() => null));
    if (!parsed.ok) return NextResponse.json({ error: parsed.error }, { status: 400 });
    const event = await prisma.calendarEvent.update({
      where: { id: existing.id },
      data: parsed.value,
    });
    return NextResponse.json({ event }, { status: 200 });
  } catch (error: any) {
    Logger.error("Error updating calendar event", auth.userId, { error });
    return NextResponse.json({ error: "Server error" }, { status: 500 });
  }
}

export async function DELETE(_req: NextRequest, { params }: Params) {
  const auth = await requireStaff();
  if (!auth.ok) return auth.response;
  try {
    const result = await prisma.calendarEvent.deleteMany({
      where: { id: params.eventId, userId: auth.userId },
    });
    if (result.count === 0) return NextResponse.json({ error: "Not found" }, { status: 404 });
    return NextResponse.json({}, { status: 200 });
  } catch (error: any) {
    Logger.error("Error deleting calendar event", auth.userId, { error });
    return NextResponse.json({ error: "Server error" }, { status: 500 });
  }
}
