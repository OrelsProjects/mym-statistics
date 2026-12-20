import { NextRequest, NextResponse } from "next/server";
import { calendarClock, visibleDiveDays } from "@/app/(content)/deepsiam/calendar/calendarVisibility";
import { loadDiveAvailability, validDiveRange } from "@/lib/deepsiam/calendarDives";
import { dateInTimeZone, JERUSALEM_TZ } from "@/lib/scubacloud/parseSummary";

export const dynamic = "force-dynamic";
export const revalidate = 0;
export const maxDuration = 120;

/** Public read-only dive availability for /deepsiam/calendar. */
export async function GET(req: NextRequest) {
  const from = req.nextUrl.searchParams.get("from") ?? "";
  const to = req.nextUrl.searchParams.get("to") ?? "";
  const today = dateInTimeZone(new Date(), JERUSALEM_TZ);
  if (!validDiveRange(from < today ? today : from, to, today)) {
    return NextResponse.json({ ok: false }, { status: 400 });
  }
  const now = new Date();
  const data = await loadDiveAvailability(from, to, now);
  return NextResponse.json(
    { ok: true, today: data.today, days: visibleDiveDays(data.days, calendarClock(now)), synced: data.synced },
    { headers: { "Cache-Control": "public, s-maxage=600, stale-while-revalidate=300" } },
  );
}
