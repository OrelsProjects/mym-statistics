import { getPriceListsWithOverrides } from "@/lib/supplierPriceOverrides.server";
import { AGENTS_LIST_ID } from "@/lib/agentPriceListOverrides";
import { SUPPLIERS_LIST_ID } from "@/lib/supplierPriceOverrides";
import { canOpenPricesPage, priceListAccess } from "@/lib/staffGate.server";
import { redirect } from "next/navigation";
import PricesClient from "./PricesClient";
import type { Metadata } from "next";

export const metadata: Metadata = { title: "מחירונים" };

export const dynamic = "force-dynamic";

/**
 * Price lists, gated here in the page (a layout redirect does not stop the page streaming its HTML):
 * owner = all lists and editing; listed supplier viewer = supplier list read-only (plus the agents list with a valid agent code);
 * valid agent code = the agents list only, read-only; anyone else = sign-in, no price data.
 */
export default async function PricesPage() {
  const access = await priceListAccess();
  if (!canOpenPricesPage(access)) redirect("/login");
  const lists = await getPriceListsWithOverrides();
  const visible = access.owner
    ? lists
    : lists.filter(l => (access.supplier && l.id === SUPPLIERS_LIST_ID) || (access.agent && l.id === AGENTS_LIST_ID));
  return <PricesClient lists={visible} canEdit={access.owner} canShare={access.owner || access.agent} />;
}
