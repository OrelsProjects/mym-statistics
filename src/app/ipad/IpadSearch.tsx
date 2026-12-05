"use client";

import React, { useMemo, useState } from "react";
import Link from "next/link";
import { Search, X } from "lucide-react";
import type { SearchItem } from "@/app/(content)/sochnim/catalog";
import { AgentProductPrice } from "@/components/agent/AgentProductPrice";
import { DiscountWhoLink } from "@/app/(content)/deepsiam/DiscountWhoLink";

// ignore geresh/quote variants so "ג'יפים", "ג׳יפים" and "גיפים" all match
const norm = (t: string) => t.toLowerCase().replace(/['"`׳״’‘”“]/g, "");

/** Big, thumb-sized catalog search for the iPad version; results open as a card grid under the field. */
export default function IpadSearch({ items, base }: { items: (SearchItem & { discount?: number | null })[]; base: string }) {
  const [q, setQ] = useState("");
  const query = norm(q.trim());
  const found = useMemo(() => (query ? items.filter(i => norm(`${i.name} ${i.short} ${i.cat}`).includes(query)).slice(0, 30) : []), [items, query]);
  return (
    <div className="flex flex-col gap-3">
      <label className="flex h-16 min-w-0 items-center gap-3 rounded-2xl bg-white px-4 shadow-sm ring-1 ring-[#E2E8F0] focus-within:ring-2 focus-within:ring-[#F95C19]">
        <Search className="h-6 w-6 shrink-0 text-[#94A3B8]" />
        <input
          value={q}
          onChange={e => setQ(e.target.value)}
          placeholder="חיפוש בכל הקטלוג"
          data-testid="ipad-search"
          className="min-w-0 flex-1 bg-transparent text-xl font-semibold text-[#0F172A] outline-none placeholder:text-[#94A3B8]"
        />
        {q && (
          <button onClick={() => setQ("")} aria-label="ניקוי חיפוש" className="flex h-11 w-11 items-center justify-center rounded-full text-[#64748B]">
            <X className="h-5 w-5" />
          </button>
        )}
      </label>
      {query && (
        <div className="flex flex-col gap-3" data-testid="ipad-search-results">
          <p className="px-1 text-base font-semibold text-[#64748B]">{found.length ? `נמצאו ${found.length} מוצרים` : "לא נמצאו מוצרים"}</p>
          <div className="grid grid-cols-[repeat(auto-fill,minmax(19rem,1fr))] gap-3">
            {found.map(i => (
              <Link
                key={i.id}
                href={i.path.startsWith("/sochnim") ? base + i.path.slice("/sochnim".length) : i.path}
                className="flex min-h-[5.5rem] items-center gap-3 rounded-2xl bg-white p-3 shadow-sm ring-1 ring-[#E2E8F0]"
              >
                {i.thumb ? <img src={i.thumb} alt="" loading="lazy" className="h-16 w-16 shrink-0 rounded-xl object-cover" /> : <span className="h-16 w-16 shrink-0 rounded-xl bg-[#F1F5F9]" />}
                <span className="flex min-w-0 flex-1 flex-col">
                  <span className="break-words text-base font-extrabold leading-snug text-[#0F172A]">{i.name}</span>
                  <span className="text-sm font-semibold text-[#94A3B8]">{i.cat}</span>
                </span>
                <span className="flex shrink-0 flex-col items-end gap-0.5">
                  <AgentProductPrice itemId={i.id} catalogPrice={i.price} variant="inline" />
                  {i.discount != null && (
                    <span className="flex flex-wrap items-center justify-end gap-x-1 gap-y-0.5 text-[#7C3AED]" data-testid="discount-price">
                      <span className="text-xs font-bold">זכאי הנחה</span>
                      <DiscountWhoLink />
                      <span className="text-sm font-black tabular-nums" dir="ltr">₪{i.discount.toLocaleString("en-US")}</span>
                    </span>
                  )}
                </span>
              </Link>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
