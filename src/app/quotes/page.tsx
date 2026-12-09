import React, { Suspense } from "react";
import Link from "next/link";
import type { Metadata } from "next";
import { visiblePackageItems } from "@/lib/removedCatalogItems.server";
import { quoteActor } from "@/app/api/agent-quotes/store";
import { CATALOG_SHARE_TOKEN } from "@/app/(content)/sochnim/catalog";
import { PRODUCTS as deepSiamProducts } from "@/app/(content)/deepsiam/catalog";
import { GOLD_PACKAGE_ID } from "./quoteExport";
import type { CatalogPick } from "./QuoteBuilder";
import QuotesScreen from "./QuotesScreen";
import type { QuoteParty } from "./quoteExport";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "הצעות מחיר", robots: { index: false, follow: false } };

const CATALOG = `/c/${CATALOG_SHARE_TOKEN}`;

/**
 * "הצעות מחיר": the agents' quote builder. Open to the same people who see agent prices on the catalog:
 * a signed-in travel agent (agent-code session or Google linked to a code) or staff (saved under the staff email). Everyone else gets a sign-in prompt.
 * Catalog names are embedded. Agent prices come from /api/agent/prices and are the only prices shown.
 */
export default async function QuotesPage() {
  const actor = await quoteActor().catch(() => null);
  if (!actor) {
    return (
      <div className="min-h-[100dvh] bg-[#F8FAFC] font-heebo" dir="rtl">
        <div className="mx-auto flex max-w-md flex-col items-center gap-3 px-4 pt-16 text-center" data-testid="quotes-locked">
          <h1 className="text-2xl font-black text-[#0F172A]">הצעות מחיר</h1>
          <p className="text-base font-semibold text-[#475569]">המסך הזה פתוח לסוכנים ולצוות. היכנסו עם קוד הסוכן או עם חשבון הגוגל של הצוות.</p>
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
  const gold = deepSiamProducts.find(p => p.id === GOLD_PACKAGE_ID);
  if (gold && !items.some(i => i.id === gold.id)) {
    items.push({ id: gold.id, name: gold.name, short: gold.short, cat: "קורסי צלילה", thumb: gold.thumb, amount: null, level: null, href: gold.path });
  }
  const me: QuoteParty = { name: actor.name, phone: actor.phone, email: actor.email };
  return (
    <Suspense fallback={<div className="min-h-[100dvh] bg-[#F8FAFC]" />}>
      <QuotesScreen items={items} me={me} catalogHref={CATALOG} />
    </Suspense>
  );
}
