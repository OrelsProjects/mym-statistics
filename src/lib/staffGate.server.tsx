import "server-only";
import React from "react";
import { redirect } from "next/navigation";
import { getServerSession } from "next-auth";
import { authOptions } from "@/auth/authOptions";
import prisma from "@/app/api/_db/db";
import { isOwnerEmail } from "@/app/api/_utils/requireOwner";
import { requireLinkedAgent } from "@/lib/agentAccount.server";

/**
 * Server-side gates for the staff screens, so a guest or an agent never even receives their HTML
 * (the client-side redirect in AuthProvider only runs after the page was already sent).
 * Staff = a Google session with an app_users row. Owner = staff whose email is in OWNER_EMAILS.
 * Travel agents (agent-code cookie, or Google without an app_users row) are neither.
 */
export async function staffSession(): Promise<{ userId: string; owner: boolean } | null> {
  const session = await getServerSession(authOptions).catch(() => null);
  const userId = session?.user?.userId;
  if (!userId) return null;
  const u = await prisma.appUser.findUnique({ where: { id: userId }, select: { email: true } }).catch(() => null);
  if (!u) return null;
  return { userId, owner: isOwnerEmail(u.email) };
}

/** Staff only: a visitor who is not signed in as staff is sent to `to` (default: the sign-in page). */
export async function requireStaffPage(to = "/login") {
  const s = await staffSession();
  if (!s) redirect(to);
  return s;
}

/** Owner only: not signed in -> sign-in page; signed in but not the owner -> a short no-access screen. Returns null when allowed. */
export async function ownerOnlyBlock(): Promise<React.ReactNode | null> {
  const s = await staffSession();
  if (!s) redirect("/login");
  if (s.owner) return null;
  return (
    <div className="mx-auto mt-16 max-w-sm rounded-2xl bg-white p-6 text-center font-heebo shadow-sm ring-1 ring-[#E2E8F0]" dir="rtl" data-testid="no-access">
      <p className="text-lg font-black text-[#0F172A]">אין הרשאה</p>
      <p className="mt-1 text-sm font-semibold text-[#64748B]">המסך הזה פתוח למנהל האתר בלבד.</p>
    </div>
  );
}

/**
 * Who may see the non-consumer price lists (price list pages /prices and /p/<token>):
 *  - "owner": Itzik (supplier list, agent list, editing);
 *  - "agent": a visitor with a valid agent code (code session or linked Google): agent list only;
 *  - "none": everyone else (guests, other staff without an agent code).
 * The consumer list is the public catalog itself and needs no check.
 */
export type PriceAccess = "owner" | "agent" | "none";
export async function priceListAccess(): Promise<PriceAccess> {
  const s = await staffSession();
  if (s?.owner) return "owner";
  const agent = await requireLinkedAgent().catch(() => null);
  return agent ? "agent" : "none";
}
