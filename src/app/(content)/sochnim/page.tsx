import React from "react";
import { HomeView } from "./pages";
import { applyConsumerPrices } from "@/lib/catalogPrices/server";
import type { Metadata } from "next";
import { CATALOG_SHARE_TOKEN, HOME_SEO } from "./catalog";
import { requireStaffPage } from "@/lib/staffGate.server";
import { homeOgImage } from "@/lib/defaultOg";

export const dynamic = "force-dynamic";

export function generateMetadata(): Metadata {
  const title = HOME_SEO.seoTitle;
  const description = HOME_SEO.metaDescription;
  return { title: { absolute: title }, description, openGraph: { title, description, siteName: "אטרקציות באילת", locale: "he_IL", images: [homeOgImage] }, twitter: { card: "summary_large_image", title, description, images: [homeOgImage] } };
}

/** Agents' catalog home: copied from the public sochnim.net site. */
export default async function SochnimHome() {
  // gate in the page itself (a layout redirect does not stop the page from rendering in parallel)
  await requireStaffPage(`/c/${CATALOG_SHARE_TOKEN}`);
  await applyConsumerPrices();
  return <HomeView />;
}
