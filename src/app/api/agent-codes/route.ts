import { randomBytes } from "crypto";
import { NextRequest, NextResponse } from "next/server";
import prisma from "../_db/db";
import { requireOwner } from "../_utils/requireOwner";
import { normCode } from "@/lib/catalogPrices/server";
import { parseRequiredContact } from "@/lib/agentContact";

export const dynamic = "force-dynamic";

const CODE = /^[a-z0-9א-ת_-]{4,40}$/;
const ALPHABET = "abcdefghjkmnpqrstuvwxyz23456789"; // no 0/o/1/l/i
const newCode = () => Array.from(randomBytes(10), b => ALPHABET[b % ALPHABET.length]).join("");
const str = (v: unknown, max: number) => (typeof v === "string" && v.trim() ? v.trim().slice(0, max) : null);
const listOf = (v: unknown) => (v === 1 || v === 2 || v === 3 ? v : Number(v) === 1 || Number(v) === 2 || Number(v) === 3 ? Number(v) : null);

/** OWNER ONLY: all agent codes. */
export async function GET() {
  const auth = await requireOwner();
  if (!auth.ok) return auth.response;
  const codes = await prisma.agentCode.findMany({ orderBy: { createdAt: "desc" } });
  return NextResponse.json({ codes }, { headers: { "Cache-Control": "no-store" } });
}

/** OWNER ONLY: create a code (typed, or a random unguessable one when empty). Name, Israeli mobile and email are required. */
export async function POST(req: NextRequest) {
  const auth = await requireOwner();
  if (!auth.ok) return auth.response;
  const b = (await req.json().catch(() => null)) as Record<string, unknown> | null;
  if (!b) return NextResponse.json({ error: "bad request" }, { status: 400 });
  const list = listOf(b.list);
  if (!list) return NextResponse.json({ error: "list" }, { status: 400 });
  const contact = parseRequiredContact(b);
  if (!contact.ok) return NextResponse.json({ error: contact.error }, { status: 400 });
  const typed = str(b.code, 40);
  const code = typed ? normCode(typed) : newCode();
  if (!CODE.test(code)) return NextResponse.json({ error: "code" }, { status: 400 });
  if (await prisma.agentCode.findUnique({ where: { code } })) return NextResponse.json({ error: "taken" }, { status: 409 });
  const row = await prisma.agentCode.create({
    data: { code, list, agentName: contact.agentName, agentPhone: contact.agentPhone, agentEmail: contact.agentEmail, notes: str(b.notes, 500) },
  });
  return NextResponse.json({ code: row });
}

/** OWNER ONLY: edit a code. Name, Israeli mobile and email are required (also for older rows that were missing them). */
export async function PATCH(req: NextRequest) {
  const auth = await requireOwner();
  if (!auth.ok) return auth.response;
  const b = (await req.json().catch(() => null)) as Record<string, unknown> | null;
  const id = str(b?.id, 60);
  const list = listOf(b?.list);
  const typed = str(b?.code, 40);
  if (!id || !list || !typed) return NextResponse.json({ error: "bad request" }, { status: 400 });
  const contact = parseRequiredContact(b ?? {});
  if (!contact.ok) return NextResponse.json({ error: contact.error }, { status: 400 });
  const code = normCode(typed);
  if (!CODE.test(code)) return NextResponse.json({ error: "code" }, { status: 400 });
  const clash = await prisma.agentCode.findUnique({ where: { code } });
  if (clash && clash.id !== id) return NextResponse.json({ error: "taken" }, { status: 409 });
  const row = await prisma.agentCode.update({
    where: { id },
    data: { code, list, agentName: contact.agentName, agentPhone: contact.agentPhone, agentEmail: contact.agentEmail, notes: str(b?.notes, 500) },
  }).catch(() => null);
  if (!row) return NextResponse.json({ error: "not found" }, { status: 404 });
  return NextResponse.json({ code: row });
}

/** OWNER ONLY: delete a code (?id=...). */
export async function DELETE(req: NextRequest) {
  const auth = await requireOwner();
  if (!auth.ok) return auth.response;
  const id = req.nextUrl.searchParams.get("id");
  if (!id) return NextResponse.json({ error: "bad request" }, { status: 400 });
  await prisma.agentCode.deleteMany({ where: { id } });
  return NextResponse.json({ ok: true });
}
