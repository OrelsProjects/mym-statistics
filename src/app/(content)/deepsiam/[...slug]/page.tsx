import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { isIndexableDeepSiamPath, seoForPath } from "../catalog";
import { enPathFromHe } from "@/lib/deepsiamEnPaths";
import { lodgingJsonLd } from "../lodgingJsonLd";
import { divingJsonLd, insuranceJsonLd } from "../divingJsonLd";
import { deepsiamShare } from "@/lib/deepsiamOg";
import { deepsiamCanonical } from "@/lib/agentsSeo";
import { jsonLdHtml } from "@/lib/seoJsonLd";
import { centralParkNightlyPrices } from "../centralParkPrices";
import { PathView } from "../pages";

// ~1,500 pages: rendered on first visit and then cached. Fifteen minutes matches the Central Park price read.
export const dynamicParams = true;
export const revalidate = 900;
export function generateStaticParams() {
  return [];
}

export function generateMetadata({ params }: { params: { slug: string[] } }): Metadata {
  const path = "/deepsiam/" + params.slug.map(decodeURIComponent).join("/");
  const indexable = isIndexableDeepSiamPath(path);
  const robots = { index: indexable, follow: indexable };
  const seo = seoForPath(path);
  if (!seo) return { robots };
  const { meta } = deepsiamShare(path, seo.title, seo.description);
  const canonical = deepsiamCanonical(path);
  return {
    title: { absolute: seo.title },
    description: seo.description,
    ...meta,
    robots,
    alternates: (() => {
      const en = enPathFromHe(path);
      return en
        ? { canonical, languages: { he: canonical, en: deepsiamCanonical(en), "x-default": canonical } }
        : { canonical };
    })(),
    openGraph: { ...meta.openGraph, title: { absolute: seo.title }, url: canonical },
    twitter: { ...meta.twitter, title: { absolute: seo.title } },
  };
}

export default async function DeepSiamPath({ params }: { params: { slug: string[] } }) {
  const path = "/deepsiam/" + params.slug.map(decodeURIComponent).join("/");
  const view = PathView({ path });
  if (!view) notFound();
  const prices = path.startsWith("/deepsiam/promotions") ? await centralParkNightlyPrices() : {};
  const jsonLd = lodgingJsonLd(path, prices) ?? divingJsonLd(path) ?? insuranceJsonLd(path);
  return (
    <>
      {jsonLd ? <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: jsonLdHtml(jsonLd) }} /> : null}
      {view}
    </>
  );
}
