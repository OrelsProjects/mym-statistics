"use client";

import React, { useEffect, useId, useRef, useState } from "react";
import Link from "next/link";
import data from "./data/ow-aa-comparison.json";

type Mark = "yes" | "no" | string;
interface Row {
  label: string;
  value: string;
  gold: Mark;
  savings: Mark;
  note: string;
}
interface Foot {
  label: string;
  gold: string;
  savings: string;
}

const table = data as {
  title: string;
  headers: [string, string, string, string];
  rows: Row[];
  foot: Foot[];
};

const SAVINGS = "/deepsiam/diving-school/basic-courses/ow-aa-basic-package";

function MarkCell({ value, gold }: { value: Mark; gold?: boolean }) {
  const bg = gold ? "bg-[#FFF7ED]" : "bg-white";
  if (value === "yes") {
    return (
      <td className={`px-2 py-3 text-center ${bg}`}>
        <span className="inline-flex h-7 w-7 items-center justify-center rounded-full bg-[#DCFCE7] text-base font-black text-[#15803D]" aria-label="כן">✓</span>
      </td>
    );
  }
  if (value === "no") {
    return (
      <td className={`px-2 py-3 text-center ${bg}`}>
        <span className="inline-flex h-7 w-7 items-center justify-center rounded-full bg-[#FEE2E2] text-base font-black text-[#B91C1C]" aria-label="לא">✕</span>
      </td>
    );
  }
  return (
    <td className={`px-2 py-3 text-center text-lg font-black tabular-nums text-[#0F172A] ${bg}`} dir="ltr">
      {value}
    </td>
  );
}

function InfoTip({ label, note }: { label: string; note: string }) {
  const reactId = useId();
  const id = `cmp-${reactId.replace(/:/g, "")}`;
  const wrap = useRef<HTMLDivElement>(null);
  const [open, setOpen] = useState(false);
  const hoverOk = useRef(false);

  useEffect(() => {
    hoverOk.current = window.matchMedia("(hover: hover) and (pointer: fine)").matches;
  }, []);

  useEffect(() => {
    if (!open) return;
    const onPointer = (e: PointerEvent) => {
      if (!wrap.current?.contains(e.target as Node)) setOpen(false);
    };
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") setOpen(false);
    };
    document.addEventListener("pointerdown", onPointer);
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("pointerdown", onPointer);
      document.removeEventListener("keydown", onKey);
    };
  }, [open]);

  return (
    <div
      ref={wrap}
      className="relative inline-flex"
      onMouseEnter={() => { if (hoverOk.current) setOpen(true); }}
      onMouseLeave={() => { if (hoverOk.current) setOpen(false); }}
    >
      <button
        type="button"
        aria-expanded={open}
        aria-controls={id}
        aria-label={`הסבר: ${label}`}
        onClick={() => setOpen(v => !v)}
        className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full text-[#0284C7] outline-none ring-[#00B2DD] focus-visible:ring-2"
      >
        <span className="flex h-5 w-5 items-center justify-center rounded-full bg-[#E0F2FE] text-[0.7rem] font-black" aria-hidden>i</span>
      </button>
      {open && (
        <div
          id={id}
          role="dialog"
          aria-label={`הסבר: ${label}`}
          className="fixed inset-x-3 bottom-3 z-50 max-h-[70vh] overflow-y-auto rounded-2xl bg-white p-4 text-right text-sm font-semibold leading-relaxed text-[#334155] shadow-2xl ring-1 ring-[#E2E8F0] sm:inset-x-auto sm:left-1/2 sm:w-[32rem] sm:-translate-x-1/2"
        >
          <div className="mb-2 flex items-start justify-between gap-2">
            <p className="text-base font-black text-[#0F172A]">{label}</p>
            <button type="button" onClick={() => setOpen(false)} className="shrink-0 rounded-full px-2 py-1 text-xs font-black text-[#64748B] ring-1 ring-[#E2E8F0]">סגור</button>
          </div>
          {note.split("\n").map((line, i) => line ? <p key={i} className="mb-2 whitespace-pre-wrap">{line}</p> : <div key={i} className="h-2" />)}
        </div>
      )}
    </div>
  );
}

/** Comparison of the gold and savings 1+2 packages, copied from the source table including its info notes. */
export function PackageComparison({ base }: { base?: string }) {
  const savings = base && SAVINGS.startsWith("/deepsiam") ? base + SAVINGS.slice("/deepsiam".length) : SAVINGS;
  return (
    <section aria-label={table.title} className="rounded-[1.5rem] bg-white shadow-[0_4px_18px_rgba(15,23,42,0.06)] ring-1 ring-[#E2E8F0]" data-testid="package-comparison">
      <h2 className="px-4 pt-4 text-lg font-black text-[#0F172A]">{table.title}</h2>
      <div className="overflow-x-auto px-2 pb-2">
        <table className="w-full min-w-[36rem] border-collapse text-sm">
          <thead>
            <tr className="text-xs font-black text-[#64748B]">
              <th className="sticky right-0 z-10 bg-white px-3 py-3 text-right">{table.headers[0]}</th>
              <th className="px-2 py-3 text-center">{table.headers[1]}</th>
              <th className="bg-[#FFF7ED] px-2 py-3 text-center text-[#C2410C]">{table.headers[2]}</th>
              <th className="px-2 py-3 text-center">
                <Link href={savings} className="text-[#0369A1] underline decoration-[#BAE6FD] underline-offset-2">{table.headers[3]}</Link>
              </th>
            </tr>
          </thead>
          <tbody>
            {table.rows.map(row => (
              <tr key={row.label} className="border-t border-[#F1F5F9]">
                <th className="sticky right-0 z-10 bg-white px-2 py-1 text-right font-extrabold text-[#0F172A]">
                  <span className="inline-flex items-center gap-0.5">
                    <InfoTip label={row.label} note={row.note} />
                    <span>{row.label}</span>
                  </span>
                </th>
                <td className="px-2 py-3 text-center font-bold text-[#94A3B8]" dir="ltr">{row.value}</td>
                <MarkCell value={row.gold} gold />
                <MarkCell value={row.savings} />
              </tr>
            ))}
          </tbody>
          <tfoot>
            {table.foot.map(row => (
              <tr key={row.label} className="border-t border-[#E2E8F0] bg-[#F8FAFC]">
                <th colSpan={2} className="sticky right-0 z-10 bg-[#F8FAFC] px-3 py-3 text-right font-black text-[#0F172A]">{row.label}</th>
                <td className="bg-[#FFF7ED] px-2 py-3 text-center text-base font-black tabular-nums text-[#0F172A]" dir="ltr">{row.gold}</td>
                <td className="px-2 py-3 text-center text-base font-black tabular-nums text-[#0F172A]" dir="ltr">{row.savings}</td>
              </tr>
            ))}
          </tfoot>
        </table>
      </div>
      <p className="px-4 pb-4 text-sm font-bold text-[#334155]">
        למידע נוסף על חבילת חיסכון <Link href={savings} className="text-[#0369A1] underline decoration-[#BAE6FD] underline-offset-2">הקליקו כאן</Link>
      </p>
    </section>
  );
}
