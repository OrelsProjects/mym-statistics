import { NextResponse } from "next/server";
import { requireStaff } from "@/app/api/_utils/requireStaff";
import loggerServer from "@/loggerServer";
import {
  CMS_DEEP_DESERT_RECEIVABLES_JAR,
  fetchCmsDocument,
  isCmsLoginConfigured,
} from "@/lib/scubacloud/cmsClient";
import {
  fetchDeepDesertDebtorDetails,
  getCachedDebtorDocumentHref,
  isDebtorDetailsId,
} from "@/lib/scubacloud/debtors";

export const dynamic = "force-dynamic";
export const revalidate = 0;
export const maxDuration = 60;

const NO_STORE = {
  "Cache-Control": "no-store, no-cache, must-revalidate, max-age=0",
  Pragma: "no-cache",
};

export async function GET(
  _req: Request,
  { params }: { params: { id: string } },
) {
  const auth = await requireStaff();
  if (!auth.ok) {
    return auth.response;
  }

  const id = decodeURIComponent(params.id || "").trim();
  if (!isDebtorDetailsId(id) || !isCmsLoginConfigured()) {
    return NextResponse.json({ error: "לא ניתן לטעון את מסמך החשבונית." }, { status: 404, headers: NO_STORE });
  }

  try {
    await fetchDeepDesertDebtorDetails(id);
    const href = getCachedDebtorDocumentHref(id);
    if (!href) {
      return NextResponse.json({ error: "לא נמצא מסמך לחשבונית זו." }, { status: 404, headers: NO_STORE });
    }
    const document = await fetchCmsDocument(href, CMS_DEEP_DESERT_RECEIVABLES_JAR, 15_000);
    const fileName = document.fileName || `invoice-${id}`;
    return new NextResponse(document.body, {
      status: 200,
      headers: {
        ...NO_STORE,
        "Content-Type": document.contentType,
        "Content-Disposition": `inline; filename="${fileName.replace(/"/g, "")}"`,
      },
    });
  } catch (error) {
    loggerServer.error("Error in GET /api/statistics/debtors/[id]/document", auth.userId, {
      data: { error },
    });
    return NextResponse.json(
      { error: "לא ניתן לטעון את מסמך החשבונית כרגע." },
      { status: 502, headers: NO_STORE },
    );
  }
}
