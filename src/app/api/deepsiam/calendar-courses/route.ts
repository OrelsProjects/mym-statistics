import { NextRequest, NextResponse } from "next/server";
import { calendarClock } from "@/app/(content)/deepsiam/calendar/calendarVisibility";
import { loadCourseAvailability } from "@/lib/deepsiam/calendarCourses";
import { validDiveRange } from "@/lib/deepsiam/calendarDives";
import { dateInTimeZone, JERUSALEM_TZ } from "@/lib/scubacloud/parseSummary";
import { slotStillUpcoming } from "@/app/(content)/deepsiam/calendar/calendarVisibility";

export const dynamic = "force-dynamic";
export const revalidate = 0;
export const maxDuration = 120;

/** Public read-only course start times for /deepsiam/calendar. */
export async function GET(req: NextRequest) {
  const from = req.nextUrl.searchParams.get("from") ?? "";
  const to = req.nextUrl.searchParams.get("to") ?? "";
  const today = dateInTimeZone(new Date(), JERUSALEM_TZ);
  if (!validDiveRange(from < today ? today : from, to, today)) {
    return NextResponse.json({ ok: false }, { status: 400 });
  }
  const now = new Date();
  const clock = calendarClock(now);
  const data = await loadCourseAvailability(from, to, now);
  const days = data.days.flatMap(day => {
    if (day.date < clock.date) return [];
    const slots = day.date === clock.date ? day.slots.filter(slot => slotStillUpcoming(day.date, slot.time, clock)) : day.slots;
    return slots.length ? [{ ...day, times: slots.map(slot => slot.time), slots }] : [];
  });
  return NextResponse.json(
    { ok: true, today: data.today, days, synced: data.synced },
    { headers: { "Cache-Control": "public, s-maxage=600, stale-while-revalidate=300" } },
  );
}
