import prisma from "@/app/api/_db/db";
import { PRICE_LISTS, isSimple, type PriceList } from "@/app/(content)/prices/priceLists";
import {
  AGENTS_LIST_ID,
  allAgentPriceLineIds,
  applyAgentPriceOverrides,
  originalAgentPrice,
} from "./agentPriceListOverrides";

const agentsList = (): PriceList => {
  const list = PRICE_LISTS.find(l => l.id === AGENTS_LIST_ID);
  if (!list || isSimple(list)) throw new Error("agents list missing");
  return list;
};

export function generatedAgentsList(): PriceList {
  return agentsList();
}

export async function loadAgentPriceOverrides(listId = AGENTS_LIST_ID): Promise<Map<string, string>> {
  try {
    const rows = await prisma.agentPriceListOverride.findMany({ where: { listId } });
    return new Map(rows.map(r => [r.lineId, r.price]));
  } catch {
    return new Map();
  }
}

export function isKnownAgentPriceLineId(lineId: string, list: PriceList = agentsList()): boolean {
  return allAgentPriceLineIds(list).includes(lineId);
}

export function generatedPriceForLine(lineId: string): string | undefined {
  return originalAgentPrice(agentsList(), lineId);
}

export async function getAgentsListWithOverrides(): Promise<PriceList> {
  const overrides = await loadAgentPriceOverrides();
  return applyAgentPriceOverrides(agentsList(), overrides);
}
