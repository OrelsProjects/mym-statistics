import React from "react";
import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { CATALOG_SHARE_TOKEN, allCatalogPaths } from "@/app/(content)/sochnim/catalog";
import { HomeView, PathView, titleForPath } from "@/app/(content)/sochnim/pages";

/**
 * Public, login-free, read-only copy of the whole agents' catalog, reached only by its unguessable token.
 * No site navigation; every internal link stays inside /c/<token>. noindex.
 */
export const dynamicParams = false;

export function generateStaticParams() {
  return [{ token: CATALOG_SHARE_TOKEN, slug: [] }, ...allCatalogPaths().map(p => ({ token: CATALOG_SHARE_TOKEN, slug: p.split("/").filter(Boolean).slice(1) }))];
}

const pathOf = (slug?: string[]) => (slug && slug.length ? "/sochnim/" + slug.map(decodeURIComponent).join("/") : "/sochnim");

export function generateMetadata({ params }: { params: { token: string; slug?: string[] } }): Metadata {
  const t = pathOf(params.slug) === "/sochnim" ? "אתר סוכנים" : titleForPath(pathOf(params.slug));
  return { title: { absolute: `${t} | הסוכנים` }, robots: { index: false, follow: false }, openGraph: { title: `${t} | הסוכנים` } };
}

export default function PublicCatalogPage({ params }: { params: { token: string; slug?: string[] } }) {
  if (params.token !== CATALOG_SHARE_TOKEN) notFound();
  const base = `/c/${CATALOG_SHARE_TOKEN}`;
  const path = pathOf(params.slug);
  const view = path === "/sochnim" ? <HomeView base={base} /> : PathView({ path, base });
  if (!view) notFound();
  return (
    <div className="min-h-[100dvh] bg-[#F8FAFC]" dir="rtl">
      <div className="mx-auto flex w-full max-w-3xl flex-col gap-3 px-3 pb-12 pt-3 font-heebo">{view}</div>
    </div>
  );
}
