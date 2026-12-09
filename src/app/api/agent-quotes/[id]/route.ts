import { NextRequest, NextResponse } from "next/server";
import prisma from "../../_db/db";
import { sanitizeDraft } from "@/lib/savedQuotes";
import { fillItemNotes, learnItemNotes } from "../itemNoteStore";
import { actorOr401, NO_STORE, rowData, statusOf, toClient } from "../store";

export const dynamic = "force-dynamic";

async function own(id: string, code: string) {
  const row = await prisma.agentSavedQuote.findUnique({ where: { id } });
  if (!row || row.agentCode !== code) return null;
  return row;
}

export async function GET(_req: NextRequest, { params }: { params: { id: string } }) {
  const actor = await actorOr401();
  if (!actor) return NextResponse.json({ error: "login" }, { status: 401, headers: NO_STORE });
  const row = await own(params.id, actor.key);
  if (!row) return NextResponse.json({ error: "missing" }, { status: 404, headers: NO_STORE });
  const draft = sanitizeDraft({ lines: row.lines });
  if (draft) await fillItemNotes(draft.lines, row.id);
  return NextResponse.json({ quote: toClient(row) }, { headers: NO_STORE });
}

export async function PUT(req: NextRequest, { params }: { params: { id: string } }) {
  const actor = await actorOr401();
  if (!actor) return NextResponse.json({ error: "login" }, { status: 401, headers: NO_STORE });
  const existing = await own(params.id, actor.key);
  if (!existing) return NextResponse.json({ error: "missing" }, { status: 404, headers: NO_STORE });
  const b = (await req.json().catch(() => null)) as { draft?: unknown; status?: unknown } | null;
  const draft = sanitizeDraft(b?.draft);
  if (!draft) return NextResponse.json({ error: "bad" }, { status: 400, headers: NO_STORE });
  const status = statusOf(b?.status, existing.status === "saved" ? "saved" : "draft");
  const row = await prisma.agentSavedQuote.update({
    where: { id: existing.id },
    data: rowData(draft, status),
  });
  await learnItemNotes(draft.lines, row.id);
  return NextResponse.json({ quote: toClient(row) }, { headers: NO_STORE });
}

export async function DELETE(_req: NextRequest, { params }: { params: { id: string } }) {
  const actor = await actorOr401();
  if (!actor) return NextResponse.json({ error: "login" }, { status: 401, headers: NO_STORE });
  const existing = await own(params.id, actor.key);
  if (!existing) return NextResponse.json({ error: "missing" }, { status: 404, headers: NO_STORE });
  await prisma.agentSavedQuote.delete({ where: { id: existing.id } });
  return NextResponse.json({ ok: true }, { headers: NO_STORE });
}
