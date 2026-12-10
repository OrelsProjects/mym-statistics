import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { AgentCircleRow } from "@/components/agent/AgentCircle";
import { applyConsumerPrices } from "@/lib/catalogPrices/server";
import { removedItemIds } from "@/lib/removedCatalogItems.server";
import * as soch from "@/app/(content)/sochnim/catalog";
import * as ds from "@/app/(content)/deepsiam/catalog";
import { InfoView, ProductDetail } from "@/app/(content)/sochnim/views";
import { ProductDetail as DsProductDetail } from "@/app/(content)/deepsiam/views";
import { deepsiamCanonical } from "@/lib/agentsSeo";

/**
 * Public, login-free page for ONE product, reached only by its unguessable share token.
 * Covers sochnim.net products (incl. the merged deeptours.co.il ones), deeptours info/route pages, and deepsiam.co.il products.
 * No site navigation and no links into the rest of the app.
 */
// sochnim tokens are pre-rendered; Deep Siam tokens (~1,500) render on first visit, unknown tokens 404.
export const dynamicParams = true;
export const revalidate = 300;

export function generateStaticParams() {
  return soch.allShareTokens().map(token => ({ token }));
}

function find(token: string) {
  const s = soch.getProductByToken(token);
  if (s) return { kind: "sochnim" as const, p: s };
  const d = ds.getProductByToken(token);
  if (d) return { kind: "deepsiam" as const, p: d };
  const i = soch.getInfoByToken(token);
  if (i) return { kind: "info" as const, i };
  return null;
}

export function generateMetadata({ params }: { params: { token: string } }): Metadata {
  const f = find(params.token);
  const brand = f?.kind === "deepsiam" ? "Deep Siam" : "הסוכנים";
  const name = f?.kind === "info" ? f.i.title : f?.p.name;
  const seo = f?.kind === "info" ? f.i.seo : f?.p.seo;
  const title = seo?.seoTitle ?? (name ? `${name} | ${brand}` : brand);
  const description = seo?.metaDescription ?? (f?.kind === "info" ? undefined : f?.p.short);
  const image = f?.kind === "info" ? f.i.images[0] : f?.p.thumb;
  const canonical = f?.kind === "deepsiam" && f.p.path.startsWith("/deepsiam/insurance") ? deepsiamCanonical(f.p.path) : undefined;
  return {
    title: { absolute: title },
    description,
    robots: { index: false, follow: false },
    alternates: canonical ? { canonical } : undefined,
    openGraph: { title, description, images: image ? [image] : undefined },
  };
}

export default async function SharedProductPage({ params }: { params: { token: string } }) {
  await applyConsumerPrices();
  const f = find(params.token);
  if (!f) notFound();
  if (f.kind === "sochnim" && (await removedItemIds()).has(f.p.id)) notFound();
  return (
    <div className="min-h-[100dvh] bg-[#F8FAFC]" dir="rtl">
      <div className="mx-auto flex w-full max-w-3xl flex-col gap-4 px-3 pb-12 pt-3 font-heebo">
        {f.kind !== "deepsiam" && <AgentCircleRow />}
        {f.kind === "deepsiam" ? (
          <>
            <div className="flex items-center justify-center pt-1">
              <img src="/logo-054.png" alt="0542444505.com" width={949} height={384} decoding="async" className="h-11 w-auto max-w-full object-contain sm:h-12 md:h-14" />
            </div>
            <DsProductDetail p={f.p} standalone />
          </>
        ) : (
          <>
            <div className="flex max-w-full flex-wrap items-center justify-center gap-x-2 gap-y-1 pt-1">
              <img src="/logo-054.png" alt="0542444505.com" width={949} height={384} decoding="async" className="h-10 w-auto max-w-[min(46vw,11rem)] shrink-0 object-contain sm:h-11" />
              <span className="text-lg font-black text-[#0F172A]">הסוכנים</span>
            </div>
            {f.kind === "info" ? <InfoView i={f.i} standalone /> : <ProductDetail p={f.p} standalone />}
          </>
        )}
      </div>
    </div>
  );
}
