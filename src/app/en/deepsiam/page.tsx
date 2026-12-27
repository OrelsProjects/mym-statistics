import type { Metadata } from "next";
import { ROOT } from "@/app/(content)/deepsiam/catalog";
import { EnglishHomeView, englishSeo } from "@/app/(content)/deepsiam/en/views";
import { englishDivingJsonLd } from "@/app/(content)/deepsiam/en/jsonLd";
import { deepsiamShare } from "@/lib/deepsiamOg";
import { deepsiamCanonical } from "@/lib/agentsSeo";
import { jsonLdHtml } from "@/lib/seoJsonLd";
import { enPathFromHe } from "@/lib/deepsiamEnPaths";
import { coreHreflang } from "@/lib/deepsiamLocale";

export function generateMetadata(): Metadata {
  const seo = englishSeo(ROOT)!;
  const enPath = enPathFromHe(ROOT)!;
  const canonical = deepsiamCanonical(enPath);
  const { meta } = deepsiamShare(ROOT, seo.title, seo.description, "en_US");
  const languages = coreHreflang(ROOT)!;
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

export default function EnglishDeepSiamHome() {
  const jsonLd = englishDivingJsonLd(ROOT);
  return (
    <>
      {jsonLd ? <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: jsonLdHtml(jsonLd) }} /> : null}
      <EnglishHomeView />
    </>
  );
}
