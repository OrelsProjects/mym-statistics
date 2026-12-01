import type { Metadata } from "next";
import { notFound } from "next/navigation";
import * as soch from "@/app/(content)/sochnim/catalog";
import * as ds from "@/app/(content)/deepsiam/catalog";
import { ProductDetail } from "@/app/(content)/sochnim/views";
import { ProductDetail as DsProductDetail } from "@/app/(content)/deepsiam/views";

/**
 * Public, login-free page for ONE product, reached only by its unguessable share token.
 * Covers sochnim.net products (incl. the merged deeptours.co.il ones) and deepsiam.co.il products.
 * No site navigation and no links into the rest of the app.
 */
// sochnim tokens are pre-rendered; Deep Siam tokens (~1,500) render on first visit, unknown tokens 404.
export const dynamicParams = true;
export const revalidate = false;

export function generateStaticParams() {
  return soch.allShareTokens().map(token => ({ token }));
}

function find(token: string) {
  const s = soch.getProductByToken(token);
  if (s) return { kind: "sochnim" as const, p: s };
  const d = ds.getProductByToken(token);
  if (d) return { kind: "deepsiam" as const, p: d };
  return null;
}

export function generateMetadata({ params }: { params: { token: string } }): Metadata {
  const f = find(params.token);
  const brand = f?.kind === "deepsiam" ? "דיפ סיאם" : "הסוכנים";
  const title = f ? `${f.p.name} | ${brand}` : brand;
  return {
    title: { absolute: title },
    description: f?.p.short,
    robots: { index: false, follow: false },
    openGraph: { title, description: f?.p.short, images: f?.p.thumb ? [f.p.thumb] : undefined },
  };
}

export default function SharedProductPage({ params }: { params: { token: string } }) {
  const f = find(params.token);
  if (!f) notFound();
  return (
    <div className="min-h-[100dvh] bg-[#F8FAFC]" dir="rtl">
      <div className="mx-auto flex w-full max-w-3xl flex-col gap-4 px-3 pb-12 pt-3 font-heebo">
        {f.kind === "deepsiam" ? (
          <>
            <div className="flex items-center justify-center pt-1">
              <img src="/deepsiam/logo.svg" alt="מועדון צלילה דיפ סיאם" className="h-10 w-auto" />
            </div>
            <DsProductDetail p={f.p} standalone />
          </>
        ) : (
          <>
            <div className="flex items-center justify-center gap-2 pt-1">
              <img src="/sochnim/logo.svg" alt="הסוכנים" className="h-9 w-9" />
              <span className="text-lg font-black text-[#0F172A]">הסוכנים</span>
            </div>
            <ProductDetail p={f.p} standalone />
          </>
        )}
      </div>
    </div>
  );
}
