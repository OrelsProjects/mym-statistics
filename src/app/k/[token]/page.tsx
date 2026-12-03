import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { AgentCircleRow } from "@/components/agent/AgentCircle";
import { applyConsumerPrices } from "@/lib/catalogPrices/server";
import { MessageCircle, Send } from "lucide-react";
import { CATALOG_SHARE_TOKEN } from "@/app/(content)/sochnim/catalog";
import { packageItems } from "@/app/(content)/sochnim/packageItems";
import {
  decodePackageToken,
  fmtShekel,
  quoteText,
  quoteUrl,
  summaryText,
  totalOf,
} from "@/app/(content)/sochnim/packageData";

/**
 * Public, login-free page for ONE package built with "הרכיבו חבילה", reached only by its unguessable link
 * (/k/<random nonce>.<people>.<product keys>). Public catalog data only; no agent prices, no site navigation.
 */
export const dynamic = "force-dynamic";

const find = (token: string) =>
  decodePackageToken(decodeURIComponent(token), packageItems());

export function generateMetadata({
  params,
}: {
  params: { token: string };
}): Metadata {
  const f = find(params.token);
  const title = f
    ? `חבילה באילת: ${f.items.length} פריטים | הסוכנים`
    : "הסוכנים";
  return {
    title: { absolute: title },
    description: f?.items
      .map(i => i.name)
      .slice(0, 4)
      .join(" · "),
    robots: { index: false, follow: false },
    openGraph: {
      title,
      description: f?.items
        .map(i => i.name)
        .slice(0, 4)
        .join(" · "),
      images: f?.items.find(i => i.thumb)?.thumb
        ? [f.items.find(i => i.thumb)!.thumb!]
        : undefined,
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
  const f = find(params.token);
  if (!f) notFound();
  const clip = (v?: string) => (typeof v === "string" ? v.slice(0, 40) : null);
  const dates = clip(searchParams.d);
  const days = clip(searchParams.y);
  const hours = clip(searchParams.h);
  const group = clip(searchParams.g);
  const tier = clip(searchParams.t);
  const t = totalOf(f.items);
  const text = summaryText(f.items, { people: f.people, dates, days, hours });
  return (
    <div className="min-h-[100dvh] bg-[#F8FAFC]" dir="rtl">
      <div className="mx-auto flex w-full max-w-3xl flex-col gap-3 px-3 pb-12 pt-3 font-heebo">
        <AgentCircleRow />
        <div className="flex items-center justify-center gap-2 pt-1">
          <img src="/sochnim/logo.svg" alt="הסוכנים" className="h-9 w-9" />
          <span className="text-lg font-black text-[#0F172A]">
            החבילה שלכם באילת
          </span>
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
        {f.items.map(i => (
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
                {i.name}
              </span>
              <span className="text-xs font-semibold text-[#94A3B8]">
                {i.cat}
              </span>
              {i.price ? (
                <span
                  className="text-lg font-black tabular-nums text-[#0F172A]"
                  dir="ltr"
                  style={{ textAlign: "right" }}
                >
                  {i.price.replace(/\.00$/, "")}
                </span>
              ) : (
                <span className="text-sm font-bold text-[#64748B]">
                  {i.level ?? "מחיר לפי פנייה"}
                </span>
              )}
            </span>
          </a>
        ))}
        <div className="rounded-2xl bg-[#070B1A] p-4 text-white">
          <div className="flex items-baseline justify-between">
            <span className="text-sm font-bold text-white/70">
              סה״כ ({f.items.length} פריטים)
            </span>
            <span className="text-2xl font-black tabular-nums" dir="ltr">
              {fmtShekel(t.sum)}
            </span>
          </div>
          {t.unpriced > 0 && (
            <p className="mt-1 text-xs font-semibold text-white/60">
              {t.unpriced} פריטים ללא מחיר קבוע, המחיר בהצעה אישית.
            </p>
          )}
          <p className="mt-1 text-xs font-semibold text-white/50">
            המחירים כפי שמופיעים בעמוד כל מוצר (לאדם, ליחידה או לקבוצה, לפי
            הפירוט שבו). מוצרים ללא מחיר קבוע לא נכללים בסכום.
          </p>
        </div>
        <a
          href={quoteUrl(quoteText(f.items, { group, tier, people: f.people, dates, days, hours }))}
          className="flex items-center justify-center gap-2 rounded-full px-4 py-3.5 text-base font-black text-white shadow-[0_8px_22px_rgba(37,211,102,0.45)]"
          style={{ background: "linear-gradient(135deg, #25D366 0%, #128C7E 100%)" }}
        >
          <Send className="h-5 w-5" /> בקשת הצעת מחיר בוואטסאפ
        </a>
        <a
          href={`https://wa.me/?text=${encodeURIComponent(text)}`}
          className="flex items-center justify-center gap-2 rounded-full bg-[#25D366] px-4 py-3 text-base font-extrabold text-white"
        >
          <MessageCircle className="h-5 w-5" /> שליחה בוואטסאפ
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
