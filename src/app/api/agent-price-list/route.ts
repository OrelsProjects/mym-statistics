import { NextRequest, NextResponse } from "next/server";
import { revalidatePath } from "next/cache";
import prisma from "@/app/api/_db/db";
import { requireOwner } from "@/app/api/_utils/requireOwner";
import loggerServer from "@/loggerServer";
import { generatedPriceForLine, isKnownAgentPriceLineId } from "@/lib/agentPriceListOverrides.server";
import { AGENTS_LIST_ID, AGENTS_SHARE_TOKEN, parseListPrice } from "@/lib/agentPriceListOverrides";

export const dynamic = "force-dynamic";

/** OWNER ONLY: save one cell on the agents (סוכנים) price list. */
export async function PUT(req: NextRequest) {
  const auth = await requireOwner();
  if (!auth.ok) return auth.response;
  const b = (await req.json().catch(() => null)) as Record<string, unknown> | null;
  const lineId = typeof b?.lineId === "string" ? b.lineId.trim() : "";
  if (!lineId || !isKnownAgentPriceLineId(lineId)) {
    return NextResponse.json({ error: "line" }, { status: 400 });
  }
  const price = parseListPrice(b?.price);
  if (price === undefined) return NextResponse.json({ error: "price" }, { status: 400 });

  const existing = await prisma.agentPriceListOverride.findUnique({ where: { lineId } });
  const previous = existing?.price ?? generatedPriceForLine(lineId) ?? null;
  await prisma.agentPriceListOverride.upsert({
    where: { lineId },
    create: { lineId, listId: AGENTS_LIST_ID, price, previous, updatedBy: auth.userId },
    update: { price, previous, updatedBy: auth.userId },
  });
  loggerServer.info("agent price list override", auth.userId, { data: { lineId, previous, price } });
  revalidatePath(`/p/${AGENTS_SHARE_TOKEN}`);
  revalidatePath("/prices");
  return NextResponse.json({ ok: true, lineId, price, previous }, { headers: { "Cache-Control": "no-store" } });
}
