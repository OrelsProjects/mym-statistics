import { getPriceListsWithOverrides, isOwnerSession } from "@/lib/supplierPriceOverrides.server";
import { SUPPLIERS_LIST_ID } from "@/lib/supplierPriceOverrides";
import { requireStaffPage } from "@/lib/staffGate.server";
import PricesClient from "./PricesClient";
import type { Metadata } from "next";

export const metadata: Metadata = { title: "מחירונים" };

export const dynamic = "force-dynamic";

export default async function PricesPage() {
  // gate in the page itself: a layout redirect does not stop the page from rendering in parallel
  await requireStaffPage("/login");
  const [lists, canEdit] = await Promise.all([getPriceListsWithOverrides(), isOwnerSession()]);
  // supplier prices are for the owner only: other staff never receive that list
  return <PricesClient lists={canEdit ? lists : lists.filter(l => l.id !== SUPPLIERS_LIST_ID)} canEdit={canEdit} />;
}
