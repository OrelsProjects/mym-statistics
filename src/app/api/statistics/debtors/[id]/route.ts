import { NextResponse } from "next/server";
import { requireStaff } from "@/app/api/_utils/requireStaff";
import loggerServer from "@/loggerServer";
import { isCmsLoginConfigured } from "@/lib/scubacloud/cmsClient";
import {
  fetchDeepDesertDebtorDetails,
  isDebtorDetailsId,
} from "@/lib/scubacloud/debtors";
import type { DeepDesertDebtorDetailsResponse } from "@/lib/scubacloud/types";

export const dynamic = "force-dynamic";
export const revalidate = 0;
export const maxDuration = 60;

const NO_STORE = {
  "Cache-Control": "no-store, no-cache, must-revalidate, max-age=0",
  Pragma: "no-cache",
};

const HEBREW_ERROR = "לא ניתן לטעון את פרטי החשבונית כרגע. נסו שוב.";

function json(body: DeepDesertDebtorDetailsResponse, status = 200) {
  return NextResponse.json(body, { status, headers: NO_STORE });
}

export async function GET(
  _req: Request,
  { params }: { params: { id: string } },
) {
  const auth = await requireStaff();
  if (!auth.ok) {
    return auth.response;
  }

  const fetchedAt = new Date().toISOString();
  const id = decodeURIComponent(params.id || "").trim();
  if (!isDebtorDetailsId(id)) {
    return json({ details: null, error: HEBREW_ERROR, fetchedAt }, 400);
  }

  if (!isCmsLoginConfigured()) {
    return json({ details: null, error: HEBREW_ERROR, fetchedAt });
  }

  try {
    const details = await fetchDeepDesertDebtorDetails(id);
    if (!details) {
      return json({ details: null, error: "החשבונית לא נמצאה ברשימת החייבים.", fetchedAt }, 404);
    }
    return json({ details, fetchedAt });
  } catch (error) {
    loggerServer.error("Error in GET /api/statistics/debtors/[id]", auth.userId, {
      data: { error },
    });
    return json({ details: null, error: HEBREW_ERROR, fetchedAt });
  }
}
