import { getPriceListsWithOverrides } from "@/lib/supplierPriceOverrides.server";
import { AGENTS_LIST_ID } from "@/lib/agentPriceListOverrides";
import { priceListAccess } from "@/lib/staffGate.server";
import { redirect } from "next/navigation";
import PricesClient from "./PricesClient";
import type { Metadata } from "next";

export const metadata: Metadata = { title: "מחירונים" };

export const dynamic = "force-dynamic";

/**
 * Price lists, gated here in the page (a layout redirect does not stop the page streaming its HTML):
 * owner = all lists and editing; valid agent code = the agents list only, read-only; anyone else = sign-in, no price data.
 */
export default async function PricesPage() {
  const access = await priceListAccess();
  if (access === "none") redirect("/login");
  const lists = await getPriceListsWithOverrides();
  return <PricesClient lists={access === "owner" ? lists : lists.filter(l => l.id === AGENTS_LIST_ID)} canEdit={access === "owner"} />;
}
