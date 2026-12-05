import React from "react";
import { notFound } from "next/navigation";
import type { Metadata } from "next";
import { allCatalogPaths, seoForPath } from "../catalog";
import { PathView } from "../pages";
import { applyConsumerPrices } from "@/lib/catalogPrices/server";

export const dynamicParams = false;
export const revalidate = 300;

export function generateStaticParams() {
  return allCatalogPaths().map(p => ({ slug: p.split("/").filter(Boolean).slice(1) }));
}

export function generateMetadata({ params }: { params: { slug: string[] } }): Metadata {
  const seo = seoForPath("/sochnim/" + params.slug.map(decodeURIComponent).join("/"));
  if (!seo) return {};
  return { title: { absolute: seo.title }, description: seo.description, openGraph: { title: seo.title, description: seo.description, siteName: "הסוכנים", locale: "he_IL" } };
}

export default async function SochnimPath({ params }: { params: { slug: string[] } }) {
  await applyConsumerPrices();
  const path = "/sochnim/" + params.slug.map(decodeURIComponent).join("/");
  const view = await PathView({ path });
  if (!view) notFound();
  return view;
}
