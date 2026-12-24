import type { Metadata } from "next";
import Link from "next/link";
import { lodgingOgImage } from "@/lib/defaultOg";
import "./lodging.css";

const TITLE = "העמוד לא נמצא | לינה באילת";
const DESCRIPTION = "העמוד המבוקש לא נמצא באתר לינה באילת. אפשר לחזור לרשימת יחידות האירוח והדירות.";

export const metadata: Metadata = {
  applicationName: "לינה באילת",
  title: { absolute: TITLE },
  description: DESCRIPTION,
  robots: { index: false, follow: true },
  openGraph: {
    title: { absolute: TITLE },
    description: DESCRIPTION,
    siteName: "לינה באילת",
    locale: "he_IL",
    type: "website",
    images: [lodgingOgImage],
  },
  twitter: {
    card: "summary_large_image",
    title: { absolute: TITLE },
    description: DESCRIPTION,
    images: [lodgingOgImage],
  },
};

export default function LodgingNotFound() {
  return (
    <main className="lodge mx-auto flex min-h-[60dvh] w-full max-w-3xl flex-col items-center justify-center gap-3 px-4 text-center" dir="rtl" lang="he">
      <h1>העמוד לא נמצא</h1>
      <p>הכתובת הזו לא קיימת באתר לינה באילת.</p>
      <Link href="/lodging" className="btn solid">חזרה ללינה באילת</Link>
    </main>
  );
}
