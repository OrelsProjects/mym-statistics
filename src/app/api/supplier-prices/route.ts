import { NextRequest, NextResponse } from "next/server";
import { revalidatePath } from "next/cache";
import prisma from "@/app/api/_db/db";
import { requireOwner } from "@/app/api/_utils/requireOwner";
import { isKnownSupplierLineIdAsync } from "@/lib/supplierPriceOverrides.server";
import { SUPPLIERS_LIST_ID, SUPPLIERS_SHARE_TOKEN, parseShekelPrice } from "@/lib/supplierPriceOverrides";

export const dynamic = "force-dynamic";

/** OWNER ONLY: save one suppliers-list price (whole shekels). */
export async function PUT(req: NextRequest) {
  const auth = await requireOwner();
  if (!auth.ok) return auth.response;
  const b = (await req.json().catch(() => null)) as Record<string, unknown> | null;
  const lineId = typeof b?.lineId === "string" ? b.lineId.trim() : "";
  if (!lineId || !(await isKnownSupplierLineIdAsync(lineId))) {
    return NextResponse.json({ error: "line" }, { status: 400 });
  }
  const price = parseShekelPrice(b?.price);
  if (price === undefined) return NextResponse.json({ error: "price" }, { status: 400 });
  await prisma.supplierPriceOverride.upsert({
    where: { lineId },
    create: { lineId, listId: SUPPLIERS_LIST_ID, price, updatedBy: auth.userId },
    update: { price, updatedBy: auth.userId },
  });
  revalidatePath(`/p/${SUPPLIERS_SHARE_TOKEN}`);
  revalidatePath("/prices");
  return NextResponse.json({ ok: true, lineId, price }, { headers: { "Cache-Control": "no-store" } });
}
