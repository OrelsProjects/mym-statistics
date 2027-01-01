import { NextResponse } from "next/server";
import { requireStaff } from "@/app/api/_utils/requireStaff";
import loggerServer from "@/loggerServer";
import { isCmsLoginConfigured } from "@/lib/scubacloud/cmsClient";
import { fetchDeepDesertDebtors } from "@/lib/scubacloud/debtors";
import type { DeepDesertDebtorsResponse } from "@/lib/scubacloud/types";

export const dynamic = "force-dynamic";
export const revalidate = 0;
export const maxDuration = 60;

const NO_STORE = {
  "Cache-Control": "no-store, no-cache, must-revalidate, max-age=0",
  Pragma: "no-cache",
};

const HEBREW_ERROR = "לא ניתן לטעון את רשימת החייבים של דיפ דזרט כרגע. נסו לרענן את העמוד.";

function json(body: DeepDesertDebtorsResponse, status = 200) {
  return NextResponse.json(body, { status, headers: NO_STORE });
}

export async function GET() {
  const auth = await requireStaff();
  if (!auth.ok) {
    return auth.response;
  }

  const fetchedAt = new Date().toISOString();
  if (!isCmsLoginConfigured()) {
    return json({
      debtors: [],
      totalCount: 0,
      totalOpenBalance: 0,
      error: HEBREW_ERROR,
      fetchedAt,
    });
  }

  try {
    const data = await fetchDeepDesertDebtors();
    return json({ ...data, fetchedAt });
  } catch (error) {
    loggerServer.error("Error in GET /api/statistics/debtors", auth.userId, {
      data: { error },
    });
    return json({
      debtors: [],
      totalCount: 0,
      totalOpenBalance: 0,
      error: HEBREW_ERROR,
      fetchedAt,
    });
  }
}
