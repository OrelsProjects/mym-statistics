import React from "react";
import type { Metadata } from "next";
import { ownerOnlyBlock } from "@/lib/staffGate.server";

export const metadata: Metadata = { title: "הרשאות הודעות" };
export const dynamic = "force-dynamic";

/** Only Itzik can grant or revoke messages access. Granted admins do not get this screen. */
export default async function OwnerOnlyLayout({ children }: { children: React.ReactNode }) {
  const blocked = await ownerOnlyBlock();
  return <>{blocked ?? children}</>;
}
