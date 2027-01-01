import { NextRequest, NextResponse } from "next/server";
import { requirePermission } from "@/app/api/_utils/requirePermission";
import { permissionsForEmail } from "@/lib/permissions.server";
import { ACTIVITY_KEY_TO_PERMISSION } from "@/lib/permissions";
import prisma from "@/app/api/_db/db";
import loggerServer from "@/loggerServer";
import { isCmsLoginConfigured } from "@/lib/scubacloud/cmsClient";
import { fetchCapacityActivitiesForDate } from "@/lib/scubacloud/capacityActivities";
import { type TodayActivitiesResponse } from "@/lib/scubacloud/deskActivities";
import { dateInTimeZone, JERUSALEM_TZ } from "@/lib/scubacloud/parseSummary";
import { withoutPastSlots } from "@/lib/scubacloud/upcomingSlots";

export const dynamic = "force-dynamic";
export const revalidate = 0;

const NO_STORE = {
  "Cache-Control": "no-store, no-cache, must-revalidate, max-age=0",
  Pragma: "no-cache",
};

function json(body: TodayActivitiesResponse, status = 200) {
  return NextResponse.json(body, { status, headers: NO_STORE });
}

/** Optional ?date=YYYY-MM-DD (Israel time) for another day; default is today. Read-only. */
export async function GET(req: NextRequest) {
  const auth = await requirePermission("activity");
  if (!auth.ok) {
    return auth.response;
  }

  const fetchedAt = new Date().toISOString();
  const today = dateInTimeZone(new Date(), JERUSALEM_TZ);
  const requested = req.nextUrl.searchParams.get("date") || null;
  if (requested && !/^\d{4}-\d{2}-\d{2}$/.test(requested)) {
    return NextResponse.json({ error: "Invalid date" }, { status: 400, headers: NO_STORE });
  }
  const date = requested || today;

  if (!isCmsLoginConfigured()) {
    return json({ configured: false, data: null, fetchedAt, date });
  }

  try {
    // Only slots that haven't started yet (Israel time), on every load.
    const fetched = await fetchCapacityActivitiesForDate(date);
    // Past hours are hidden only for today; other days show all of their hours.
    const data = date === today ? withoutPastSlots(fetched) : fetched;
    const appUser = await prisma.appUser.findUnique({ where: { id: auth.userId }, select: { email: true } });
    const map = await permissionsForEmail(appUser?.email || auth.session.user?.email);
    const activities = data.activities.filter(item => map[ACTIVITY_KEY_TO_PERMISSION[item.key]]);
    return json({ configured: true, data: { ...data, activities }, fetchedAt });
  } catch (error) {
    loggerServer.error("Error in GET /api/statistics/scubacloud/activities", auth.userId, {
      data: { error },
    });
    return NextResponse.json(
      { error: "Failed to load today's activity spots" },
      { status: 502, headers: NO_STORE },
    );
  }
}
