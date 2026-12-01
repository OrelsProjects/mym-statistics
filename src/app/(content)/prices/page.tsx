"use client";

import React, { useState } from "react";
import { Tags } from "lucide-react";
import { cn } from "@/lib/utils";
import { PRICE_LISTS, isSimple, type AnyPriceList } from "./priceLists";
import { ACCENTS, PriceListView, SimpleListView } from "./priceViews";

export default function PricesPage() {
  const lists = PRICE_LISTS;
  const [active, setActive] = useState(lists[0]?.id ?? "");
  const current = lists.find(l => l.id === active) ?? lists[0];
  const color = (l: AnyPriceList) => l.color ?? ACCENTS[lists.indexOf(l) % ACCENTS.length];

  return (
    <div className="mx-auto flex w-full max-w-3xl flex-col gap-4 pb-24 font-heebo lg:pb-10" dir="rtl">
      <header className="rgb-ring rounded-[1.75rem]">
        <div className="relative overflow-hidden rounded-[1.75rem] bg-[#070B1A] px-5 pb-5 pt-5 text-white">
          <div className="pointer-events-none absolute -left-16 -top-20 h-52 w-52 rounded-full bg-[#FF1744] opacity-25 blur-3xl" />
          <div className="pointer-events-none absolute bottom-[-5rem] right-0 h-52 w-52 rounded-full bg-[#2979FF] opacity-30 blur-3xl" />
          <p className="relative text-xs font-bold tracking-[0.25em] text-white/60">Deep Siam</p>
          <h1 className="rgb-text relative mt-1 text-[1.9rem] font-black leading-tight md:text-4xl">מחירונים</h1>
          <p className="relative mt-1 text-sm font-semibold text-white/70">
            {lists.length > 1 ? `${lists.length} מחירונים` : "כל המחירונים במקום אחד"}
          </p>
        </div>
      </header>

      {lists.length === 0 || !current ? (
        <section className="flex flex-col items-center gap-3 rounded-[1.5rem] bg-white px-6 py-12 text-center shadow-[0_8px_30px_rgba(15,23,42,0.08)] ring-1 ring-[#E2E8F0]">
          <span className="rgb-bg flex h-14 w-14 items-center justify-center rounded-2xl text-white shadow-[0_0_18px_rgba(101,31,255,0.45)]">
            <Tags className="h-7 w-7" />
          </span>
          <h2 className="text-xl font-extrabold text-[#0F172A]">המחירונים יתווספו בקרוב</h2>
        </section>
      ) : (
        <>
          {lists.length > 1 && (
            <nav className="-mx-1 flex gap-2 overflow-x-auto px-1 pb-1 scrollbar-hide" aria-label="בחירת מחירון">
              {lists.map(l => {
                const c = color(l);
                const on = l.id === current.id;
                return (
                  <button
                    key={l.id}
                    onClick={() => setActive(l.id)}
                    className={cn("shrink-0 rounded-full px-4 py-2 text-sm font-extrabold transition", on ? "text-white" : "bg-white text-[#334155] ring-1 ring-[#E2E8F0]")}
                    style={on ? { background: c, boxShadow: `0 4px 14px ${c}66` } : undefined}
                  >
                    {l.tab ?? l.title}
                  </button>
                );
              })}
            </nav>
          )}
          {isSimple(current) ? <SimpleListView key={current.id} list={current} color={color(current)} shareToken={current.shareToken} /> : <PriceListView key={current.id} list={current} shareToken={current.shareToken} />}
        </>
      )}
    </div>
  );
}
