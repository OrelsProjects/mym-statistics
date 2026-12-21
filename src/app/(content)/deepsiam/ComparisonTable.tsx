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
      <td className={`px-1 py-2 text-center ${bg}`}>
        <span className="inline-flex h-6 w-6 items-center justify-center rounded-full bg-[#DCFCE7] text-sm font-black text-[#15803D]" aria-label="כן">✓</span>
      </td>
    );
  }
  if (value === "no") {
    return (
      <td className={`px-1 py-2 text-center ${bg}`}>
        <span className="inline-flex h-6 w-6 items-center justify-center rounded-full bg-[#FEE2E2] text-sm font-black text-[#B91C1C]" aria-label="לא">✕</span>
      </td>
    );
  }
  return (
    <td className={`px-1 py-2 text-center text-base font-black tabular-nums text-[#0F172A] ${bg}`} dir="ltr">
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
        className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full text-[#0284C7] outline-none ring-[#00B2DD] focus-visible:ring-2"
      >
        <span className="flex h-4 w-4 items-center justify-center rounded-full bg-[#E0F2FE] text-[0.65rem] font-black" aria-hidden>i</span>
      </button>
      {open && (
        <div
          id={id}
          role="dialog"
          aria-label={`הסבר: ${label}`}
          className="fixed inset-x-3 bottom-3 z-[70] max-h-[70vh] overflow-y-auto rounded-2xl bg-white p-4 text-right text-sm font-semibold leading-relaxed text-[#334155] shadow-2xl ring-1 ring-[#E2E8F0] max-md:[.app-shell_&]:bottom-[calc(3.5rem+0.75rem+env(safe-area-inset-bottom))] sm:inset-x-auto sm:left-1/2 sm:w-[32rem] sm:-translate-x-1/2"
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
    <section aria-label={table.title} className="min-w-0 max-w-full rounded-[1.25rem] bg-white shadow-[0_6px_16px_rgba(10,100,130,0.06)] ring-1 ring-[rgba(8,132,168,0.28)]" data-testid="package-comparison">
      <h2 className="px-3 pt-4 text-lg font-black text-[#0F172A]">{table.title}</h2>
      <div className="min-w-0 max-w-full px-1 pb-3">
        <table className="w-full table-fixed border-collapse text-[0.8rem] leading-tight">
          <colgroup>
            <col className="w-[46%]" />
            <col className="w-[27%]" />
            <col className="w-[27%]" />
          </colgroup>
          <thead>
            <tr className="text-[0.7rem] font-black leading-tight text-[#64748B]">
              <th className="bg-white px-1 py-2 text-right">{table.headers[0]}</th>
              <th className="bg-[#FFF7ED] px-1 py-2 text-center text-[#C2410C]">{table.headers[2]}</th>
              <th className="bg-white px-1 py-2 text-center">
                <Link href={savings} className="text-[#0369A1] underline decoration-[#BAE6FD] underline-offset-2">{table.headers[3]}</Link>
              </th>
            </tr>
          </thead>
          <tbody>
            {table.rows.map(row => (
              <tr key={row.label} className="border-t border-[#F1F5F9]">
                <th className="bg-white px-1 py-1.5 text-right font-extrabold text-[#0F172A]">
                  <span className="flex items-center gap-0.5">
                    {row.label !== "קורס הצלילה" && <InfoTip label={row.label} note={row.note} />}
                    <span className="min-w-0 flex-1 [overflow-wrap:anywhere]">{row.label}</span>
                  </span>
                </th>
                <MarkCell value={row.gold} gold />
                <MarkCell value={row.savings} />
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </section>
  );
}
