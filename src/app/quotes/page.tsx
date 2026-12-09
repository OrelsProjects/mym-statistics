import React, { Suspense } from "react";
import Link from "next/link";
import type { Metadata } from "next";
import { visiblePackageItems } from "@/lib/removedCatalogItems.server";
import { staffSession } from "@/lib/staffGate.server";
import { requireLinkedAgent } from "@/lib/agentAccount.server";
import { CATALOG_SHARE_TOKEN } from "@/app/(content)/sochnim/catalog";
import type { CatalogPick } from "./QuoteBuilder";
import QuotesScreen from "./QuotesScreen";
import type { QuoteParty } from "./quoteExport";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "הצעות מחיר", robots: { index: false, follow: false } };

const CATALOG = `/c/${CATALOG_SHARE_TOKEN}`;

/**
 * "הצעות מחיר": the agents' quote builder. Open to the same people who see agent prices on the catalog:
 * a signed-in travel agent (agent-code session or Google linked to a code) or the owner. Everyone else gets a sign-in prompt.
 * Catalog names are embedded. Agent prices come from /api/agent/prices and are the only prices shown.
 */
export default async function QuotesPage() {
  const staff = await staffSession();
  const agent = await requireLinkedAgent().catch(() => null);
  if (!staff?.owner && !agent) {
    return (
      <div className="min-h-[100dvh] bg-[#F8FAFC] font-heebo" dir="rtl">
        <div className="mx-auto flex max-w-md flex-col items-center gap-3 px-4 pt-16 text-center" data-testid="quotes-locked">
          <h1 className="text-2xl font-black text-[#0F172A]">הצעות מחיר</h1>
          <p className="text-base font-semibold text-[#475569]">המסך הזה פתוח לסוכנים בלבד. היכנסו עם קוד הסוכן או עם חשבון הגוגל המקושר אליו.</p>
          <Link href="/agent" className="rounded-xl px-5 py-3 text-base font-black text-white" style={{ background: "linear-gradient(135deg, #FF8A00 0%, #FF4D00 48%, #FF2D55 100%)" }}>
            כניסת סוכנים
          </Link>
          <Link href={CATALOG} className="text-sm font-bold text-[#C2410C]">חזרה לקטלוג</Link>
        </div>
      </div>
    );
  }
  const items: CatalogPick[] = (await visiblePackageItems()).map(i => ({
    id: i.id,
    name: i.name,
    short: i.short,
    cat: i.cat,
    thumb: i.thumb,
    amount: null,
    level: null,
    href: i.path.startsWith("/sochnim") ? CATALOG + i.path.slice("/sochnim".length) : i.path,
  }));
  const c = agent?.code;
  const me: QuoteParty = c
    ? { name: c.agentName || c.googleName || "", phone: c.agentPhone || "", email: c.agentEmail || c.googleEmail || "" }
    : { name: "איציק · דיפ סיאם", phone: "054-2444505", email: "" };
  return (
    <Suspense fallback={<div className="min-h-[100dvh] bg-[#F8FAFC]" />}>
      <QuotesScreen items={items} me={me} catalogHref={CATALOG} canSave={!!agent} />
    </Suspense>
  );
}
