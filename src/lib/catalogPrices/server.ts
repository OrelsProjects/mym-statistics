import "server-only";
import prisma from "@/app/api/_db/db";
import { PRODUCTS } from "@/app/(content)/sochnim/catalog";
import { removedItemIds } from "@/lib/removedCatalogItems.server";
import { isRetiredCatalogItem, RED_CANYON_JEEP_HIKE_CONSUMER, RED_CANYON_JEEP_HIKE_ID, SNORKEL_GEAR_SET_CONSUMER, SNORKEL_GEAR_SET_ID } from "@/lib/retiredCatalogItems";
import { TOP94_PRICES } from "./top94Prices";

/**
 * Itzik's price lists for the agents' catalog (table item_prices). SERVER ONLY.
 * Public pages only ever apply list 1 (consumer). List 3 (agent) is returned only by the authenticated
 * /api/agent/prices endpoint to a signed-in agent whose Google account is linked to a code.
 * List 2 (client) is never sent to agents or to public pages; it is used only in the quote API / owner tools.
 */
export type ListNo = 1 | 2 | 3;
export const LIST_NAMES: Record<ListNo, string> = { 1: "מחיר צרכן", 2: "מחיר לקוח", 3: "מחיר סוכן" };

/** the price copied from the catalog, before any override */
const ORIGINAL = new Map(PRODUCTS.map(p => [p.id, p.price] as const));
export const catalogPriceOf = (id: string) => ORIGINAL.get(id) ?? null;
export const isCatalogItem = (id: string) => ORIGINAL.has(id);
export const fmtPrice = (n: number) => `₪${n.toLocaleString("en-US")}.00`;

let cache: { at: number; map: Record<string, number> } | null = null;
// Long cache only while `next build` renders hundreds of pages. At runtime an ISR re-render may run on another
// instance right after an inline price save (whose clearPriceCache only reaches its own instance), so keep it short.
const TTL = process.env.NEXT_PHASE === "phase-production-build" ? 30_000 : 2_000;

export function clearPriceCache() {
  cache = null;
}

/** item id -> consumer price (list 1), only items that have one */
export async function consumerPrices(): Promise<Record<string, number>> {
  if (cache && Date.now() - cache.at < TTL) return cache.map;
  try {
    const rows = await prisma.itemPrice.findMany({ where: { consumer: { not: null } }, select: { itemId: true, consumer: true } });
    const map: Record<string, number> = {};
    const removed = await removedItemIds();
    rows.forEach(r => {
      if (isRetiredCatalogItem(r.itemId)) return;
      if (r.consumer != null && ORIGINAL.has(r.itemId) && !removed.has(r.itemId)) map[r.itemId] = r.consumer;
    });
    if (ORIGINAL.has(SNORKEL_GEAR_SET_ID) && !removed.has(SNORKEL_GEAR_SET_ID)) {
      map[SNORKEL_GEAR_SET_ID] = SNORKEL_GEAR_SET_CONSUMER;
    }
    if (ORIGINAL.has(RED_CANYON_JEEP_HIKE_ID) && !removed.has(RED_CANYON_JEEP_HIKE_ID)) {
      map[RED_CANYON_JEEP_HIKE_ID] = RED_CANYON_JEEP_HIKE_CONSUMER;
    }
    cache = { at: Date.now(), map };
    return map;
  } catch {
    return cache?.map ?? {};
  }
}

/** Show list 1 wherever the catalog shows a price; items without list 1 keep the catalog price. */
export async function applyConsumerPrices() {
  const map = await consumerPrices();
  PRODUCTS.forEach(p => {
    const c = map[p.id];
    p.price = c != null ? fmtPrice(c) : ORIGINAL.get(p.id) ?? null;
  });
  const snorkel = PRODUCTS.find(p => p.id === SNORKEL_GEAR_SET_ID);
  if (snorkel) snorkel.price = fmtPrice(SNORKEL_GEAR_SET_CONSUMER);
  const redCanyonJeep = PRODUCTS.find(p => p.id === RED_CANYON_JEEP_HIKE_ID);
  if (redCanyonJeep) redCanyonJeep.price = fmtPrice(RED_CANYON_JEEP_HIKE_CONSUMER);
}

/** Prices of one list for the given items, falling back per item to list 1 (the caller's items already carry list 1 / catalog). */
export async function listPrices(list: ListNo, ids: string[]): Promise<Record<string, number>> {
  if (list === 1 || !ids.length) return {};
  const rows = await prisma.itemPrice.findMany({ where: { itemId: { in: ids } }, select: { itemId: true, client: true, agent: true } });
  const out: Record<string, number> = {};
  rows.forEach(r => {
    if (isRetiredCatalogItem(r.itemId)) return;
    const v = list === 2 ? r.client : r.agent;
    if (v != null) out[r.itemId] = v;
  });
  if (list === 3) {
    const seen = new Set(rows.map(r => r.itemId));
    for (const id of ids) {
      if (seen.has(id) || out[id] != null) continue;
      const agent = TOP94_PRICES[id]?.agent;
      if (agent != null) out[id] = agent;
    }
  }
  return out;
}


/** Consumer + agent prices for the catalog. Never reads or returns the client list (list 2). */
export async function agentViewPrices(): Promise<Record<string, { consumer: number | null; agent: number | null }>> {
  const rows = await prisma.itemPrice.findMany({
    where: { OR: [{ consumer: { not: null } }, { agent: { not: null } }] },
    select: { itemId: true, consumer: true, agent: true },
  });
  const out: Record<string, { consumer: number | null; agent: number | null }> = {};
  const removed = await removedItemIds();
  rows.forEach(r => {
    if (isRetiredCatalogItem(r.itemId) || !ORIGINAL.has(r.itemId) || removed.has(r.itemId)) return;
    out[r.itemId] = { consumer: r.consumer, agent: r.agent };
  });
  if (ORIGINAL.has(SNORKEL_GEAR_SET_ID) && !removed.has(SNORKEL_GEAR_SET_ID)) {
    const current = out[SNORKEL_GEAR_SET_ID] ?? { consumer: null, agent: null };
    out[SNORKEL_GEAR_SET_ID] = { ...current, consumer: SNORKEL_GEAR_SET_CONSUMER };
  }
  if (ORIGINAL.has(RED_CANYON_JEEP_HIKE_ID) && !removed.has(RED_CANYON_JEEP_HIKE_ID)) {
    const current = out[RED_CANYON_JEEP_HIKE_ID] ?? { consumer: null, agent: null };
    out[RED_CANYON_JEEP_HIKE_ID] = { ...current, consumer: RED_CANYON_JEEP_HIKE_CONSUMER };
  }
  const pricedIds = new Set(rows.map(r => r.itemId));
  for (const [id, price] of Object.entries(TOP94_PRICES)) {
    if (!ORIGINAL.has(id) || removed.has(id) || pricedIds.has(id)) continue;
    if (price.consumer == null && price.agent == null) continue;
    out[id] = { consumer: price.consumer, agent: price.agent };
  }
  return out;
}

export const normCode = (s: string) => s.trim().toLowerCase();
