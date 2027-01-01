import { isOwnerEmail } from "@/app/api/_utils/requireOwner";

/** Sent back from the NextAuth signIn callback so /login can show "אין הרשאה". */
export const SIGN_IN_DENIED_PATH = "/login?error=AccessDenied";

export type SignInDecision = "owner" | "staff" | "limited" | "agent" | "deny";

/**
 * Who may complete a NextAuth sign-in (Google / Apple / any provider):
 *  - owner: Itzik (isOwnerEmail) — staff session, and the only identity that may grant access;
 *  - staff: an email Itzik added on the messages allowlist — same staff session and messages screen, but not owner;
 *  - limited: an email with at least one permission grant — a session that can open only the granted screens, not staff;
 *  - agent: a travel agent (the agent-login cookie, or an email already on an agent code) — a session, but no staff account;
 *  - deny: everyone else — no session, no app_users row.
 * A granted admin who also has an agent code still gets staff, so the messages screen is not dropped.
 * A supplier viewer who is also on the messages allowlist stays staff, and still sees the supplier list.
 */
export function decideSignIn(opts: {
  email?: string | null;
  agentLogin?: boolean;
  agentRecord?: boolean;
  /** True when this email is on the messages allowlist (OWNER_EMAILS count too). */
  messagesAdmin?: boolean;
  /** True when this email has at least one row in user_permissions. */
  limitedGrant?: boolean;
}): SignInDecision {
  if (isOwnerEmail(opts.email)) return "owner";
  if (opts.messagesAdmin && (opts.email || "").trim()) return "staff";
  if (opts.limitedGrant && (opts.email || "").trim()) return "limited";
  if (opts.agentLogin || opts.agentRecord) return "agent";
  return "deny";
}

/**
 * Attach app_users.id for the owner, emails Itzik granted on the messages allowlist,
 * and listed supplier-pricelist viewers. Any other existing app_users row stays unused.
 */
export function staffUserIdForSession(opts: {
  email?: string | null;
  appUserEmail?: string | null;
  appUserId?: string | null;
  messagesAdmin?: boolean;
  limitedGrant?: boolean;
}): string | undefined {
  if (!opts.appUserId) return undefined;
  if (opts.messagesAdmin || isOwnerEmail(opts.appUserEmail) || isOwnerEmail(opts.email)) return opts.appUserId;
  if (opts.limitedGrant) return opts.appUserId;
  return undefined;
}

/** Full staff chrome (messages, calls, calendar). Supplier-only viewers are signed in but not staff. */
export function isStaffSession(opts: {
  email?: string | null;
  appUserEmail?: string | null;
  messagesAdmin?: boolean;
}): boolean {
  return !!(opts.messagesAdmin || isOwnerEmail(opts.appUserEmail) || isOwnerEmail(opts.email));
}
