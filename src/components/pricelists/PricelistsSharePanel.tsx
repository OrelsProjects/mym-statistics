"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { PricelistShareButton } from "./PricelistShareButton";
import type { PricelistShareTarget } from "@/lib/pricelistShare";

export function PricelistsSharePanel({
  open,
  onOpenChange,
  owner,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  owner: boolean;
}) {
  const [items, setItems] = useState<PricelistShareTarget[] | null>(null);
  const [error, setError] = useState(false);

  useEffect(() => {
    if (!open) return;
    let cancelled = false;
    setError(false);
    fetch("/api/pricelist-share", { cache: "no-store" })
      .then(r => (r.ok ? r.json() : Promise.reject()))
      .then(d => {
        if (!cancelled) setItems(Array.isArray(d.items) ? d.items : []);
      })
      .catch(() => {
        if (!cancelled) {
          setItems([]);
          setError(true);
        }
      });
    return () => {
      cancelled = true;
    };
  }, [open]);

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent
        dir="rtl"
        data-testid="pricelists-share-panel"
        className="bottom-0 top-auto !left-3 !right-3 md:!right-[calc(5.5rem+0.25rem)] !w-auto max-w-md !translate-x-0 translate-y-0 gap-3 rounded-t-3xl rounded-b-none bg-[#F8FAFC] pb-8 pt-5 sm:bottom-auto sm:top-[50%] sm:translate-y-[-50%] sm:rounded-3xl lg:!left-1/2 lg:!right-auto lg:!w-[calc(100%-1.5rem)] lg:!translate-x-[-50%]"
        aria-describedby={undefined}
      >
        <DialogHeader>
          <DialogTitle className="pr-8 text-right text-lg font-black text-[#0b4f5e]">מחירונים</DialogTitle>
        </DialogHeader>
        <p className="text-sm font-semibold text-[#64748B]">לכל מחירון יש כפתור שיתוף נפרד. פתיחת המחירון נשארת בלחיצה על השם.</p>
        {error && <p className="text-sm font-bold text-[#DC2626]">לא הצלחתי לטעון את המחירונים.</p>}
        {items === null && !error && <p className="text-sm font-semibold text-[#64748B]">טוען מחירונים…</p>}
        <div className="flex max-h-[70dvh] flex-col gap-2 overflow-y-auto">
          {(items ?? []).map(item => (
            <div
              key={item.id}
              data-testid={`pricelist-row-${item.id}`}
              className="flex items-center gap-2 rounded-2xl bg-white px-3 py-2 ring-1 ring-[#cbeae8]"
            >
              <Link
                href={item.openHref}
                onClick={() => onOpenChange(false)}
                className="min-w-0 flex-1 truncate py-2 text-right text-[15px] font-extrabold text-[#0b4f5e]"
              >
                {item.name}
              </Link>
              <PricelistShareButton target={item} />
            </div>
          ))}
        </div>
        {owner && (
          <Link
            href="/catalog-prices"
            onClick={() => onOpenChange(false)}
            className="inline-flex min-h-11 items-center justify-center rounded-full border border-[#cbeae8] bg-[#e3f5f4] px-4 text-sm font-extrabold text-[#0b4f5e]"
          >
            עריכת מחירי קטלוג
          </Link>
        )}
      </DialogContent>
    </Dialog>
  );
}
