import { NextRequest, NextResponse } from "next/server";
import prisma from "@/app/api/_db/db";
import { requireOwner } from "../_utils/requireOwner";
import {
  invalidateMessagesAllowlistCache,
  isProtectedEmail,
  isValidEmail,
  normalizeEmail,
  ownerEmails,
} from "@/lib/messagesAllowlist.server";

export async function GET() {
  const auth = await requireOwner();
  if (!auth.ok) return auth.response;
  const rows = await prisma.messagesAllowlist.findMany({ orderBy: { email: "asc" } });
  const locked = new Set(ownerEmails());
  const users = await prisma.appUser.findMany({
    select: { email: true, firstName: true, lastName: true, displayName: true, isActive: true },
  });
  const byEmail = new Map<string, { name: string; isActive: boolean }>();
  for (const u of users) {
    const e = normalizeEmail(u.email);
    if (!e) continue;
    const name = (u.displayName || `${u.firstName || ""} ${u.lastName || ""}`.trim() || e).trim();
    byEmail.set(e, { name, isActive: u.isActive });
  }
  const emails = rows.map(r => {
    const email = normalizeEmail(r.email);
    return {
      email,
      note: r.note,
      source: r.source,
      createdAt: r.createdAt,
      locked: locked.has(email),
      user: byEmail.get(email) ?? null,
    };
  });
  emails.sort((a, b) => Number(b.locked) - Number(a.locked) || a.email.localeCompare(b.email));
  return NextResponse.json({ emails, ownerEmails: ownerEmails() });
}

export async function POST(req: NextRequest) {
  const auth = await requireOwner();
  if (!auth.ok) return auth.response;
  const body = await req.json().catch(() => null);
  const email = normalizeEmail(body?.email);
  const note = typeof body?.note === "string" ? body.note.trim().slice(0, 120) || null : null;
  if (!isValidEmail(email)) return NextResponse.json({ error: "email" }, { status: 400 });
  try {
    const row = await prisma.messagesAllowlist.create({ data: { email, note, source: "owner" } });
    invalidateMessagesAllowlistCache();
    return NextResponse.json({ ok: true, email: row.email });
  } catch (e: any) {
    if (e?.code === "P2002") return NextResponse.json({ error: "already" }, { status: 409 });
    return NextResponse.json({ error: "save" }, { status: 500 });
  }
}

export async function DELETE(req: NextRequest) {
  const auth = await requireOwner();
  if (!auth.ok) return auth.response;
  const body = await req.json().catch(() => null);
  const email = normalizeEmail(body?.email);
  if (!email) return NextResponse.json({ error: "email" }, { status: 400 });
  if (isProtectedEmail(email)) return NextResponse.json({ error: "owner" }, { status: 400 });
  await prisma.messagesAllowlist.deleteMany({ where: { email } });
  invalidateMessagesAllowlistCache();
  return NextResponse.json({ ok: true });
}
