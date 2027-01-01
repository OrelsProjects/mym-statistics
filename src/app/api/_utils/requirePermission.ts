import { NextResponse } from "next/server";
import prisma from "@/app/api/_db/db";
import { requireUser, type AuthorizedUser } from "./requireUser";
import { can } from "@/lib/permissions.server";
import type { Permission } from "@/lib/permissions";

export async function requirePermission(permission: Permission): Promise<AuthorizedUser> {
  const auth = await requireUser();
  if (!auth.ok) return auth;
  const u = await prisma.appUser.findUnique({ where: { id: auth.userId }, select: { email: true } });
  const allowed =
    (await can(u?.email, permission)) ||
    (await can(auth.session.user?.email, permission));
  if (!allowed) {
    return { ok: false, response: NextResponse.json({ error: "Forbidden" }, { status: 403 }) };
  }
  return auth;
}
