import { NextResponse } from "next/server";
import { priceListAccess } from "@/lib/staffGate.server";
import { visiblePricelistShareTargets } from "@/lib/pricelistShare";

export const dynamic = "force-dynamic";

/**
 * Share targets for the messages-page מחירונים panel.
 * Public consumer list is always included. Agent list only for owner/agent. Supplier lists only for the owner.
 * Tokens stay off the response for anyone who cannot open that list.
 */
export async function GET() {
  const access = await priceListAccess();
  const items = visiblePricelistShareTargets(access.shareLevel).map(({ id, name, path, openHref, access: listAccess, accessNote }) => ({
    id,
    name,
    path,
    openHref,
    access: listAccess,
    accessNote,
  }));
  return NextResponse.json({ access: access.shareLevel, items }, { headers: { "Cache-Control": "no-store" } });
}
