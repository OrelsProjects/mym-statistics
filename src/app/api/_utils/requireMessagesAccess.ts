import { NextResponse } from "next/server";
import prisma from "@/app/api/_db/db";
import { isMessagesEmail } from "@/lib/messagesAllowlist.server";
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
  const allowed =
    (await isMessagesEmail(sessionEmail, { fresh: true })) ||
    (await isMessagesEmail(u?.email, { fresh: true }));
  if (!allowed) {
    return { ok: false, response: NextResponse.json({ error: "Forbidden" }, { status: 403 }) };
  }
  return auth;
}
