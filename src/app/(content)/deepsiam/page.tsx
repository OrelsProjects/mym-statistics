import React from "react";
import type { Metadata } from "next";
import { HOME_SEO } from "./catalog";
import { HomeView } from "./pages";

export function generateMetadata(): Metadata {
  const title = HOME_SEO.seoTitle;
  const description = HOME_SEO.metaDescription;
  return { title: { absolute: title }, description, openGraph: { title, description, siteName: "דיפ סיאם", locale: "he_IL" } };
}

/** Deep Siam: copied from the public deepsiam.co.il site. */
export default function DeepSiamHome() {
  return <HomeView />;
}
