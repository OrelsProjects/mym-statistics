import { NextRequest, NextResponse } from "next/server";
import prisma from "@/app/api/_db/db";
import { requireOwner } from "../_utils/requireOwner";
import {
  envStaffEmails,
  invalidateStaffAllowlistCache,
  isProtectedEmail,
  isValidEmail,
  normalizeEmail,
  ownerEmails,
} from "@/lib/staffAllowlist.server";

async function userInfo(emails: string[]) {
  if (emails.length === 0) return new Map<string, { name: string; isActive: boolean; hasGoogle: boolean }>();
  const rows = await prisma.appUser.findMany({
    select: { email: true, firstName: true, lastName: true, displayName: true, isActive: true, webUserId: true },
  });
  const map = new Map<string, { name: string; isActive: boolean; hasGoogle: boolean }>();
  for (const u of rows) {
    const e = normalizeEmail(u.email);
    if (!e) continue;
    const name = (u.displayName || `${u.firstName || ""} ${u.lastName || ""}`.trim() || e).trim();
    map.set(e, { name, isActive: u.isActive, hasGoogle: !!(u.webUserId && u.webUserId.trim()) });
  }
  return map;
}

export async function GET() {
  const auth = await requireOwner();
  if (!auth.ok) return auth.response;
  const rows = await prisma.staffAllowlist.findMany({ orderBy: { email: "asc" } });
  const users = await userInfo(rows.map(r => r.email));
  const locked = new Set(ownerEmails());
  const fromEnv = new Set(envStaffEmails());
  const mapped = rows.map(r => {
      const email = normalizeEmail(r.email);
      return {
        email,
        note: r.note,
        source: r.source,
        createdAt: r.createdAt,
        locked: locked.has(email),
        fromEnv: fromEnv.has(email),
        user: users.get(email) ?? null,
      };
    });
  mapped.sort((a, b) => Number(b.locked) - Number(a.locked) || a.email.localeCompare(b.email));
  return NextResponse.json({
    emails: mapped,
    ownerEmails: ownerEmails(),
  });
}

export async function POST(req: NextRequest) {
  const auth = await requireOwner();
  if (!auth.ok) return auth.response;
  const body = await req.json().catch(() => null);
  const email = normalizeEmail(body?.email);
  const note = typeof body?.note === "string" ? body.note.trim().slice(0, 120) || null : null;
  if (!isValidEmail(email)) return NextResponse.json({ error: "email" }, { status: 400 });
  try {
    const row = await prisma.staffAllowlist.create({
      data: { email, note, source: "owner" },
    });
    invalidateStaffAllowlistCache();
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
  await prisma.staffAllowlist.deleteMany({ where: { email } });
  invalidateStaffAllowlistCache();
  return NextResponse.json({ ok: true });
}
