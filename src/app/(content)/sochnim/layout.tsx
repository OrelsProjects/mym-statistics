import React from "react";
import { CATALOG_SHARE_TOKEN } from "./catalog";
import { requireStaffPage } from "@/lib/staffGate.server";

export const dynamic = "force-dynamic";

/** /sochnim is the staff view of the agents' catalog. Everyone else belongs on the public catalog /c/<token>. */
export default async function SochnimStaffLayout({ children }: { children: React.ReactNode }) {
  await requireStaffPage(`/c/${CATALOG_SHARE_TOKEN}`);
  return <>{children}</>;
}
