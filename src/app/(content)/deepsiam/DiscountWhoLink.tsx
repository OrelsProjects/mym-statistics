"use client";

import type { SyntheticEvent } from "react";
import { X } from "lucide-react";
import {
  Dialog,
  DialogClose,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";

/** Official partial list of groups eligible for the Deep Siam store discount, as given by the owner. */
export const DISCOUNT_ELIGIBLE_GROUPS = [
  "תושב אילת",
  "חבר",
  "בהצדעה",
  "ארגון המורים",
  "הסתדרות המורים",
  "שוטרים",
  "חיילים",
  "מילואים",
  "סטודנטים",
  "חיילים משוחררים",
  "סוהרים",
  'כב"א',
  "הייטקזון",
  "ביחד בשבילך",
  "עובדי מדינה",
  "מפעל הפיס",
  'מד"א',
  "מתנדבי ידידים",
] as const;

const TITLE = "זכאי הנחה (רשימה חלקית)";

/** Stops the surrounding product card / search result link from navigating. */
function stopCardNav(e: SyntheticEvent) {
  e.stopPropagation();
}

/** Small "מי זכאי?" control that opens the eligible-groups popup. Used only next to "זכאי הנחה". */
export function DiscountWhoLink() {
  return (
    <Dialog>
      <DialogTrigger asChild>
        <button
          type="button"
          data-testid="discount-who-link"
          aria-label="מי זכאי להנחה?"
          onClick={stopCardNav}
          onPointerDown={stopCardNav}
          onMouseDown={stopCardNav}
          className="relative z-10 inline-flex min-h-8 items-center justify-center rounded-full px-2 py-1 text-[0.7rem] font-extrabold leading-none text-[#7C3AED] underline decoration-[#7C3AED]/50 underline-offset-2 hover:bg-[#7C3AED]/10 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#7C3AED] before:absolute before:-inset-y-2 before:-inset-x-1"
        >
          מי זכאי?
        </button>
      </DialogTrigger>
      <DialogContent
        dir="rtl"
        data-testid="discount-who-dialog"
        className="max-h-[90vh] w-[calc(100vw-1.5rem)] max-w-[22rem] gap-3 overflow-y-auto rounded-3xl border-[#E2E8F0] p-5 shadow-2xl sm:rounded-3xl [&>button:last-child]:hidden"
      >
        <DialogClose
          aria-label="סגירה"
          className="absolute left-2 top-2 flex h-11 w-11 items-center justify-center rounded-full text-[#64748B] transition-colors hover:bg-[#F1F5F9] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#7C3AED]"
        >
          <X className="h-5 w-5" />
        </DialogClose>
        <DialogHeader className="space-y-1 pe-2 ps-12 text-right">
          <DialogTitle className="text-lg font-black leading-snug text-[#0F172A]">{TITLE}</DialogTitle>
          <DialogDescription className="sr-only">רשימת הגופים הזכאים להנחה</DialogDescription>
        </DialogHeader>
        <ul className="flex flex-wrap gap-2">
          {DISCOUNT_ELIGIBLE_GROUPS.map(name => (
            <li
              key={name}
              className="rounded-full bg-[#7C3AED]/10 px-3 py-1.5 text-sm font-bold leading-snug text-[#5B21B6]"
            >
              {name}
            </li>
          ))}
          <li className="rounded-full bg-[#F1F5F9] px-3 py-1.5 text-sm font-bold leading-snug text-[#64748B]">ועוד...</li>
        </ul>
      </DialogContent>
    </Dialog>
  );
}
