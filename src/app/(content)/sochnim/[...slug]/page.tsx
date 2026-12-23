import React from "react";
import { notFound } from "next/navigation";
import type { Metadata } from "next";
import { CATALOG_SHARE_TOKEN, allCatalogPaths, seoForPath } from "../catalog";
import { requireStaffPage } from "@/lib/staffGate.server";
import { PathView } from "../pages";
import { applyConsumerPrices } from "@/lib/catalogPrices/server";
import { homeOgImage } from "@/lib/defaultOg";

export const dynamicParams = false;
export const dynamic = "force-dynamic";

export function generateStaticParams() {
  return allCatalogPaths().map(p => ({ slug: p.split("/").filter(Boolean).slice(1) }));
}

export function generateMetadata({ params }: { params: { slug: string[] } }): Metadata {
  const seo = seoForPath("/sochnim/" + params.slug.map(decodeURIComponent).join("/"));
  if (!seo) return {};
  return { title: { absolute: seo.title }, description: seo.description, openGraph: { title: seo.title, description: seo.description, siteName: "אטרקציות באילת", locale: "he_IL", images: [homeOgImage] }, twitter: { card: "summary_large_image", title: seo.title, description: seo.description, images: [homeOgImage] } };
}

export default async function SochnimPath({ params }: { params: { slug: string[] } }) {
  // gate in the page itself: a layout redirect does not stop the page from rendering (and streaming its HTML) in parallel
  await requireStaffPage(`/c/${CATALOG_SHARE_TOKEN}`);
  await applyConsumerPrices();
  const path = "/sochnim/" + params.slug.map(decodeURIComponent).join("/");
  const view = await PathView({ path });
  if (!view) notFound();
  return view;
}
