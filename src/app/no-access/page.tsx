"use client";

import Link from "next/link";
import { startAgentLogin } from "@/components/agent/AgentCircle";

const CATALOG = "/c/uiMqxpklD6CyuyT6Hw6FAi_4";

/** Shown when a Google account signs in at /login (or /register) and is not on the staff allowlist. */
export default function NoAccessPage() {
  return (
    <main dir="rtl" className="flex min-h-screen w-full items-center justify-center bg-[#F8FAFC] px-5 py-10">
      <div className="w-full max-w-md rounded-3xl bg-white p-6 text-center shadow-sm ring-1 ring-[#E2E8F0]">
        <div className="mx-auto mb-4 flex h-16 w-16 items-center justify-center rounded-full bg-[#FEF2F2] text-3xl" aria-hidden>
          🚫
        </div>
        <h1 className="text-2xl font-black text-[#0F172A]" data-testid="no-access-title">אין הרשאה</h1>
        <p className="mt-3 text-[15px] font-semibold leading-relaxed text-[#475569]">
          החשבון הזה לא מורשה להיכנס לאזור הצוות. הכניסה פתוחה רק למיילים שאיציק אישר.
        </p>
        <p className="mt-3 text-[15px] font-semibold leading-relaxed text-[#475569]">
          אם אתם סוכני נסיעות, היכנסו דרך <span className="font-black text-[#C2410C]">כניסת סוכן</span> בקטלוג — לא מעמוד ההתחברות של הצוות.
        </p>
        <div className="mt-6 flex flex-col gap-2.5">
          <button
            type="button"
            data-testid="no-access-agent"
            onClick={() => startAgentLogin(typeof window !== "undefined" ? `${window.location.origin}${CATALOG}` : CATALOG)}
            className="rounded-full bg-gradient-to-l from-[#F95C19] to-[#FF3D6E] px-5 py-3 text-base font-black text-white"
          >
            כניסת סוכן
          </button>
          <Link
            href={CATALOG}
            className="rounded-full bg-[#FFF7ED] px-5 py-3 text-base font-black text-[#C2410C] ring-1 ring-[#FED7AA]"
          >
            לקטלוג הסוכנים
          </Link>
          <Link href="/login" className="px-5 py-2 text-sm font-bold text-[#64748B] underline">
            חזרה להתחברות הצוות
          </Link>
        </div>
      </div>
    </main>
  );
}
