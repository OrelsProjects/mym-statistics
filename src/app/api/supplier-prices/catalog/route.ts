import { NextRequest, NextResponse } from "next/server";
import { requireOwner } from "@/app/api/_utils/requireOwner";
import { writeSupplierCatalog, readSupplierCatalog } from "@/lib/supplierCatalog.server";
import type { SimplePriceList } from "@/app/(content)/prices/priceLists";

export const dynamic = "force-dynamic";

/** Owner only: replace the supplier pricelist stored in Postgres. */
export async function GET() {
  const auth = await requireOwner();
  if (!auth.ok) return auth.response;
  const list = await readSupplierCatalog();
  return NextResponse.json({ ok: true, groups: list?.groups?.length ?? 0 }, { headers: { "Cache-Control": "no-store" } });
}

export async function PUT(req: NextRequest) {
  const auth = await requireOwner();
  if (!auth.ok) return auth.response;
  const body = (await req.json().catch(() => null)) as SimplePriceList | null;
  if (!body || !Array.isArray(body.groups) || body.groups.length === 0) {
    return NextResponse.json({ error: "payload" }, { status: 400 });
  }
  await writeSupplierCatalog(body, auth.userId);
  return NextResponse.json({ ok: true, groups: body.groups.length }, { headers: { "Cache-Control": "no-store" } });
}
