import { NextRequest, NextResponse } from "next/server";
import { requireStaff } from "@/app/api/_utils/requireStaff";
import loggerServer from "@/loggerServer";
import { isCmsLoginConfigured } from "@/lib/scubacloud/cmsClient";
import {
  fetchScubaCalendar,
  type ScubaCalendarResponse,
} from "@/lib/scubacloud/calendarActivities";
import { isValidDateString } from "@/lib/utils/calendarEvent";

export const dynamic = "force-dynamic";
export const revalidate = 0;
export const maxDuration = 60;

const NO_STORE = {
  "Cache-Control": "no-store, no-cache, must-revalidate, max-age=0",
  Pragma: "no-cache",
};

/** Read-only SCUBACLOUD courses / intro / refresher / guided dives for the calendar (max 14 days per call). */
export async function GET(req: NextRequest) {
  const auth = await requireStaff();
  if (!auth.ok) return auth.response;
  const from = req.nextUrl.searchParams.get("from");
  const to = req.nextUrl.searchParams.get("to");
  if (!isValidDateString(from) || !isValidDateString(to) || to < from) {
    return NextResponse.json({ error: "Invalid range" }, { status: 400, headers: NO_STORE });
  }
  const fetchedAt = new Date().toISOString();
  if (!isCmsLoginConfigured()) {
    const body: ScubaCalendarResponse = { configured: false, events: [], from, to, fetchedAt };
    return NextResponse.json(body, { headers: NO_STORE });
  }
  try {
    const events = await fetchScubaCalendar(from, to);
    const body: ScubaCalendarResponse = { configured: true, events, from, to, fetchedAt };
    return NextResponse.json(body, { headers: NO_STORE });
  } catch (error) {
    loggerServer.error("Error in GET /api/calendar-events/scubacloud", auth.userId, { data: { error } });
    return NextResponse.json({ error: "Failed to load SCUBACLOUD activities" }, { status: 502, headers: NO_STORE });
  }
}
