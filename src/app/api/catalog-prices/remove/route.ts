import { NextRequest, NextResponse } from "next/server";
import { revalidatePath } from "next/cache";
import { requireOwner } from "../../_utils/requireOwner";
import { isCatalogItem, clearPriceCache } from "@/lib/catalogPrices/server";
import { removeCatalogItem, removedItemIds } from "@/lib/removedCatalogItems.server";

export const dynamic = "force-dynamic";

/** OWNER ONLY: soft-remove a product from the agents' catalog (flag + archive/delete its item_prices). */
export async function POST(req: NextRequest) {
  const auth = await requireOwner();
  if (!auth.ok) return auth.response;
  const b = (await req.json().catch(() => null)) as { itemId?: unknown } | null;
  const itemId = typeof b?.itemId === "string" ? b.itemId : "";
  if (!isCatalogItem(itemId)) return NextResponse.json({ error: "item" }, { status: 400 });
  const already = (await removedItemIds()).has(itemId);
  if (already) return NextResponse.json({ ok: true, itemId, already: true });
  const email = (auth.ok && auth.session?.user?.email) || null;
  const result = await removeCatalogItem(itemId, email);
  clearPriceCache();
  revalidatePath("/", "layout");
  if (result.shareToken) revalidatePath(`/s/${result.shareToken}`);
  if (result.path) {
    revalidatePath(result.path);
    revalidatePath(`/c/uiMqxpklD6CyuyT6Hw6FAi_4${result.path.replace(/^\/sochnim/, "")}`);
  }
  return NextResponse.json({ ok: true, itemId: result.itemId, name: result.name });
}
