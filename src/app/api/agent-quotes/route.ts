import { NextRequest, NextResponse } from "next/server";
import prisma from "../_db/db";
import { matchesQuery, sanitizeDraft, searchBlob } from "@/lib/savedQuotes";
import { learnItemNotes } from "./itemNoteStore";
import { actorOr401, NO_STORE, rowData, statusOf, toClient } from "./store";

export const dynamic = "force-dynamic";

/** The signed-in agent's own quotes. Nothing here is sent to Itzik. */
export async function GET(req: NextRequest) {
  const actor = await actorOr401();
  if (!actor) return NextResponse.json({ error: "login" }, { status: 401, headers: NO_STORE });
  const q = (req.nextUrl.searchParams.get("q") || "").slice(0, 80);
  const rows = await prisma.agentSavedQuote.findMany({
    where: { agentCode: actor.key },
    orderBy: { updatedAt: "desc" },
    take: 200,
  });
  const quotes = rows.map(toClient).filter(row => row.draft && matchesQuery(searchBlob(row.draft, row.updatedAt), q));
  return NextResponse.json({ quotes }, { headers: NO_STORE });
}

export async function POST(req: NextRequest) {
  const actor = await actorOr401();
  if (!actor) return NextResponse.json({ error: "login" }, { status: 401, headers: NO_STORE });
  const b = (await req.json().catch(() => null)) as { draft?: unknown; status?: unknown } | null;
  const draft = sanitizeDraft(b?.draft);
  if (!draft) return NextResponse.json({ error: "bad" }, { status: 400, headers: NO_STORE });
  const status = statusOf(b?.status);
  const row = await prisma.agentSavedQuote.create({
    data: { agentCode: actor.key, ...rowData(draft, status) },
  });
  await learnItemNotes(draft.lines, row.id);
  return NextResponse.json({ quote: toClient(row) }, { headers: NO_STORE });
}
