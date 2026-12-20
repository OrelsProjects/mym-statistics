import { NextResponse } from "next/server";
import { requireUser } from "@/app/api/_utils/requireUser";
import loggerServer from "@/loggerServer";
import { isCmsLoginConfigured } from "@/lib/scubacloud/cmsClient";
import { fetchDeepDesertRecentInvoices } from "@/lib/scubacloud/deepDesertInvoices";
import type { DeepDesertInvoicesResponse } from "@/lib/scubacloud/types";

export const dynamic = "force-dynamic";
export const revalidate = 0;
export const maxDuration = 60;

const NO_STORE = {
  "Cache-Control": "no-store, no-cache, must-revalidate, max-age=0",
  Pragma: "no-cache",
};

const HEBREW_ERROR = "לא ניתן לטעון את חשבוניות דיפ דזרט כרגע. נסו לרענן את העמוד.";

function json(body: DeepDesertInvoicesResponse, status = 200) {
  return NextResponse.json(body, { status, headers: NO_STORE });
}

export async function GET() {
  const auth = await requireUser();
  if (!auth.ok) {
    return auth.response;
  }

  const fetchedAt = new Date().toISOString();
  if (!isCmsLoginConfigured()) {
    return json({ invoices: [], error: HEBREW_ERROR, fetchedAt });
  }

  try {
    const invoices = await fetchDeepDesertRecentInvoices();
    return json({ invoices, fetchedAt });
  } catch (error) {
    loggerServer.error("Error in GET /api/statistics/deep-desert-invoices", auth.userId, {
      data: { error },
    });
    return json({ invoices: [], error: HEBREW_ERROR, fetchedAt });
  }
}
