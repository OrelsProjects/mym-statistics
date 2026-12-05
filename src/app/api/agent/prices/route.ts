import { NextResponse } from "next/server";
import { requireLinkedAgent } from "@/lib/agentAccount.server";
import { agentViewPrices } from "@/lib/catalogPrices/server";
import { isOwnerSession } from "@/app/api/_utils/requireOwner";

export const dynamic = "force-dynamic";
const NO_STORE = { "Cache-Control": "no-store, no-cache, must-revalidate" };

/**
 * Consumer + agent prices for the agents' catalog, fetched client-side (cache: "no-store") by every price on the page.
 * - Itzik's staff (owner) Google session: { staff: true, prices } – the catalog then shows both prices as inline-editable
 *   (saves go to PATCH /api/catalog-prices, which re-checks the owner server-side).
 * - Linked travel agents (code-session cookie or Google-linked account): { prices }, read-only.
 * - Anyone else: 401. The client list (list 2) is never included.
 * Public catalog pages are ISR-cached, so they must never embed agent prices or the staff flag in HTML.
 */
export async function GET() {
  if (await isOwnerSession().catch(() => false)) {
    const prices = await agentViewPrices();
    return NextResponse.json({ staff: true, prices }, { headers: NO_STORE });
  }
  const agent = await requireLinkedAgent();
  if (!agent) return NextResponse.json({ error: "login" }, { status: 401, headers: NO_STORE });
  const prices = await agentViewPrices();
  return NextResponse.json({ prices }, { headers: NO_STORE });
}
