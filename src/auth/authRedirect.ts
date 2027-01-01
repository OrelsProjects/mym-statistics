import { ADMIN_HOME_PATH, AGENTS_CATALOG_PATH } from "../lib/rootDestination";
import { SUPPLIER_VIEWER_HOME } from "../lib/supplierViewers";
import { isAuthPage } from "./loginDestination";

/**
 * Client-side gate used by AuthProvider. Returns the path to send the visitor to,
 * or null when the current page should stay put.
 *
 * `pathname` must be part of the decision: leaving /messages and later opening
 * /login does not change NextAuth `status`, so a status-only check would leave
 * an already signed-in owner on the Google button.
 */
export function authRedirectFor(opts: {
  status: string;
  pathname: string;
  publicShare: boolean;
  messagesGate: boolean;
  staff: boolean;
  limited?: boolean;
  limitedHome?: string;
  limitedAllowed?: boolean;
}): string | null {
  if (opts.status === "loading" || opts.publicShare || opts.messagesGate) return null;

  if (opts.status === "authenticated" && opts.limited) {
    const home = opts.limitedHome || SUPPLIER_VIEWER_HOME;
    if (isAuthPage(opts.pathname) || !opts.limitedAllowed) return home;
    return null;
  }

  if (opts.status === "authenticated" && !opts.staff) {
    // Travel agents never see the staff app.
    return AGENTS_CATALOG_PATH;
  }

  if (opts.status === "authenticated" && opts.staff && isAuthPage(opts.pathname)) {
    return ADMIN_HOME_PATH;
  }

  if (opts.status === "unauthenticated" && !isAuthPage(opts.pathname)) {
    return "/login";
  }

  return null;
}
