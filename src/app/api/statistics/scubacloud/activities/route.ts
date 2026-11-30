import { NextResponse } from "next/server";
import { requireUser } from "@/app/api/_utils/requireUser";
import loggerServer from "@/loggerServer";
import { isCmsLoginConfigured } from "@/lib/scubacloud/cmsClient";
import { fetchTodayCapacityActivities } from "@/lib/scubacloud/capacityActivities";
import { type TodayActivitiesResponse } from "@/lib/scubacloud/deskActivities";
import { dateInTimeZone, JERUSALEM_TZ } from "@/lib/scubacloud/parseSummary";

export const dynamic = "force-dynamic";
export const revalidate = 0;

const NO_STORE = {
  "Cache-Control": "no-store, no-cache, must-revalidate, max-age=0",
  Pragma: "no-cache",
};

function json(body: TodayActivitiesResponse, status = 200) {
  return NextResponse.json(body, { status, headers: NO_STORE });
}

export async function GET() {
  const auth = await requireUser();
  if (!auth.ok) {
    return auth.response;
  }

  const fetchedAt = new Date().toISOString();
  const date = dateInTimeZone(new Date(), JERUSALEM_TZ);

  if (!isCmsLoginConfigured()) {
    return json({ configured: false, data: null, fetchedAt, date });
  }

  try {
    const data = await fetchTodayCapacityActivities();
    return json({ configured: true, data, fetchedAt });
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
