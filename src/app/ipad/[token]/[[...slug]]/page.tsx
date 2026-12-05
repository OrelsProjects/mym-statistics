import React from "react";
import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { applyConsumerPrices } from "@/lib/catalogPrices/server";
import { CATALOG_SHARE_TOKEN } from "@/app/(content)/sochnim/catalog";
import { IpadHome, IpadPackage, IpadPath } from "../../ipadViews";

/**
 * iPad Pro 12.9" presentation version of the agents' catalog, reached only by the same unguessable token as /c/<token>.
 * Separate route so the phone and desktop versions are untouched; every internal link stays inside /ipad/<token>. noindex.
 */
export const revalidate = 300;

export function generateMetadata(): Metadata {
  return {
    applicationName: "הסוכנים",
    title: { absolute: "אתר סוכנים – תצוגת אייפד" },
    robots: { index: false, follow: false },
  };
}

export default async function IpadCatalogPage({ params }: { params: { token: string; slug?: string[] } }) {
  if (params.token !== CATALOG_SHARE_TOKEN) notFound();
  await applyConsumerPrices();
  const base = `/ipad/${CATALOG_SHARE_TOKEN}`;
  const slug = (params.slug ?? []).map(decodeURIComponent);
  let view: React.ReactNode = null;
  if (!slug.length) view = await IpadHome({ base });
  else if (slug.length === 1 && slug[0] === "package") view = await IpadPackage({ base });
  else view = await IpadPath({ path: "/sochnim/" + slug.join("/"), base });
  if (!view) notFound();
  return view;
}
