import React from "react";
import type { Metadata } from "next";
import { ownerOnlyBlock } from "@/lib/staffGate.server";

export const metadata: Metadata = { title: "בקשות להצעת מחיר" };
export const dynamic = "force-dynamic";

/** Owner-only screen: the server refuses to render it for anyone else. */
export default async function OwnerOnlyLayout({ children }: { children: React.ReactNode }) {
  const blocked = await ownerOnlyBlock();
  return <>{blocked ?? children}</>;
}
