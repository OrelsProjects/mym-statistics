import { NextResponse } from "next/server";
import { requireStaff } from "@/app/api/_utils/requireStaff";
import loggerServer from "@/loggerServer";
import { isCmsLoginConfigured } from "@/lib/scubacloud/cmsClient";
import {
  fetchSundayCourseOrders,
  type SundayCourseOrdersResponse,
} from "@/lib/scubacloud/courseOrders";

export const dynamic = "force-dynamic";
export const revalidate = 0;
export const maxDuration = 60;

const NO_STORE = {
  "Cache-Control": "no-store, no-cache, must-revalidate, max-age=0",
  Pragma: "no-cache",
};

export async function GET() {
  const auth = await requireStaff();
  if (!auth.ok) {
    return auth.response;
  }
  const fetchedAt = new Date().toISOString();
  if (!isCmsLoginConfigured()) {
    const body: SundayCourseOrdersResponse = { configured: false, data: null, fetchedAt };
    return NextResponse.json(body, { headers: NO_STORE });
  }
  try {
    const data = await fetchSundayCourseOrders();
    const body: SundayCourseOrdersResponse = { configured: true, data, fetchedAt };
    return NextResponse.json(body, { headers: NO_STORE });
  } catch (error) {
    loggerServer.error("Error in GET /api/statistics/scubacloud/course-orders", auth.userId, {
      data: { error },
    });
    return NextResponse.json(
      { error: "Failed to load course orders" },
      { status: 502, headers: NO_STORE },
    );
  }
}
