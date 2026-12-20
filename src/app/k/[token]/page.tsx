import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { AgentCircleRow } from "@/components/agent/AgentCircle";
import { AgentPackageTotal, AgentProductPrice } from "@/components/agent/AgentProductPrice";
import { WhatsAppQuoteButton } from "@/components/agent/useAgentCode";
import { applyConsumerPrices } from "@/lib/catalogPrices/server";
import { MessageCircle, Send } from "lucide-react";
import { CATALOG_SHARE_TOKEN } from "@/app/(content)/sochnim/catalog";
import { visiblePackageItems } from "@/lib/removedCatalogItems.server";
import {
  decodePackageToken,
  quoteText,
  summaryText,
  withQty,
} from "@/app/(content)/sochnim/packageData";
import { homeOgImage, shareOgImage } from "@/lib/defaultOg";

/**
 * Public, login-free page for ONE package built with "הרכיבו חבילה", reached only by its unguessable link
 * (/k/<random nonce>.<people>.<product keys>). No site navigation. Product prices on the cached/public HTML
 * are consumer (list 1) only; a signed-in linked agent sees agent prices via a client fetch of /api/agent/prices.
 */
export const dynamic = "force-dynamic";

const find = async (token: string) =>
  decodePackageToken(decodeURIComponent(token), await visiblePackageItems());

export async function generateMetadata({
  params,
}: {
  params: { token: string };
}): Promise<Metadata> {
  const f = await find(params.token);
  const title = f
    ? `חבילה באילת: ${f.items.length} פריטים | הסוכנים`
    : "הסוכנים";
  const thumb = f?.items.find(i => i.thumb)?.thumb;
  return {
    title: { absolute: title },
    description: f ? `חבילת פעילויות באילת: ${f.items.map(i => i.name).slice(0, 4).join(" · ")}` : undefined,
    robots: { index: false, follow: false },
    openGraph: {
      title,
      description: f?.items
        .map(i => i.name)
        .slice(0, 4)
        .join(" · "),
      images: [thumb ? shareOgImage(thumb, title) : homeOgImage],
    },
    twitter: {
      card: "summary_large_image",
      title,
      description: f?.items
        .map(i => i.name)
        .slice(0, 4)
        .join(" · "),
      images: [thumb ? shareOgImage(thumb, title) : homeOgImage],
    },
  };
}

