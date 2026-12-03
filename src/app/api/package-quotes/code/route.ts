import { NextRequest, NextResponse } from "next/server";
import prisma from "../../_db/db";
import { normCode } from "@/lib/catalogPrices/server";

export const dynamic = "force-dynamic";

/**
 * PUBLIC: confirm an agent code and return only that agent's own contact, so the quote form can prefill.
 * An unknown code returns 400 with no personal data. The price list is never returned.
 */
export async function POST(req: NextRequest) {
  const b = (await req.json().catch(() => null)) as Record<string, unknown> | null;
  const typed = typeof b?.code === "string" ? b.code.trim().slice(0, 40) : "";
  if (typed.length < 4) return NextResponse.json({ error: "code" }, { status: 400 });
  const c = await prisma.agentCode.findUnique({
    where: { code: normCode(typed) },
    select: { agentName: true, agentPhone: true, agentEmail: true },
  });
  if (!c || !c.agentName || !c.agentPhone || !c.agentEmail) return NextResponse.json({ error: "code" }, { status: 400 });
  return NextResponse.json(
    { agentName: c.agentName, agentPhone: c.agentPhone, agentEmail: c.agentEmail },
    { headers: { "Cache-Control": "no-store" } },
  );
}
