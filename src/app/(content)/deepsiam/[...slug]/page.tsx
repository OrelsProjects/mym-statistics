import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { isIndexableDeepSiamPath, seoForPath } from "../catalog";
import { lodgingJsonLd } from "../lodgingJsonLd";
import { deepsiamShare } from "@/lib/deepsiamOg";
import { deepsiamCanonical } from "@/lib/agentsSeo";
import { jsonLdHtml } from "@/lib/seoJsonLd";
import { PathView } from "../pages";

// ~1,500 pages: rendered on first visit and then cached, instead of all at build time.
export const dynamicParams = true;
export const revalidate = false;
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
  if (!indexable) return { title: { absolute: seo.title }, description: seo.description, ...meta, robots };
  const canonical = deepsiamCanonical(path);
  return {
    title: { absolute: seo.title },
    description: seo.description,
    ...meta,
    robots,
    alternates: { canonical },
    openGraph: { ...meta.openGraph, title: { absolute: seo.title }, url: canonical },
  };
}

export default function DeepSiamPath({ params }: { params: { slug: string[] } }) {
  const path = "/deepsiam/" + params.slug.map(decodeURIComponent).join("/");
  const view = PathView({ path });
  if (!view) notFound();
  const jsonLd = lodgingJsonLd(path);
  return (
    <>
      {jsonLd ? <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: jsonLdHtml(jsonLd) }} /> : null}
      {view}
    </>
  );
}
