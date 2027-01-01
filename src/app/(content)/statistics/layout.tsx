import type React from "react";
import type { Metadata } from "next";
import { requireStaffPage } from "@/lib/staffGate.server";

export const metadata: Metadata = { title: "סטטיסטיקת שיחות" };
export const dynamic = "force-dynamic";

export default async function Layout({ children }: { children: React.ReactNode }) {
  await requireStaffPage();
  return children;
}
