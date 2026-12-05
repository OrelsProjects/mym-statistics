import { NextRequest, NextResponse } from "next/server";
import { revalidatePath } from "next/cache";
import prisma from "../_db/db";
import { requireOwner } from "../_utils/requireOwner";
import { PRODUCTS, titleOf } from "@/app/(content)/sochnim/catalog";
import { catalogPriceOf, clearPriceCache, isCatalogItem } from "@/lib/catalogPrices/server";
import { removedItemIds } from "@/lib/removedCatalogItems.server";
import { handleInlinePriceSave } from "@/lib/catalogPrices/inlineSave";

export const dynamic = "force-dynamic";

/** OWNER ONLY: every agents'-catalog item with its catalog price (reference) and Itzik's three lists. */
export async function GET() {
  const auth = await requireOwner();
  if (!auth.ok) return auth.response;
  const rows = await prisma.itemPrice.findMany();
  const byId = new Map(rows.map(r => [r.itemId, r]));
  const removed = await removedItemIds();
  const items = PRODUCTS.filter(p => !removed.has(p.id)).map(p => {
    const r = byId.get(p.id);
    return {
      id: p.id,
      name: p.name,
      cat: titleOf(p.categories?.[0] ?? ""),
      deeptours: p.origin === "deeptours" || !!p.dt,
      catalogPrice: catalogPriceOf(p.id),
      level: p.priceLevel ?? p.dt?.priceLevel ?? null,
      thumb: p.thumb,
      consumer: r?.consumer ?? null,
      client: r?.client ?? null,
      agent: r?.agent ?? null,
      updatedAt: r?.updatedAt ?? null,
    };
  });
  return NextResponse.json({ items }, { headers: { "Cache-Control": "no-store" } });
}

const num = (v: unknown): number | null | undefined => {
  if (v === null || v === "" || v === undefined) return null;
  const n = typeof v === "number" ? v : Number(String(v).replace(/[,₪\s]/g, ""));
  return Number.isInteger(n) && n >= 0 && n <= 1_000_000 ? n : undefined;
};

/** OWNER ONLY: save one row (whole shekels; empty = no price in that list). */
export async function PUT(req: NextRequest) {
  const auth = await requireOwner();
  if (!auth.ok) return auth.response;
  const b = (await req.json().catch(() => null)) as Record<string, unknown> | null;
  const itemId = typeof b?.itemId === "string" ? b.itemId : "";
  if (!isCatalogItem(itemId)) return NextResponse.json({ error: "item" }, { status: 400 });
  const consumer = num(b?.consumer), client = num(b?.client), agent = num(b?.agent);
  if (consumer === undefined || client === undefined || agent === undefined) return NextResponse.json({ error: "price" }, { status: 400 });
  if (consumer == null && client == null && agent == null) {
    await prisma.itemPrice.deleteMany({ where: { itemId } });
  } else {
    await prisma.itemPrice.upsert({ where: { itemId }, create: { itemId, consumer, client, agent }, update: { consumer, client, agent } });
  }
  clearPriceCache();
  revalidatePath("/", "layout"); // public pages show the new consumer price on their next visit
  return NextResponse.json({ ok: true, itemId, consumer, client, agent });
}

/**
 * STAFF (OWNER) ONLY: inline edit of ONE price from the agents' catalog pages (consumer = list 1 or agent = list 3).
 * Body { itemId, field: "consumer" | "agent", value: number | "" | null }. The client list (2) is never changed here.
 * Anonymous callers get 401; signed-in non-owners and agent-code sessions get 401/403.
 */
export async function PATCH(req: NextRequest) {
  const body = await req.json().catch(() => null);
  const r = await handleInlinePriceSave(body, {
    authorize: async () => {
      const a = await requireOwner();
      return a.ok ? { ok: true, userId: a.userId } : { ok: false, status: a.response.status === 403 ? 403 : 401 };
    },
    isCatalogItem,
    isRemoved: async id => (await removedItemIds()).has(id),
    findRow: id => prisma.itemPrice.findUnique({ where: { itemId: id }, select: { consumer: true, client: true, agent: true } }),
    saveRow: async (itemId, row) => {
      await prisma.itemPrice.upsert({ where: { itemId }, create: { itemId, ...row }, update: row });
    },
    deleteRow: async itemId => {
      await prisma.itemPrice.deleteMany({ where: { itemId } });
    },
    afterSave: () => {
      clearPriceCache();
      revalidatePath("/", "layout"); // ISR catalog pages (/sochnim, /c, /s, /ipad) re-render with the new consumer price
    },
  });
  return NextResponse.json(r.body, { status: r.status, headers: { "Cache-Control": "no-store" } });
}
