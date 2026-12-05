import { getPriceListsWithOverrides, isOwnerSession } from "@/lib/supplierPriceOverrides.server";
import PricesClient from "./PricesClient";
import type { Metadata } from "next";

export const metadata: Metadata = { title: "מחירונים" };

export const dynamic = "force-dynamic";

export default async function PricesPage() {
  const [lists, canEdit] = await Promise.all([getPriceListsWithOverrides(), isOwnerSession()]);
  return <PricesClient lists={lists} canEdit={canEdit} />;
}
