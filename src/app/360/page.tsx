import type { Metadata } from "next";
import Link from "next/link";

export const metadata: Metadata = {
  title: { absolute: "360 אטרקציות באילת" },
  robots: { index: false, follow: false },
};

/** Placeholder so the homepage banner does not 404. The section itself is not ready yet. */
export default function Attractions360Page() {
  return (
    <main className="min-h-[100dvh] bg-[#F8FAFC] font-heebo" dir="rtl">
      <div className="mx-auto flex w-full max-w-3xl flex-col gap-4 px-3 pb-16 pt-4">
        <img
          src="/logo-054.png"
          alt="0542444505.com"
          width={949}
          height={384}
          decoding="async"
          className="h-11 w-auto max-w-full object-contain"
        />
        <h1 className="text-[1.85rem] font-black leading-tight text-[#0F172A]">360 אטרקציות באילת</h1>
        <p className="text-base font-semibold text-[#64748B]">המדור הזה בהכנה.</p>
        <Link href="/" className="inline-flex min-h-11 w-fit items-center rounded-full bg-white px-4 text-sm font-extrabold text-[#0F172A] ring-1 ring-[#E2E8F0]">
          חזרה לדף הבית
        </Link>
      </div>
    </main>
  );
}
