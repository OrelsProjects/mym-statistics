import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { allShareTokens, getProductByToken } from "@/app/(content)/sochnim/catalog";
import { ProductDetail } from "@/app/(content)/sochnim/views";

/**
 * Public, login-free page for ONE product, reached only by its unguessable share token.
 * Covers sochnim.net products and the merged deeptours.co.il products (old deeptours links keep working).
 * No site navigation and no links into the rest of the app.
 */
export const dynamicParams = false;

export function generateStaticParams() {
  return allShareTokens().map(token => ({ token }));
}

export function generateMetadata({ params }: { params: { token: string } }): Metadata {
  const p = getProductByToken(params.token);
  const title = p ? `${p.name} | הסוכנים` : "הסוכנים";
  return {
    title: { absolute: title },
    description: p?.short,
    robots: { index: false, follow: false },
    openGraph: { title, description: p?.short, images: p?.thumb ? [p.thumb] : undefined },
  };
}

export default function SharedProductPage({ params }: { params: { token: string } }) {
  const p = getProductByToken(params.token);
  if (!p) notFound();
  return (
    <div className="min-h-[100dvh] bg-[#F8FAFC]" dir="rtl">
      <div className="mx-auto flex w-full max-w-3xl flex-col gap-4 px-3 pb-12 pt-3 font-heebo">
        <div className="flex items-center justify-center gap-2 pt-1">
          <img src="/sochnim/logo.svg" alt="הסוכנים" className="h-9 w-9" />
          <span className="text-lg font-black text-[#0F172A]">הסוכנים</span>
        </div>
        <ProductDetail p={p} standalone />
      </div>
    </div>
  );
}
