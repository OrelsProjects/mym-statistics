import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { russianCoreHePaths, ruPathFromHe, isRussianCoreHePath } from "@/lib/deepsiamRuPaths";
import { RussianPathView, russianSeo } from "@/app/(content)/deepsiam/ru/views";
import { russianDivingJsonLd } from "@/app/(content)/deepsiam/ru/jsonLd";
import { deepsiamShare } from "@/lib/deepsiamOg";
import { deepsiamCanonical } from "@/lib/agentsSeo";
import { jsonLdHtml } from "@/lib/seoJsonLd";
import { coreHreflang } from "@/lib/deepsiamLocale";

export const dynamicParams = true;
export const revalidate = 900;

export function generateStaticParams() {
  return russianCoreHePaths()
    .filter(path => path !== "/deepsiam")
    .map(path => ({ slug: path.replace(/^\/deepsiam\//, "").split("/") }));
}

function hePathOf(slug: string[]) {
  return "/deepsiam/" + slug.map(decodeURIComponent).join("/");
}

export function generateMetadata({ params }: { params: { slug: string[] } }): Metadata {
  const hePath = hePathOf(params.slug);
  if (!isRussianCoreHePath(hePath)) return { robots: { index: false, follow: false } };
  const seo = russianSeo(hePath);
  if (!seo) return { robots: { index: false, follow: false } };
  const ruPath = ruPathFromHe(hePath)!;
  const canonical = deepsiamCanonical(ruPath);
  const languages = coreHreflang(hePath)!;
  const { meta } = deepsiamShare(hePath, seo.title, seo.description, "ru_RU");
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
      locale: "ru_RU",
      alternateLocale: ["he_IL", "en_US"],
    },
    twitter: { ...meta.twitter, title: { absolute: seo.title } },
  };
}

export default function RussianDeepSiamPath({ params }: { params: { slug: string[] } }) {
  const hePath = hePathOf(params.slug);
  if (!isRussianCoreHePath(hePath)) notFound();
  const view = RussianPathView({ hePath });
  if (!view) notFound();
  const jsonLd = russianDivingJsonLd(hePath);
  return (
    <>
      {jsonLd ? <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: jsonLdHtml(jsonLd) }} /> : null}
      {view}
    </>
  );
}
