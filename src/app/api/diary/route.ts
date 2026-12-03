import { NextRequest, NextResponse } from "next/server";
import prisma from "../_db/db";
import { requireDiaryAccess } from "@/lib/diary/auth";
import { parseInput, toDto } from "@/lib/diary/server";
import { isDateStr } from "@/lib/diary/tz";

export const dynamic = "force-dynamic";
const NO_STORE = { "Cache-Control": "no-store" };

/** OWNER ONLY: diary items for a day range (?from=YYYY-MM-DD&to=YYYY-MM-DD, inclusive, max ~100 days). */
export async function GET(req: NextRequest) {
  const auth = await requireDiaryAccess();
  if (!auth.ok) return auth.response;
  const from = req.nextUrl.searchParams.get("from");
  const to = req.nextUrl.searchParams.get("to") ?? from;
  if (!isDateStr(from) || !isDateStr(to) || to < from) return NextResponse.json({ error: "range" }, { status: 400, headers: NO_STORE });
  if ((Date.parse(to) - Date.parse(from)) / 86400000 > 100) return NextResponse.json({ error: "range" }, { status: 400, headers: NO_STORE });
  const rows = await prisma.diaryItem.findMany({
    where: { date: { gte: from, lte: to } },
    orderBy: [{ date: "asc" }, { time: { sort: "asc", nulls: "first" } }, { createdAt: "asc" }],
  });
  return NextResponse.json({ items: rows.map(toDto) }, { headers: NO_STORE });
}

/** OWNER ONLY: create an item. */
export async function POST(req: NextRequest) {
  const auth = await requireDiaryAccess();
  if (!auth.ok) return auth.response;
  const b = (await req.json().catch(() => null)) as Record<string, unknown> | null;
  const p = parseInput(b);
  if (!p.ok) return NextResponse.json({ error: p.error }, { status: 400 });
  const v = p.value;
  const row = await prisma.diaryItem.create({
    data: { title: v.title, date: v.date, time: v.time, type: v.type, notes: v.notes, remindAt: v.remindAt, done: v.done ?? false, source: v.source ?? "form", createdBy: auth.userId },
  });
  return NextResponse.json({ item: toDto(row) });
}

/** OWNER ONLY: edit an item. Body = the full item plus id; or {id, done} to just toggle it. */
export async function PATCH(req: NextRequest) {
  const auth = await requireDiaryAccess();
  if (!auth.ok) return auth.response;
  const b = (await req.json().catch(() => null)) as Record<string, unknown> | null;
  const id = typeof b?.id === "string" ? b.id : null;
  if (!id || !b) return NextResponse.json({ error: "bad request" }, { status: 400 });
  const keys = Object.keys(b).filter(k => k !== "id");
  if (keys.length === 1 && keys[0] === "done" && typeof b.done === "boolean") {
    const row = await prisma.diaryItem.update({ where: { id }, data: { done: b.done } }).catch(() => null);
    if (!row) return NextResponse.json({ error: "not found" }, { status: 404 });
    return NextResponse.json({ item: toDto(row) });
  }
  const p = parseInput(b);
  if (!p.ok) return NextResponse.json({ error: p.error }, { status: 400 });
  const v = p.value;
  const row = await prisma.diaryItem
    .update({ where: { id }, data: { title: v.title, date: v.date, time: v.time, type: v.type, notes: v.notes, remindAt: v.remindAt, ...(v.done === undefined ? {} : { done: v.done }) } })
    .catch(() => null);
  if (!row) return NextResponse.json({ error: "not found" }, { status: 404 });
  return NextResponse.json({ item: toDto(row) });
}

/** OWNER ONLY: delete an item (?id=...). */
export async function DELETE(req: NextRequest) {
  const auth = await requireDiaryAccess();
  if (!auth.ok) return auth.response;
  const id = req.nextUrl.searchParams.get("id");
  if (!id) return NextResponse.json({ error: "bad request" }, { status: 400 });
  await prisma.diaryItem.deleteMany({ where: { id } });
  return NextResponse.json({ ok: true });
}
