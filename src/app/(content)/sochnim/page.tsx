"use client";

import React from "react";
import { Hammer } from "lucide-react";

/** Placeholder for the agents site (sochnim.net); its content will be copied here in the next phases. */
export default function SochnimPage() {
  return (
    <div className="mx-auto flex w-full max-w-3xl flex-col gap-4 pb-10 font-heebo" dir="rtl">
      <header className="rgb-ring rounded-[1.75rem]">
        <div className="relative overflow-hidden rounded-[1.75rem] bg-[#070B1A] px-5 pb-6 pt-5 text-white">
          <div className="pointer-events-none absolute -left-16 -top-20 h-52 w-52 rounded-full bg-[#FF1744] opacity-25 blur-3xl" />
          <div className="pointer-events-none absolute bottom-[-5rem] right-0 h-52 w-52 rounded-full bg-[#2979FF] opacity-30 blur-3xl" />
          <p className="relative text-xs font-bold tracking-[0.25em] text-white/60">Deep Siam</p>
          <h1 className="rgb-text relative mt-1 text-[1.9rem] font-black leading-tight md:text-4xl">אתר סוכנים</h1>
          <p className="relative mt-1 text-sm font-semibold text-white/70" dir="ltr">sochnim.net</p>
        </div>
      </header>

      <section className="flex flex-col items-center gap-4 rounded-[1.5rem] bg-white px-6 py-10 text-center shadow-[0_8px_30px_rgba(15,23,42,0.08)] ring-1 ring-[#E2E8F0]">
        <img src="/sochnim/logo.svg" alt="הסוכנים" className="h-24 w-24 drop-shadow-[0_8px_20px_rgba(249,92,25,0.35)]" />
        <h2 className="text-2xl font-black text-[#0F172A]">הסוכנים</h2>
        <span className="rgb-bg flex items-center gap-2 rounded-full px-4 py-1.5 text-sm font-extrabold text-white shadow-[0_0_18px_rgba(101,31,255,0.4)]">
          <Hammer className="h-4 w-4" /> בבנייה
        </span>
        <p className="max-w-xs text-sm font-medium leading-relaxed text-[#64748B]">התוכן של אתר הסוכנים יועבר לכאן בקרוב.</p>
      </section>
    </div>
  );
}
