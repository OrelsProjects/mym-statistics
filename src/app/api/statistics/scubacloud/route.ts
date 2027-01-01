import { NextRequest, NextResponse } from "next/server";
import { requireStaff } from "@/app/api/_utils/requireStaff";
import loggerServer from "@/loggerServer";
import {
  fetchScubacloudDashboard,
  isScubacloudConfigured,
} from "@/lib/scubacloud/client";
import type { ScubacloudStatisticsResponse } from "@/lib/scubacloud/types";

export const dynamic = "force-dynamic";
export const revalidate = 0;
export const maxDuration = 60;

const NO_STORE = {
  "Cache-Control": "no-store, no-cache, must-revalidate, max-age=0",
  Pragma: "no-cache",
};

function json(body: ScubacloudStatisticsResponse, status = 200) {
  return NextResponse.json(body, { status, headers: NO_STORE });
}

export async function GET(req: NextRequest) {
  const auth = await requireStaff();
  if (!auth.ok) {
    return auth.response;
  }

  const from = req.nextUrl.searchParams.get("from");
  const to = req.nextUrl.searchParams.get("to");
  if (!from || !to) {
    return NextResponse.json(
      { error: "Missing 'from' or 'to' query parameters" },
      { status: 400, headers: NO_STORE },
    );
  }

  const fetchedAt = new Date().toISOString();

  if (!isScubacloudConfigured()) {
    return json({ configured: false, data: null, fetchedAt });
  }

  try {
    const data = await fetchScubacloudDashboard({ from, to });
    return json({ configured: true, data, fetchedAt });
  } catch (error) {
    loggerServer.error("Error in GET /api/statistics/scubacloud", auth.userId, {
      data: { error },
    });
    return NextResponse.json(
      { error: "Failed to load SCUBACLOUD statistics" },
      { status: 502, headers: NO_STORE },
    );
  }
}
