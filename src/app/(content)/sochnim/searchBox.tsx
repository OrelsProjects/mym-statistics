"use client";

import React, { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { FileText, Search, Sparkles, X } from "lucide-react";
import PackageBuilder, { hasStoredPackage } from "./packageBuilder";
import type { PackageItem } from "./packageData";
import type { SearchItem } from "./catalog";
import { ShareButton } from "../prices/priceViews";
import { AgentProductPrice, seesAgentPrices, useAgentPrices } from "@/components/agent/AgentProductPrice";
import { DiscountWhoLink } from "../deepsiam/DiscountWhoLink";

// ignore geresh/quote variants so "ג'יפים", "ג׳יפים" and "גיפים" all match
const norm = (t: string) => t.toLowerCase().replace(/['"`׳״’‘”“]/g, "");

export default function SearchBox({
  items,
  base,
  root = "/sochnim",
  packageItems,
  shareToken,
  shareTitle,
  shareTone,
}: {
  items: (SearchItem & { discount?: number | null })[];
  base?: string;
  root?: string;
  packageItems?: PackageItem[];
  shareToken?: string;
  shareTitle?: string;
  shareTone?: "sea" | "sand";
}) {
  const [q, setQ] = useState("");
  const [tab, setTab] = useState<"search" | "package">("search");
  const [opened, setOpened] = useState(false);
  // "הצעות מחיר" (/quotes): shown only to signed-in agents / the owner, next to "הרכיבו חבילה"
  const showQuotes = seesAgentPrices(useAgentPrices()) && !!packageItems;
  useEffect(() => {
    if (packageItems && hasStoredPackage()) {
      setTab("package");
      setOpened(true);
    }
  }, [packageItems]);
  const query = norm(q.trim());
  const found = useMemo(
    () =>
      query
        ? items
            .filter(i => norm(`${i.name} ${i.short} ${i.cat}`).includes(query))
            .slice(0, 30)
        : [],
    [items, query],
  );
  return (
    <div className="flex flex-col gap-4" role="tablist" aria-label="חיפוש או הרכבת חבילה">
      {(packageItems || shareToken) && (
        <div className="flex w-full flex-wrap items-center justify-between gap-2">
          {packageItems && (
            <button
              type="button"
              role="tab"
              aria-selected={tab === "package"}
              onClick={() => {
                setTab(tab === "package" ? "search" : "package");
                setOpened(true);
              }}
              className="flex min-h-11 shrink-0 items-center gap-2 rounded-full px-4 py-2.5 text-[15px] font-black leading-none text-white transition active:scale-95"
              style={{
                background: "#c2410c",
                boxShadow: tab === "package" ? "0 6px 16px rgba(194, 65, 12, 0.4)" : "0 6px 16px rgba(194, 65, 12, 0.28)",
              }}
            >
              <Sparkles className="h-5 w-5 shrink-0" />
              <span className="whitespace-nowrap">הרכיבו חבילה</span>
            </button>
          )}
          {showQuotes && (
            <Link
              href="/quotes"
              data-testid="quotes-entry"
              className="order-3 flex min-h-11 shrink-0 items-center gap-1.5 rounded-full bg-white px-3.5 py-2.5 sm:order-2 sm:me-auto text-[15px] font-black leading-none text-[#C2410C] shadow-sm ring-1 ring-[#FED7AA] transition active:scale-95"
            >
              <FileText className="h-5 w-5 shrink-0" />
              <span className="whitespace-nowrap">הצעות מחיר</span>
            </Link>
          )}
          {/* phone: keep "הרכיבו חבילה" + "שיתוף האתר" on the first row; "הצעות מחיר" wraps below. sm+: package · quotes · share */}
          {shareToken && (showQuotes ? <span className="order-2 sm:order-3"><ShareButton token={shareToken} title={shareTitle ?? "אתר סוכנים"} sharePath="/eilat-attractions" label="שיתוף האתר" tone={shareTone} className="h-11 px-4 py-0 text-[15px]" /></span> : <ShareButton token={shareToken} title={shareTitle ?? "אתר סוכנים"} sharePath="/eilat-attractions" label="שיתוף האתר" tone={shareTone} className="h-11 px-4 py-0 text-[15px]" />)}
        </div>
      )}
      <label
        role="tab"
        aria-selected={tab === "search"}
        className={`flex min-w-0 items-center gap-2 rounded-2xl bg-white px-3 py-2.5 shadow-sm ring-1 focus-within:ring-2 ${shareTone === "sea" ? "focus-within:ring-[#0b7d99]" : "focus-within:ring-[#c2410c]"} ${tab === "search" ? shareTone === "sand" ? "ring-[rgba(194,90,20,0.28)]" : "ring-[#E2E8F0]" : "opacity-70 ring-[#E2E8F0]"}`}
      >
        <Search className="h-5 w-5 shrink-0 text-[#94A3B8]" />
        <input
          value={q}
          onChange={e => setQ(e.target.value)}
          onFocus={() => setTab("search")}
          placeholder="חיפוש בכל הקטלוג"
          className="min-w-0 flex-1 bg-transparent text-base font-semibold text-[#0F172A] outline-none placeholder:text-[#94A3B8]"
        />
        {q && (
          <button
            onClick={() => setQ("")}
            aria-label="ניקוי חיפוש"
            className="rounded-full p-1 text-[#64748B]"
          >
            <X className="h-4 w-4" />
          </button>
        )}
      </label>
      {packageItems && opened && (
        <div hidden={tab !== "package"}>
          <PackageBuilder items={packageItems} />
        </div>
      )}
      {tab === "search" && query && (
        <div className="flex flex-col gap-2">
          <p className="px-1 text-sm font-semibold text-[#64748B]">
            {found.length ? `נמצאו ${found.length} מוצרים` : "לא נמצאו מוצרים"}
          </p>
          {found.map(i => (
            <Link
              key={i.id}
              href={
                base && i.path.startsWith(root)
                  ? base + i.path.slice(root.length)
                  : i.path
              }
              className={`flex items-center gap-3 rounded-2xl bg-white p-2.5 shadow-sm ring-1 ${shareTone === "sand" ? "ring-[rgba(194,90,20,0.28)]" : "ring-[#E2E8F0]"}`}
            >
              {i.thumb ? (
                <img
                  src={i.thumb}
                  alt=""
                  loading="lazy"
                  className="h-14 w-14 shrink-0 rounded-xl object-cover"
                />
              ) : (
                <span className="h-14 w-14 shrink-0 rounded-xl bg-[#F1F5F9]" />
              )}
              <span className="flex min-w-0 flex-1 flex-col">
                <span className="break-words text-sm font-extrabold text-[#0F172A]">
                  {i.name}
                </span>
                <span className="text-xs font-semibold text-[#94A3B8]">
                  {i.cat}
                </span>
              </span>
              <span className="flex shrink-0 flex-col items-end gap-0.5">
                <AgentProductPrice itemId={i.id} catalogPrice={i.price} variant="inline" />
                {i.discount != null && (
                  <span className="flex flex-wrap items-center justify-end gap-x-1 gap-y-0.5 text-[#7C3AED]" data-testid="discount-price">
                    <span className="text-[0.65rem] font-bold">זכאי הנחה</span>
                    <DiscountWhoLink />
                    <span className="text-sm font-black tabular-nums" dir="ltr">₪{i.discount.toLocaleString("en-US")}</span>
                  </span>
                )}
              </span>
            </Link>
          ))}
        </div>
      )}
    </div>
  );
}
