import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { PRICE_LISTS, findListByToken, isSimple } from "@/app/(content)/prices/priceLists";
import { PriceListView, SimpleListView } from "@/app/(content)/prices/priceViews";
import { SUPPLIERS_LIST_ID } from "@/lib/supplierPriceOverrides";
import { priceListAccess } from "@/lib/staffGate.server";
import { AccessControls } from "@/components/agent/AgentCircle";
import { getPriceListsWithOverrides } from "@/lib/supplierPriceOverrides.server";
import { homeOgImage } from "@/lib/defaultOg";

/**
 * View of ONE price list by its unguessable share token. Access: supplier list = owner only; agent list = owner or a valid agent code; others get a locked card with no prices.
 * No site navigation, footer or links into the rest of the app.
 * Itzik's staff session (owner) gets the same tap-to-edit prices as /prices; the save APIs re-check the owner.
 */
// Fresh on every request so a saved override is visible immediately on the share link.
export const dynamic = "force-dynamic";

export function generateStaticParams() {
  return PRICE_LISTS.filter(l => l.shareToken).map(l => ({ token: l.shareToken! }));
}

export function generateMetadata({ params }: { params: { token: string } }): Metadata {
  const list = findListByToken(params.token);
  if (list?.id === SUPPLIERS_LIST_ID) return { title: "מחירון", robots: { index: false, follow: false } };
  const title = list ? `מחירון ${list.tab ?? list.title} – Deep Siam אילת` : "מחירון – Deep Siam אילת";
  const description = list ? `מחירון ${list.tab ?? ""} של Deep Siam באילת${list.title ? `: ${list.title}` : ""}. המחירים המעודכנים מוצגים בעמוד.` : undefined;
  return {
    title: { absolute: title },
    description,
    robots: { index: false, follow: false },
    openGraph: { title, description, locale: "he_IL", images: [homeOgImage] },
    twitter: { card: "summary_large_image", title, description, images: [homeOgImage] },
  };
}

export default async function SharedPriceListPage({ params }: { params: { token: string } }) {
  const staticList = findListByToken(params.token);
  if (!staticList) notFound();
  // access is decided before any price data is loaded: supplier list = owner or a listed viewer (read-only); agent list = owner or a valid agent code
  const access = await priceListAccess();
  const canEdit = access.owner;
  const canShare = access.owner || (access.agent && staticList.id !== SUPPLIERS_LIST_ID);
  if (staticList.id === SUPPLIERS_LIST_ID && !access.supplier) notFound();
  if (staticList.id !== SUPPLIERS_LIST_ID && !access.owner && !access.agent) {
    return (
      <div className="min-h-[100dvh] bg-[#F8FAFC]" dir="rtl">
        <div className="mx-auto flex w-full max-w-3xl flex-col gap-4 px-3 pb-12 pt-3 font-heebo">
          <div className="mt-10 rounded-2xl bg-white p-5 text-center shadow-sm ring-1 ring-[#E2E8F0]" data-testid="pricelist-locked">
            <p className="text-lg font-black text-[#0F172A]">המחירון הזה פתוח לסוכנים בלבד</p>
            <p className="mt-1 text-sm font-semibold text-[#64748B]">הזינו את קוד הסוכן שלכם כדי לראות אותו.</p>
          </div>
          <AccessControls />
        </div>
      </div>
    );
  }
  const lists = await getPriceListsWithOverrides();
  const list = lists.find(l => l.shareToken === params.token) ?? staticList;
  const color = list.color ?? "#00C2FF";

  return (
    <div className="min-h-[100dvh] bg-[#F8FAFC]" dir="rtl">
      <div className="mx-auto flex w-full max-w-3xl flex-col gap-4 px-3 pb-12 pt-3 font-heebo">
        <header className="rgb-ring rounded-[1.75rem]">
          <div className="relative overflow-hidden rounded-[1.75rem] bg-[#070B1A] px-5 pb-5 pt-5 text-white">
            <div className="pointer-events-none absolute -left-16 -top-20 h-52 w-52 rounded-full bg-[#FF1744] opacity-25 blur-3xl" />
            <div className="pointer-events-none absolute bottom-[-5rem] right-0 h-52 w-52 rounded-full bg-[#2979FF] opacity-30 blur-3xl" />
            <p className="relative text-xs font-bold tracking-[0.25em] text-white/60">Deep Siam</p>
            <h1 className="rgb-text relative mt-1 text-[1.9rem] font-black leading-tight md:text-4xl">מחירון {list.tab}</h1>
          </div>
        </header>
        {isSimple(list) ? (
          <SimpleListView list={list} color={color} shareToken={canShare ? list.shareToken : undefined} canEdit={canEdit} />
        ) : (
          <PriceListView list={list} shareToken={canShare ? list.shareToken : undefined} canEdit={canEdit} />
        )}
        <p className="pt-2 text-center text-xs font-semibold text-[#94A3B8]">Deep Siam · אילת</p>
      </div>
    </div>
  );
}
