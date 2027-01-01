import { NextResponse } from "next/server";
import prisma from "@/app/api/_db/db";
import { isOwnerEmail } from "./requireOwner";
import { requireUser, type AuthorizedUser } from "./requireUser";
import { isMessagesEmail } from "@/lib/messagesAllowlist.server";

/**
 * Full staff APIs (calls, statistics, calendar): owner or messages allowlist.
 * A supplier-pricelist viewer has a userId but is not staff.
 */
export async function requireStaff(): Promise<AuthorizedUser> {
  const auth = await requireUser();
  if (!auth.ok) return auth;
  const u = await prisma.appUser.findUnique({ where: { id: auth.userId }, select: { email: true } });
  const email = u?.email;
  const allowed = isOwnerEmail(email) || (await isMessagesEmail(email, { fresh: true })) || (await isMessagesEmail(auth.session.user?.email, { fresh: true }));
  if (!allowed) {
    return { ok: false, response: NextResponse.json({ error: "Forbidden" }, { status: 403 }) };
  }
  return auth;
}
