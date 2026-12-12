import { CATALOG_SHARE_TOKEN } from "../app/(content)/sochnim/catalog";

/** Public agents catalog — the default front door for visitors and travel agents. */
export const AGENTS_CATALOG_PATH = `/c/${CATALOG_SHARE_TOKEN}`;

/** Admin / management home («לאתר הניהול»). */
export const ADMIN_HOME_PATH = "/messages";

/**
 * Old targets from when `/` redirected. The public homepage no longer calls this:
 * everyone who opens `/` stays on the page, agents use /agent, and owners use /login.
 * Staff/owner = a Google /login session that has an app_users row (`userId`).
 * Agent-code sessions and anonymous visitors are not staff.
 */
export function rootPathForSession(
  session: { user?: { userId?: string | null } } | null | undefined,
): string {
  return session?.user?.userId ? ADMIN_HOME_PATH : AGENTS_CATALOG_PATH;
}
