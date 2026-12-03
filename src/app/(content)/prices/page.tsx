import { getPriceListsWithOverrides, isOwnerSession } from "@/lib/supplierPriceOverrides.server";
import PricesClient from "./PricesClient";

export const dynamic = "force-dynamic";

export default async function PricesPage() {
  const [lists, canEdit] = await Promise.all([getPriceListsWithOverrides(), isOwnerSession()]);
  return <PricesClient lists={lists} canEdit={canEdit} />;
}
