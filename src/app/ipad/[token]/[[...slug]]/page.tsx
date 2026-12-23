import React from "react";
import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { applyConsumerPrices } from "@/lib/catalogPrices/server";
import { CATALOG_SHARE_TOKEN } from "@/app/(content)/sochnim/catalog";
import { IpadHome, IpadPackage, IpadPath } from "../../ipadViews";
import { agentsCanonical, agentsOgImage, isPackageSlug } from "@/lib/agentsSeo";

/**
 * iPad Pro 12.9" presentation version of the agents' catalog, reached only by the same unguessable token as /c/<token>.
 * Separate route so the phone and desktop versions are untouched; every internal link stays inside /ipad/<token>. noindex.
 */
export const revalidate = 300;

/**
 * The /ipad pages are a presentation twin of the public catalog. Their canonical points at the matching
 * /eilat-attractions URL (or /lodging for lodging); the builder (/package) stays noindex.
 */
export function generateMetadata({ params }: { params: { token: string; slug?: string[] } }): Metadata {
  const base: Metadata = { applicationName: "אטרקציות באילת", title: { absolute: "אטרקציות באילת" } };
  if (params.token !== CATALOG_SHARE_TOKEN) return { ...base, robots: { index: false, follow: false } };
  const slug = (params.slug ?? []).map(decodeURIComponent);
  if (isPackageSlug(slug)) return { ...base, robots: { index: false, follow: true } };
  return {
    ...base,
    robots: { index: true, follow: true },
    alternates: { canonical: agentsCanonical(slug) },
    openGraph: { type: "website", url: agentsCanonical(slug), images: [agentsOgImage(slug)] },
    twitter: { card: "summary_large_image", images: [agentsOgImage(slug)] },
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
