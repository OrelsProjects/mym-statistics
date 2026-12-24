import prisma from "@/app/api/_db/db";
import { PRODUCTS } from "@/app/(content)/sochnim/catalog";
import { packageItems } from "@/app/(content)/sochnim/packageItems";
import { RETIRED_CATALOG_ITEM_IDS } from "@/lib/retiredCatalogItems";

function withRetiredIds(ids: Iterable<string>): Set<string> {
  const out = new Set(ids);
  for (const id of RETIRED_CATALOG_ITEM_IDS) out.add(id);
  return out;
}

/**
 * Soft-removed agents'-catalog products (removed_catalog_items).
 *
 * To restore a product (server-side, no UI):
 *   1. SELECT * FROM removed_catalog_items WHERE item_id = '<id>';
 *   2. If any of consumer/client/agent is not null:
 *        INSERT INTO item_prices (item_id, consumer, client, agent)
 *        VALUES ('<id>', <consumer>, <client>, <agent>)
 *        ON CONFLICT (item_id) DO UPDATE SET consumer = EXCLUDED.consumer, client = EXCLUDED.client, agent = EXCLUDED.agent;
 *   3. DELETE FROM removed_catalog_items WHERE item_id = '<id>';
 *   4. The product is still in the catalog JSON, so it reappears everywhere after the cache (about 15s)
 *      or a deploy / revalidation. No catalog file needs to be edited.
 */
let cache: { at: number; ids: Set<string> } | null = null;
const TTL_MS = 15_000;

export function invalidateRemovedItemsCache() {
  cache = null;
}

export async function removedItemIds(): Promise<Set<string>> {
  if (cache && Date.now() - cache.at < TTL_MS) return cache.ids;
  try {
    const rows = await prisma.removedCatalogItem.findMany({ select: { itemId: true } });
    const ids = withRetiredIds(rows.map(r => r.itemId));
    cache = { at: Date.now(), ids };
    return ids;
  } catch {
    return withRetiredIds(cache?.ids ?? []);
  }
}

export async function isRemovedItem(id?: string | null): Promise<boolean> {
  if (!id) return false;
  return (await removedItemIds()).has(id);
}

export function catalogProduct(id: string) {
  return PRODUCTS.find(p => p.id === id) ?? null;
}

/** Archive item_prices (if any), flag the item as removed, delete its item_prices row. */
export async function removeCatalogItem(itemId: string, removedBy?: string | null) {
  const p = catalogProduct(itemId);
  const prices = await prisma.itemPrice.findUnique({ where: { itemId } });
  await prisma.$transaction([
    prisma.removedCatalogItem.upsert({
      where: { itemId },
      create: {
        itemId,
        name: p?.name ?? null,
        path: p?.path ?? null,
        shareToken: p?.shareToken ?? null,
        consumer: prices?.consumer ?? null,
        client: prices?.client ?? null,
        agent: prices?.agent ?? null,
        removedBy: removedBy ?? null,
      },
      update: {
        name: p?.name ?? null,
        path: p?.path ?? null,
        shareToken: p?.shareToken ?? null,
        consumer: prices?.consumer ?? null,
        client: prices?.client ?? null,
        agent: prices?.agent ?? null,
        removedAt: new Date(),
        removedBy: removedBy ?? null,
      },
    }),
    prisma.itemPrice.deleteMany({ where: { itemId } }),
  ]);
  invalidateRemovedItemsCache();
  return { itemId, name: p?.name ?? null, shareToken: p?.shareToken ?? null, path: p?.path ?? null };
}

export async function visiblePackageItems() {
  const removed = await removedItemIds();
  return packageItems().filter(i => !removed.has(i.id));
}
