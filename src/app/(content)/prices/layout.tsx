import React from "react";
import { requireStaffPage } from "@/lib/staffGate.server";

export const dynamic = "force-dynamic";

/** Price lists (incl. the suppliers and agents lists) are staff screens: guests and agents get no HTML, not even hidden. */
export default async function PricesLayout({ children }: { children: React.ReactNode }) {
  await requireStaffPage("/login");
  return <>{children}</>;
}
