import type { Metadata } from "next";
import Link from "next/link";
import { catalogOgImage } from "@/lib/defaultOg";

const TITLE = "העמוד לא נמצא | אטרקציות באילת";
const DESCRIPTION = "העמוד המבוקש לא נמצא באטרקציות באילת. אפשר לחזור לקטלוג האטרקציות ולבחור פעילות.";

export const metadata: Metadata = {
  applicationName: "אטרקציות באילת",
  title: { absolute: TITLE },
  description: DESCRIPTION,
  robots: { index: false, follow: true },
  openGraph: {
    title: { absolute: TITLE },
    description: DESCRIPTION,
    siteName: "אטרקציות באילת",
    locale: "he_IL",
    type: "website",
    images: [catalogOgImage],
  },
  twitter: {
    card: "summary_large_image",
    title: { absolute: TITLE },
    description: DESCRIPTION,
    images: [catalogOgImage],
  },
};

export default function AttractionsNotFound() {
  return (
    <main className="mx-auto flex min-h-[60dvh] w-full max-w-3xl flex-col items-center justify-center gap-3 px-4 text-center font-heebo" dir="rtl" lang="he">
      <h1 className="text-2xl font-black text-[#7c2d12]">העמוד לא נמצא</h1>
      <p className="text-sm font-semibold text-[#64748B]">הכתובת הזו לא קיימת באטרקציות באילת.</p>
      <Link href="/eilat-attractions" className="font-extrabold text-[#c2410c] underline">חזרה לאטרקציות באילת</Link>
    </main>
  );
}
