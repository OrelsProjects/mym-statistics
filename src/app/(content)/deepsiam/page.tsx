import React from "react";
import type { Metadata } from "next";
import { HOME_SEO, ROOT } from "./catalog";
import { deepsiamShare } from "@/lib/deepsiamOg";
import { HomeView } from "./pages";

export function generateMetadata(): Metadata {
  const title = HOME_SEO.seoTitle.includes("מועדון צלילה דיפ סיאם")
    ? HOME_SEO.seoTitle
    : `מועדון צלילה דיפ סיאם – ${HOME_SEO.seoTitle}`;
  const description = HOME_SEO.metaDescription;
  const { meta } = deepsiamShare(ROOT, title, description);
  return { title: { absolute: title }, description, ...meta, robots: { index: false, follow: false } };
}

/** Deep Siam: copied from the public deepsiam.co.il site. */
export default function DeepSiamHome() {
  return <HomeView />;
}
