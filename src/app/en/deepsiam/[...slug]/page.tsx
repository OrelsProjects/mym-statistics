import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { englishCoreHePaths, enPathFromHe, isEnglishCoreHePath } from "@/lib/deepsiamEnPaths";
import { coreHreflang } from "@/lib/deepsiamLocale";
import { EnglishPathView, englishSeo } from "@/app/(content)/deepsiam/en/views";
import { englishDivingJsonLd } from "@/app/(content)/deepsiam/en/jsonLd";
import { deepsiamShare } from "@/lib/deepsiamOg";
import { deepsiamCanonical } from "@/lib/agentsSeo";
import { jsonLdHtml } from "@/lib/seoJsonLd";

export const dynamicParams = true;
export const revalidate = 900;

export function generateStaticParams() {
  return englishCoreHePaths()
    .filter(path => path !== "/deepsiam")
    .map(path => ({ slug: path.replace(/^\/deepsiam\//, "").split("/") }));
}

function hePathOf(slug: string[]) {
  return "/deepsiam/" + slug.map(decodeURIComponent).join("/");
}

export function generateMetadata({ params }: { params: { slug: string[] } }): Metadata {
  const hePath = hePathOf(params.slug);
  if (!isEnglishCoreHePath(hePath)) return { robots: { index: false, follow: false } };
  const seo = englishSeo(hePath);
  if (!seo) return { robots: { index: false, follow: false } };
  const enPath = enPathFromHe(hePath)!;
  const canonical = deepsiamCanonical(enPath);
  const languages = coreHreflang(hePath)!;
  const { meta } = deepsiamShare(hePath, seo.title, seo.description, "en_US");
  return {
    title: { absolute: seo.title },
    description: seo.description,
    ...meta,
    robots: { index: true, follow: true },
    alternates: {
      canonical,
      languages,
    },
    openGraph: {
      ...meta.openGraph,
      title: { absolute: seo.title },
      url: canonical,
      locale: "en_US",
      alternateLocale: ["he_IL", "ru_RU"],
    },
    twitter: { ...meta.twitter, title: { absolute: seo.title } },
  };
}

export default function EnglishDeepSiamPath({ params }: { params: { slug: string[] } }) {
  const hePath = hePathOf(params.slug);
  if (!isEnglishCoreHePath(hePath)) notFound();
  const view = EnglishPathView({ hePath });
  if (!view) notFound();
  const jsonLd = englishDivingJsonLd(hePath);
  return (
    <>
      {jsonLd ? <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: jsonLdHtml(jsonLd) }} /> : null}
      {view}
    </>
  );
}
