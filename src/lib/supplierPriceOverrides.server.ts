import prisma from "@/app/api/_db/db";
import { PRICE_LISTS, isSimple, type AnyPriceList, type SimplePriceList } from "@/app/(content)/prices/priceLists";
import { AGENTS_LIST_ID } from "./agentPriceListOverrides";
import { getAgentsListWithOverrides } from "./agentPriceListOverrides.server";
import {
  SUPPLIERS_LIST_ID,
  allSupplierLineIds,
  applySupplierOverrides,
} from "./supplierPriceOverrides";

export { isOwnerSession } from "@/app/api/_utils/requireOwner";

const suppliersList = () => {
  const list = PRICE_LISTS.find(l => l.id === SUPPLIERS_LIST_ID);
  if (!list || !isSimple(list)) throw new Error("suppliers list missing");
  return list;
};

async function suppliersBaseList(): Promise<SimplePriceList> {
  const { loadSupplierCatalog } = await import("@/lib/supplierCatalog.server");
  const fromDb = await loadSupplierCatalog().catch(() => null);
  if (fromDb?.groups?.length) return fromDb;
  return suppliersList();
}

export async function loadSupplierOverrides(listId = SUPPLIERS_LIST_ID): Promise<Map<string, number>> {
  try {
    const rows = await prisma.supplierPriceOverride.findMany({ where: { listId } });
    return new Map(rows.map(r => [r.lineId, r.price]));
  } catch {
    return new Map();
  }
}

export function isKnownSupplierLineId(lineId: string, list: SimplePriceList = suppliersList()): boolean {
  return allSupplierLineIds(list).includes(lineId);
}

export async function isKnownSupplierLineIdAsync(lineId: string): Promise<boolean> {
  const list = await suppliersBaseList();
  return allSupplierLineIds(list).includes(lineId);
}

export async function getSuppliersListWithOverrides(): Promise<SimplePriceList> {
  const [base, overrides] = await Promise.all([suppliersBaseList(), loadSupplierOverrides()]);
  return applySupplierOverrides(base, overrides);
}

export async function getPriceListsWithOverrides(): Promise<AnyPriceList[]> {
  const [suppliers, agents] = await Promise.all([getSuppliersListWithOverrides(), getAgentsListWithOverrides()]);
  return PRICE_LISTS.map(l => {
    if (l.id === SUPPLIERS_LIST_ID) return suppliers;
    if (l.id === AGENTS_LIST_ID) return agents;
    return l;
  });
}
