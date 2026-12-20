import { NextRequest, NextResponse } from "next/server";
import { loadDiveAvailability, validDiveRange } from "@/lib/deepsiam/calendarDives";
import { dateInTimeZone, JERUSALEM_TZ } from "@/lib/scubacloud/parseSummary";

export const dynamic = "force-dynamic";
export const revalidate = 0;
export const maxDuration = 60;

/** Public read-only dive availability for /deepsiam/calendar. */
export async function GET(req: NextRequest) {
  const from = req.nextUrl.searchParams.get("from") ?? "";
  const to = req.nextUrl.searchParams.get("to") ?? "";
  const today = dateInTimeZone(new Date(), JERUSALEM_TZ);
  if (!validDiveRange(from < today ? today : from, to, today)) {
    return NextResponse.json({ ok: false }, { status: 400 });
  }
  const data = await loadDiveAvailability(from, to);
  return NextResponse.json(
    { ok: true, today: data.today, days: data.days, synced: data.synced },
    { headers: { "Cache-Control": "public, s-maxage=600, stale-while-revalidate=300" } },
  );
}
