import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { PRICE_LISTS, findListByToken, isSimple } from "@/app/(content)/prices/priceLists";
import { PriceListView, SimpleListView } from "@/app/(content)/prices/priceViews";
import { SUPPLIERS_LIST_ID } from "@/lib/supplierPriceOverrides";
import { getPriceListsWithOverrides, isOwnerSession } from "@/lib/supplierPriceOverrides.server";

/**
 * Public, login-free view of ONE price list, reached only by its unguessable share token.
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
  const title = list ? `מחירון ${list.tab ?? list.title} – דיפ סיאם אילת` : "מחירון – דיפ סיאם אילת";
  const description = list ? `מחירון ${list.tab ?? ""} של דיפ סיאם באילת${list.title ? `: ${list.title}` : ""}. המחירים המעודכנים מוצגים בעמוד.` : undefined;
  return {
    title: { absolute: title },
    description,
    robots: { index: false, follow: false },
    openGraph: { title, description, locale: "he_IL" },
  };
}

export default async function SharedPriceListPage({ params }: { params: { token: string } }) {
  const staticList = findListByToken(params.token);
  if (!staticList) notFound();
  const [lists, canEdit] = await Promise.all([getPriceListsWithOverrides(), isOwnerSession().catch(() => false)]);
  // the suppliers list is owner-only: anyone else (guest, agent, other staff) gets a 404 with no price data
  if (staticList.id === SUPPLIERS_LIST_ID && !canEdit) notFound();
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
          <SimpleListView list={list} color={color} shareToken={list.shareToken} canEdit={canEdit} />
        ) : (
          <PriceListView list={list} shareToken={list.shareToken} canEdit={canEdit} />
        )}
        <p className="pt-2 text-center text-xs font-semibold text-[#94A3B8]">Deep Siam · אילת</p>
      </div>
    </div>
  );
}
