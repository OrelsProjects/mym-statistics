import { requireOwner } from "@/app/api/_utils/requireOwner";

/**
 * The diary is private to the owner (Itzik's staff account). 401 without a session, 403 for any other account
 * (agents, other staff). One place so every diary route is gated the same way.
 */
export const requireDiaryAccess = () => requireOwner();
