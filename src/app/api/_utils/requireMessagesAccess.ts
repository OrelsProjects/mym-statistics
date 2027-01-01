import { NextResponse } from "next/server";
import prisma from "@/app/api/_db/db";
import { can } from "@/lib/permissions.server";
import { requireUser, type AuthorizedUser } from "./requireUser";

/**
 * /messages and the APIs it uses: a signed-in staff user whose Google email, or app_users email,
 * is on the messages allowlist (OWNER_EMAILS always count). Granting stays owner-only.
 */
export async function requireMessagesAccess(): Promise<AuthorizedUser> {
  const auth = await requireUser();
  if (!auth.ok) return auth;
  const sessionEmail = auth.session.user?.email;
  const u = await prisma.appUser.findUnique({ where: { id: auth.userId }, select: { email: true } });
  const allowed = (await can(sessionEmail, "messages")) || (await can(u?.email, "messages"));
  if (!allowed) {
    return { ok: false, response: NextResponse.json({ error: "Forbidden" }, { status: 403 }) };
  }
  return auth;
}
