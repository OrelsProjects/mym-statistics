import { NextResponse } from "next/server";
import { requireLinkedAgent } from "@/lib/agentAccount.server";
import { agentViewPrices } from "@/lib/catalogPrices/server";

export const dynamic = "force-dynamic";
const NO_STORE = { "Cache-Control": "no-store, no-cache, must-revalidate" };

/**
 * Linked travel agents only (code-session cookie or Google-linked account): consumer + agent prices.
 * Anonymous / staff / unlinked callers get 401. The client list (list 2) is never included.
 * Public catalog pages are ISR-cached, so they must fetch this with cache: "no-store" and never embed agent prices in HTML.
 */
export async function GET() {
  const agent = await requireLinkedAgent();
  if (!agent) return NextResponse.json({ error: "login" }, { status: 401, headers: NO_STORE });
  const prices = await agentViewPrices();
  return NextResponse.json({ prices }, { headers: NO_STORE });
}
