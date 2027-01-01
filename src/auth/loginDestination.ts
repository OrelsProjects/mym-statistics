import { ADMIN_HOME_PATH, AGENTS_CATALOG_PATH } from "../lib/rootDestination";

import { SUPPLIER_VIEWER_HOME } from "../lib/supplierViewers";

export type SessionLike = {
  user?: {
    userId?: string | null;
    email?: string | null;
    staff?: boolean | null;
    limited?: boolean | null;
  } | null;
} | null | undefined;

/** True on the staff sign-in / sign-up screens. */
export function isAuthPage(pathname: string | null | undefined): boolean {
  if (!pathname) return false;
  return (
    pathname === "/login" ||
    pathname.startsWith("/login/") ||
    pathname === "/register" ||
    pathname.startsWith("/register/")
  );
}

/**
 * Where an already signed-in visitor should go instead of seeing Google again.
 * Staff (session with userId) return to /messages. Agent Google sessions return to the catalog.
 * A limited supplier viewer returns to the supplier pricelist.
 * Anonymous visitors stay on the login form (`null`).
 */
export function destinationForExistingSession(session: SessionLike, limitedHome = SUPPLIER_VIEWER_HOME): string | null {
  if (!session?.user) return null;
  if (session.user.limited) return limitedHome;
  if (session.user.staff === false && session.user.userId) return limitedHome;
  return session.user.userId ? ADMIN_HOME_PATH : AGENTS_CATALOG_PATH;
}