export default async function SharedPackagePage({
  params,
  searchParams,
}: {
  params: { token: string };
  searchParams: { d?: string; y?: string; h?: string; g?: string; t?: string };
}) {
  await applyConsumerPrices();
  const f = await find(params.token);
  if (!f) notFound();
  const clip = (v?: string) => (typeof v === "string" ? v.slice(0, 40) : null);
  const dates = clip(searchParams.d);
  const days = clip(searchParams.y);
  const hours = clip(searchParams.h);
  const group = clip(searchParams.g);
  const tier = clip(searchParams.t);
  const lines = withQty(f.items, f.people);
  const text = summaryText(lines, { people: f.people, dates, days, hours });
  return (
    <div className="min-h-[100dvh] bg-[#F8FAFC]" dir="rtl">
      <div className="mx-auto flex w-full max-w-3xl flex-col gap-3 px-3 pb-12 pt-3 font-heebo">
        <AgentCircleRow />
        <div className="flex min-w-0 flex-col items-center gap-1.5 pt-1">
          <img src="/images/logo-deep-tours.svg" alt="דיפ תיירות מדבר וים" width={209} height={116} decoding="async" className="h-auto w-[min(100%,13.5rem)] object-contain sm:w-[15rem]" />
          <span data-testid="site-title" className="max-w-full text-center text-[clamp(1.2rem,5vw,1.6rem)] font-black leading-tight text-[#0F172A]">אטרקציות באילת</span>
          <span className="text-base font-bold text-[#334155]">החבילה שלכם באילת</span>
        </div>
        {(f.people || dates || days || hours || group || tier) && (
          <div className="flex flex-wrap justify-center gap-2 text-sm font-bold">
            {group && (
              <span className="rounded-full bg-white px-3 py-1 text-[#334155] ring-1 ring-[#E2E8F0]">
                🧭 {group}
              </span>
            )}
            {tier && (
              <span className="rounded-full bg-white px-3 py-1 text-[#334155] ring-1 ring-[#E2E8F0]">
                🏷️ {tier}
              </span>
            )}
            {f.people && (
              <span className="rounded-full bg-white px-3 py-1 text-[#334155] ring-1 ring-[#E2E8F0]">
                👥 {f.people} אנשים
              </span>
            )}
            {dates && (
              <span className="rounded-full bg-white px-3 py-1 text-[#334155] ring-1 ring-[#E2E8F0]">
                📅 {dates}
              </span>
            )}
            {days && (
              <span className="rounded-full bg-white px-3 py-1 text-[#334155] ring-1 ring-[#E2E8F0]">
                📆 {days}
              </span>
            )}
            {hours && (
              <span className="rounded-full bg-white px-3 py-1 text-[#334155] ring-1 ring-[#E2E8F0]">
                ⏰ {hours}
              </span>
            )}
          </div>
        )}
        {lines.map(i => (
          <a
            key={i.id}
            href={`/s/${i.token}`}
            className="flex items-stretch gap-3 overflow-hidden rounded-2xl bg-white p-2.5 shadow-sm ring-1 ring-[#E2E8F0]"
          >
            {i.thumb ? (
              <img
                src={i.thumb}
                alt=""
                className="h-20 w-20 shrink-0 rounded-xl object-cover"
              />
            ) : (
              <span className="h-20 w-20 shrink-0 rounded-xl bg-[#F1F5F9]" />
            )}
            <span className="flex min-w-0 flex-1 flex-col justify-center gap-0.5">
              <span className="break-words text-base font-extrabold leading-snug text-[#0F172A]">
                {i.name}{(i.qty ?? 1) > 1 && <span className="ms-1 text-[#C2410C]">×{i.qty}</span>}
              </span>
              <span className="text-xs font-semibold text-[#94A3B8]">
                {i.cat}
              </span>
              <AgentProductPrice itemId={i.id} catalogPrice={i.price} level={i.level} fallback="מחיר לפי פנייה" variant="stack" qty={i.qty} />
            </span>
          </a>
        ))}
        <AgentPackageTotal
          items={lines}
          note={"המחירים כפי שמופיעים בעמוד כל מוצר (לאדם, ליחידה או לקבוצה, לפי הפירוט שבו). מוצרים ללא מחיר קבוע לא נכללים בסכום."}
        />
        <WhatsAppQuoteButton text={quoteText(lines, { group, tier, people: f.people, dates, days, hours })} />
        <a
          href={`https://wa.me/?text=${encodeURIComponent(text)}`}
          className="flex items-center justify-center gap-2 rounded-full bg-[#25D366] px-4 py-3 text-base font-extrabold text-white"
        >
          <MessageCircle className="h-5 w-5" /> שליחה בוואטסאפ
        </a>
        <a
          href={`/c/${CATALOG_SHARE_TOKEN}?${new URLSearchParams({ pkg: params.token, ...(dates ? { d: dates } : {}), ...(days ? { y: days } : {}), ...(hours ? { h: hours } : {}), ...(group ? { g: group } : {}), ...(tier ? { t: tier } : {}) }).toString()}`}
          data-testid="back-to-package"
          className="flex items-center justify-center rounded-full bg-white px-4 py-3 text-base font-black text-[#F95C19] ring-1 ring-[#FED7AA]"
        >
          חזרה לעריכת החבילה
        </a>
        <a
          href={`/c/${CATALOG_SHARE_TOKEN}`}
          className="text-center text-sm font-bold text-[#F95C19] underline"
        >
          לכל הקטלוג, והרכבת חבילה משלכם
        </a>
      </div>
    </div>
  );
}
