import type { Metadata } from "next";
import Link from "next/link";
import { ChevronLeft } from "lucide-react";
import {
  HOME_BANNERS,
  HOME_CANONICAL,
  HOME_DESCRIPTION,
  HOME_H1,
  HOME_LEAD,
  HOME_OG_IMAGE,
  HOME_TITLE,
  homeJsonLd,
  type HomeEntryBanner,
  type HomePhotoBanner,
} from "@/lib/homeLanding";

export const metadata: Metadata = {
  title: { absolute: HOME_TITLE },
  description: HOME_DESCRIPTION,
  robots: { index: true, follow: true },
  alternates: { canonical: HOME_CANONICAL },
  openGraph: {
    type: "website",
    url: HOME_CANONICAL,
    siteName: "054 אילת",
    locale: "he_IL",
    title: { absolute: HOME_TITLE },
    description: HOME_DESCRIPTION,
    images: [{ url: HOME_OG_IMAGE, alt: "054 אילת — ים ומדבר" }],
  },
  twitter: {
    card: "summary_large_image",
    title: { absolute: HOME_TITLE },
    description: HOME_DESCRIPTION,
    images: [HOME_OG_IMAGE],
  },
};

function PhotoBanner({ banner, priority }: { banner: HomePhotoBanner; priority?: boolean }) {
  return (
    <Link
      href={banner.href}
      data-testid="home-banner"
      className="relative block overflow-hidden rounded-[1.25rem] bg-white shadow-[0_6px_22px_rgba(15,23,42,0.12)] ring-1 ring-[#E2E8F0]"
    >
      <span className="rgb-bar absolute inset-x-0 top-0 z-10 h-1" />
      <img
        src={banner.image}
        alt=""
        width={1200}
        height={750}
        decoding="async"
        fetchPriority={priority ? "high" : "auto"}
        loading={priority ? "eager" : "lazy"}
        className="block aspect-[16/10] w-full object-cover"
      />
      <span className="block px-3.5 py-2.5 text-lg font-black leading-tight text-[#0F172A]">{banner.title}</span>
    </Link>
  );
}

function EntryBanner({ banner }: { banner: HomeEntryBanner }) {
  const login = banner.tone === "login";
  return (
    <Link
      href={banner.href}
      data-testid="home-banner"
      className={`flex min-h-[4.75rem] items-center justify-between gap-3 rounded-[1.25rem] px-4 shadow-[0_6px_22px_rgba(15,23,42,0.12)] ring-1 active:scale-[0.99] ${
        login ? "bg-[#06142A] text-white ring-[#06142A]" : "bg-white text-[#0F172A] ring-[#E2E8F0]"
      }`}
    >
      <span className="text-xl font-black leading-tight">{banner.title}</span>
      <ChevronLeft className={`h-6 w-6 shrink-0 ${login ? "text-white/80" : "text-[#F15F22]"}`} aria-hidden />
    </Link>
  );
}

/** Public front door. No redirect: every visitor gets this page. */
export default function Home() {
  return (
    <main className="min-h-[100dvh] bg-[#F8FAFC] font-heebo" dir="rtl">
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(homeJsonLd()).replace(/</g, "\\u003c") }} />
      <div className="mx-auto flex w-full max-w-3xl flex-col gap-3 px-3 pb-[max(2.5rem,env(safe-area-inset-bottom))] pt-3">
        <header className="flex flex-col items-center px-2 pb-1 pt-2 text-center">
          <img
            src="/logo-054.png"
            alt="0542444505.com"
            width={949}
            height={384}
            decoding="async"
            className="h-11 w-auto max-w-full object-contain sm:h-12 md:h-14"
          />
          <h1 className="mt-3 text-[1.85rem] font-black leading-tight text-[#0F172A]">{HOME_H1}</h1>
          <p className="mt-1 text-sm font-semibold leading-relaxed text-[#64748B]">{HOME_LEAD}</p>
        </header>
        {HOME_BANNERS.map((banner, i) =>
          banner.kind === "photo" ? (
            <PhotoBanner key={banner.href} banner={banner} priority={i === 0} />
          ) : (
            <EntryBanner key={banner.href} banner={banner} />
          ),
        )}
      </div>
    </main>
  );
}
