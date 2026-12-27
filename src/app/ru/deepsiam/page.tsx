import type { Metadata } from "next";
import { ROOT } from "@/app/(content)/deepsiam/catalog";
import { RussianHomeView, russianSeo } from "@/app/(content)/deepsiam/ru/views";
import { russianDivingJsonLd } from "@/app/(content)/deepsiam/ru/jsonLd";
import { deepsiamShare } from "@/lib/deepsiamOg";
import { deepsiamCanonical } from "@/lib/agentsSeo";
import { jsonLdHtml } from "@/lib/seoJsonLd";
import { ruPathFromHe } from "@/lib/deepsiamRuPaths";
import { coreHreflang } from "@/lib/deepsiamLocale";

export function generateMetadata(): Metadata {
  const seo = russianSeo(ROOT)!;
  const ruPath = ruPathFromHe(ROOT)!;
  const canonical = deepsiamCanonical(ruPath);
  const languages = coreHreflang(ROOT)!;
  const { meta } = deepsiamShare(ROOT, seo.title, seo.description, "ru_RU");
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

export default function RussianDeepSiamHome() {
  const jsonLd = russianDivingJsonLd(ROOT);
  return (
    <>
      {jsonLd ? <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: jsonLdHtml(jsonLd) }} /> : null}
      <RussianHomeView />
    </>
  );
}
