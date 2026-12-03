import { NextResponse } from "next/server";
import prisma from "@/app/api/_db/db";
import { isMessagesEmail } from "@/lib/messagesAllowlist.server";
import { requireUser, type AuthorizedUser } from "./requireUser";

/**
 * /messages and the APIs it uses: a signed-in staff user whose email is on the messages allowlist
 * (OWNER_EMAILS always count). Other staff pages keep using requireUser only.
 */
export async function requireMessagesAccess(): Promise<AuthorizedUser> {
  const auth = await requireUser();
  if (!auth.ok) return auth;
  const u = await prisma.appUser.findUnique({ where: { id: auth.userId }, select: { email: true } });
  if (!u || !(await isMessagesEmail(u.email))) {
    return { ok: false, response: NextResponse.json({ error: "Forbidden" }, { status: 403 }) };
  }
  return auth;
}
