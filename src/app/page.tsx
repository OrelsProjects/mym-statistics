import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { CATALOG_SHARE_TOKEN } from "@/app/(content)/sochnim/catalog";

const AGENTS = `/c/${CATALOG_SHARE_TOKEN}`;

export const metadata: Metadata = {
  title: { absolute: "אתר סוכנים | הסוכנים" },
  robots: { index: false, follow: false },
};

/**
 * Typing 0542444505.com (or www) lands directly on the agents' catalog.
 * Deep Siam is not on this entry; its own /c/<token> link still works.
 */
export default function Home() {
  redirect(AGENTS);
}
