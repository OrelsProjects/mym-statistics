import React from "react";
import type { Metadata } from "next";
import { HOME_SEO, ROOT } from "./catalog";
import { deepsiamShare } from "@/lib/deepsiamOg";
import { HomeView } from "./pages";
import { deepsiamCanonical } from "@/lib/agentsSeo";
import { jsonLdHtml } from "@/lib/seoJsonLd";
import { divingJsonLd } from "./divingJsonLd";
import { enPathFromHe } from "@/lib/deepsiamEnPaths";

export function generateMetadata(): Metadata {
  const title = HOME_SEO.seoTitle.includes("מועדון צלילה דיפ סיאם")
    ? HOME_SEO.seoTitle
    : `מועדון צלילה דיפ סיאם – ${HOME_SEO.seoTitle}`;
  const description = HOME_SEO.metaDescription;
  const { meta } = deepsiamShare(ROOT, title, description);
  const canonical = deepsiamCanonical(ROOT);
  return {
    title: { absolute: title },
    description,
    ...meta,
    robots: { index: true, follow: true },
    alternates: {
      canonical,
      languages: { he: canonical, en: deepsiamCanonical(enPathFromHe(ROOT)!), "x-default": canonical },
    },
    openGraph: { ...meta.openGraph, title: { absolute: title }, url: canonical },
    twitter: { ...meta.twitter, title: { absolute: title } },
  };
}

/** Deep Siam: copied from the public deepsiam.co.il site. */
export default function DeepSiamHome() {
  const jsonLd = divingJsonLd(ROOT);
  return (
    <>
      {jsonLd ? <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: jsonLdHtml(jsonLd) }} /> : null}
      <HomeView />
    </>
  );
}
