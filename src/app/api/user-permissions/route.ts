import { NextRequest, NextResponse } from "next/server";
import prisma from "@/app/api/_db/db";
import { requireOwner, isOwnerEmail } from "@/app/api/_utils/requireOwner";
import { isPermission, normalizePermissionEmail, PERMISSIONS } from "@/lib/permissions";
import { ensureUserPermissionsSchema, permissionsForEmail, setPermission } from "@/lib/permissions.server";
import { isValidEmail, normalizeEmail, ownerEmails } from "@/lib/messagesAllowlist.server";

export const dynamic = "force-dynamic";

async function knownEmails(): Promise<string[]> {
  await ensureUserPermissionsSchema();
  const emails = new Set<string>(ownerEmails());
  const [users, allow, agents, grants] = await Promise.all([
    prisma.appUser.findMany({ select: { email: true } }),
    prisma.messagesAllowlist.findMany({ select: { email: true } }),
    prisma.agentCode.findMany({ select: { googleEmail: true, agentEmail: true } }),
    prisma.$queryRaw<{ email: string }[]>`SELECT DISTINCT email FROM user_permissions`,
  ]);
  for (const u of users) {
    const e = normalizeEmail(u.email);
    if (e) emails.add(e);
  }
  for (const r of allow) {
    const e = normalizeEmail(r.email);
    if (e) emails.add(e);
  }
  for (const a of agents) {
    const g = normalizeEmail(a.googleEmail);
    const m = normalizeEmail(a.agentEmail);
    if (g) emails.add(g);
    if (m) emails.add(m);
  }
  for (const r of grants) {
    const e = normalizePermissionEmail(r.email);
    if (e) emails.add(e);
  }
  return Array.from(emails).sort();
}

export async function GET(req: NextRequest) {
  const auth = await requireOwner();
  if (!auth.ok) return auth.response;
  const email = normalizePermissionEmail(req.nextUrl.searchParams.get("email"));
  if (email) {
    if (!isValidEmail(email)) return NextResponse.json({ error: "email" }, { status: 400 });
    const permissions = await permissionsForEmail(email);
    return NextResponse.json({
      email,
      locked: isOwnerEmail(email),
      permissions,
      keys: PERMISSIONS,
    });
  }
  const emails = await knownEmails();
  return NextResponse.json({ emails });
}

export async function PUT(req: NextRequest) {
  const auth = await requireOwner();
  if (!auth.ok) return auth.response;
  const body = await req.json().catch(() => null);
  const email = normalizePermissionEmail(body?.email);
  const permission = body?.permission;
  const enabled = body?.enabled;
  if (!isValidEmail(email)) return NextResponse.json({ error: "email" }, { status: 400 });
  if (!isPermission(permission)) return NextResponse.json({ error: "permission" }, { status: 400 });
  if (typeof enabled !== "boolean") return NextResponse.json({ error: "enabled" }, { status: 400 });
  if (isOwnerEmail(email)) return NextResponse.json({ error: "owner" }, { status: 400 });

  const owner = await prisma.appUser.findUnique({ where: { id: auth.userId }, select: { email: true } });
  try {
    await setPermission({
      email,
      permission,
      enabled,
      grantedBy: normalizeEmail(owner?.email) || "owner",
    });
    const permissions = await permissionsForEmail(email);
    return NextResponse.json({ ok: true, email, permissions });
  } catch {
    return NextResponse.json({ error: "save" }, { status: 500 });
  }
}
