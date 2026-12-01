import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { PRODUCTS, getProductByToken } from "@/app/(content)/sochnim/catalog";
import { ProductDetail } from "@/app/(content)/sochnim/views";
import { DT_PRODUCTS, dtProductByToken } from "@/app/(content)/deeptours/catalog";
import { DtProductDetail } from "@/app/(content)/deeptours/views";

/**
 * Public, login-free page for ONE product (sochnim or deeptours), reached only by its unguessable share token.
 * No site navigation and no links into the rest of the app.
 */
export const dynamicParams = false;

export function generateStaticParams() {
  return [...PRODUCTS.map(p => ({ token: p.shareToken })), ...DT_PRODUCTS.map(p => ({ token: p.shareToken }))];
}

export function generateMetadata({ params }: { params: { token: string } }): Metadata {
  const s = getProductByToken(params.token);
  const d = s ? undefined : dtProductByToken(params.token);
  const brand = d ? "דיפ טורס" : "הסוכנים";
  const name = s?.name ?? d?.name;
  const short = s?.short ?? d?.short;
  const thumb = s?.thumb ?? d?.thumb;
  const title = name ? `${name} | ${brand}` : brand;
  return {
    title: { absolute: title },
    description: short,
    robots: { index: false, follow: false },
    openGraph: { title, description: short, images: thumb ? [thumb] : undefined },
  };
}

export default function SharedProductPage({ params }: { params: { token: string } }) {
  const s = getProductByToken(params.token);
  const d = s ? undefined : dtProductByToken(params.token);
  if (!s && !d) notFound();
  return (
    <div className="min-h-[100dvh] bg-[#F8FAFC]" dir="rtl">
      <div className="mx-auto flex w-full max-w-3xl flex-col gap-4 px-3 pb-12 pt-3 font-heebo">
        {s ? (
          <div className="flex items-center justify-center gap-2 pt-1">
            <img src="/sochnim/logo.svg" alt="הסוכנים" className="h-9 w-9" />
            <span className="text-lg font-black text-[#0F172A]">הסוכנים</span>
          </div>
        ) : (
          <div className="flex items-center justify-center pt-1">
            <img src="/deeptours/logo.svg" alt="דיפ טורס" className="h-12 w-auto" />
          </div>
        )}
        {s ? <ProductDetail p={s} standalone /> : <DtProductDetail p={d!} standalone />}
      </div>
    </div>
  );
}
