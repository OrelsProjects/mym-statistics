import { NextResponse } from "next/server";
import prisma from "../../_db/db";
import { requireOwner } from "../../_utils/requireOwner";

export const dynamic = "force-dynamic";

/** Owner only: how many quote requests Itzik has not yet opened. Drives the purple nav button. */
export async function GET() {
  const auth = await requireOwner();
  if (!auth.ok) return auth.response;
  const unread = await prisma.packageQuote.count({ where: { viewedAt: null } });
  return NextResponse.json({ unread }, { headers: { "Cache-Control": "no-store" } });
}
