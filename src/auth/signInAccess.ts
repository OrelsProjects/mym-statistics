import { isOwnerEmail } from "@/app/api/_utils/requireOwner";

/** Sent back from the NextAuth signIn callback so /login can show "אין הרשאה". */
export const SIGN_IN_DENIED_PATH = "/login?error=AccessDenied";

export type SignInDecision = "owner" | "agent" | "deny";

/**
 * Who may complete a NextAuth sign-in (Google / Apple / any provider):
 *  - owner: Itzik (isOwnerEmail) — the only identity that may receive a staff/admin session;
 *  - agent: a travel agent (the agent-login cookie, or an email already on an agent code) — a session, but no staff account;
 *  - deny: everyone else — no session, no app_users row.
 */
export function decideSignIn(opts: {
  email?: string | null;
  agentLogin?: boolean;
  agentRecord?: boolean;
}): SignInDecision {
  if (isOwnerEmail(opts.email)) return "owner";
  if (opts.agentLogin || opts.agentRecord) return "agent";
  return "deny";
}

/**
 * The session's staff userId is set only for the owner. Existing non-owner app_users rows are left in the DB
 * but never attached to the session, so requireUser / requireOwner / staff pages stay closed to them.
 */
export function staffUserIdForSession(opts: { email?: string | null; appUserEmail?: string | null; appUserId?: string | null }): string | undefined {
  if (!opts.appUserId) return undefined;
  if (isOwnerEmail(opts.appUserEmail) || isOwnerEmail(opts.email)) return opts.appUserId;
  return undefined;
}
