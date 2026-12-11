import { CATALOG_SHARE_TOKEN } from "../app/(content)/sochnim/catalog";

/** Public agents catalog. */
export const AGENTS_CATALOG_PATH = `/c/${CATALOG_SHARE_TOKEN}`;

/** Messaging system («מערכת הודעות»). A signed-in owner reaches it from /login. */
export const ADMIN_HOME_PATH = "/messages";

/** Travel-agent area («כניסת סוכן»). */
export const AGENT_ENTRY_PATH = "/agent";

/** Owner login («התחברות») for the messaging system. */
export const OWNER_LOGIN_PATH = "/login";

/**
 * Where `/` sends this visitor.
 * The bare root is the public landing page for everyone — staff, agents and
 * guests — and it does not redirect. Owners open the messaging system from
 * the «התחברות» banner; agents open their area from «כניסת סוכן».
 */
export function rootPathForSession(
  _session: { user?: { userId?: string | null } } | null | undefined,
): string {
  return "/";
}
