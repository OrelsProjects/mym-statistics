import { NextResponse } from "next/server";
import prisma from "@/app/api/_db/db";
import { requireUser, type AuthorizedUser } from "./requireUser";

/**
 * Owner-only screens (price lists, agent codes, agent quote requests): a logged-in user whose app_users email is
 * Itzik's. Override with OWNER_EMAILS (comma-separated) if he ever logs in with another account.
 */
const OWNER_EMAILS = (process.env.OWNER_EMAILS || "i0542444505@gmail.com")
  .split(",")
  .map(e => e.trim().toLowerCase())
  .filter(Boolean);

export async function requireOwner(): Promise<AuthorizedUser> {
  const auth = await requireUser();
  if (!auth.ok) return auth;
  const u = await prisma.appUser.findUnique({ where: { id: auth.userId }, select: { email: true } });
  if (!u || !OWNER_EMAILS.includes(u.email.trim().toLowerCase())) {
    return { ok: false, response: NextResponse.json({ error: "Forbidden" }, { status: 403 }) };
  }
  return auth;
}
