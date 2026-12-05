import { NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import prisma from "@/app/api/_db/db";
import { authOptions } from "@/auth/authOptions";
import { requireUser, type AuthorizedUser } from "./requireUser";

/**
 * Owner-only screens (price lists, agent codes, agent quote requests): a logged-in user whose app_users email is
 * Itzik's. Override with OWNER_EMAILS (comma-separated) if he ever logs in with another account.
 */
/** Itzik's Google account. Always treated as owner, even if OWNER_EMAILS is set to additional addresses. */
export const DEFAULT_OWNER_EMAIL = "i0542444505@gmail.com";
export const OWNER_EMAILS = Array.from(
  new Set([DEFAULT_OWNER_EMAIL, ...(process.env.OWNER_EMAILS || "").split(",")]),
)
  .map(e => e.trim().toLowerCase())
  .filter(Boolean);

export function isOwnerEmail(email: string | null | undefined): boolean {
  return !!email && OWNER_EMAILS.includes(email.trim().toLowerCase());
}

export async function isOwnerSession(): Promise<boolean> {
  const session = await getServerSession(authOptions);
  const userId = session?.user?.userId;
  if (!userId) return false;
  const u = await prisma.appUser.findUnique({ where: { id: userId }, select: { email: true } });
  return isOwnerEmail(u?.email);
}

export async function requireOwner(): Promise<AuthorizedUser> {
  const auth = await requireUser();
  if (!auth.ok) return auth;
  const u = await prisma.appUser.findUnique({ where: { id: auth.userId }, select: { email: true } });
  if (!isOwnerEmail(u?.email)) {
    return { ok: false, response: NextResponse.json({ error: "Forbidden" }, { status: 403 }) };
  }
  return auth;
}
