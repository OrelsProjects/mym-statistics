import "server-only";
import { getServerSession } from "next-auth";
import { authOptions } from "@/auth/authOptions";
import prisma from "@/app/api/_db/db";
import { getAgentCodeSession } from "@/lib/agentCodeSession.server";
import { isMessagesEmail } from "@/lib/messagesAllowlist.server";
import { isOwnerEmail } from "@/app/api/_utils/requireOwner";
import { staffMayUseAgentCode } from "@/lib/agentAccess";
export { staffMayUseAgentCode } from "@/lib/agentAccess";

/**
 * Travel-agent identity from the Google session. A regular agent has NO app_users row (see auth/authUtils.signIn),
 * so `isStaff` is false and every staff/owner API stays closed to them.
 * An email on the messages allowlist may be both staff (app_users) and a linked agent in the same session.
 */
export interface AgentIdentity {
  email: string;
  name: string | null;
  image: string | null;
  verified: boolean;
  isStaff: boolean;
}

export async function getAgentIdentity(): Promise<AgentIdentity | null> {
  const session = await getServerSession(authOptions);
  const u = session?.user;
  const email = u?.email?.trim().toLowerCase();
  if (!u || !email) return null;
  const staff = !!u.userId && (isOwnerEmail(email) || (await isMessagesEmail(email)));
  return { email, name: u.name ?? null, image: u.image ?? null, verified: u.emailVerified === true, isStaff: staff };
}

/** The code bound to this Google account (or null). */
export const boundCode = (email: string) => prisma.agentCode.findUnique({ where: { googleEmail: email } });

/**
 * The agent's code for this Google account. If none is bound yet and the (verified) Google email equals the email
 * Itzik registered on an unbound code, bind it now (non-staff agents only). Also refreshes name/photo and last login
 * on an already-linked code (at most every 10 minutes). Allowlisted staff can use a linked or email-matching code
 * without a second login; their unmatched codes are not auto-bound.
 */
export async function resolveAgentCode(id: AgentIdentity) {
  const allowlisted = await isMessagesEmail(id.email);
  if (!staffMayUseAgentCode(id.isStaff, allowlisted)) return null;
  let code = await boundCode(id.email);
  if (!code && id.verified && !id.isStaff) {
    const match = await prisma.agentCode.findFirst({
      where: { googleEmail: null, agentEmail: { equals: id.email, mode: "insensitive" } },
      orderBy: { createdAt: "asc" },
    });
    if (match) {
      const upd = await prisma.agentCode.updateMany({
        where: { id: match.id, googleEmail: null },
        data: { googleEmail: id.email, googleName: id.name, googlePhoto: id.image, linkedAt: new Date(), lastLoginAt: new Date() },
      });
      code = upd.count ? await boundCode(id.email) : null;
    }
  }
  if (!code && id.isStaff && allowlisted && id.verified) {
    code = await prisma.agentCode.findFirst({
      where: { googleEmail: null, agentEmail: { equals: id.email, mode: "insensitive" } },
      orderBy: { createdAt: "asc" },
    });
    return code;
  }
  if (code && code.googleEmail === id.email && (!code.lastLoginAt || Date.now() - code.lastLoginAt.getTime() > 10 * 60_000 || code.googlePhoto !== id.image || code.googleName !== id.name)) {
    code = await prisma.agentCode.update({ where: { id: code.id }, data: { lastLoginAt: new Date(), googleName: id.name, googlePhoto: id.image } });
  }
  return code;
}

/**
 * A travel agent signed in with a site-issued code cookie, or with Google and matched to a code.
 * Anonymous / unmatched staff get null. The code cookie is enough — no Google is required.
 */
export async function requireLinkedAgent() {
  const fromCode = await getAgentCodeSession();
  if (fromCode) {
    return {
      id: {
        email: (fromCode.agentEmail || "").trim().toLowerCase(),
        name: fromCode.agentName ?? null,
        image: null,
        verified: true,
        isStaff: false,
      },
      code: fromCode,
      via: "code" as const,
    };
  }
  const id = await getAgentIdentity();
  if (!id) return null;
  const code = await resolveAgentCode(id);
  if (!code) return null;
  return { id, code, via: "google" as const };
}
