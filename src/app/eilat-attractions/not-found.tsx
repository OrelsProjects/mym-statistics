import type { Metadata } from "next";
import Link from "next/link";

export const metadata: Metadata = {
  title: { absolute: "העמוד לא נמצא | אטרקציות באילת" },
  robots: { index: false, follow: true },
};

export default function AttractionsNotFound() {
  return (
    <main className="mx-auto flex min-h-[60dvh] w-full max-w-3xl flex-col items-center justify-center gap-3 px-4 text-center font-heebo" dir="rtl">
      <h1 className="text-2xl font-black text-[#7c2d12]">העמוד לא נמצא</h1>
      <p className="text-sm font-semibold text-[#64748B]">הכתובת הזו לא קיימת באטרקציות באילת.</p>
      <Link href="/eilat-attractions" className="font-extrabold text-[#c2410c] underline">חזרה לאטרקציות באילת</Link>
    </main>
  );
}
