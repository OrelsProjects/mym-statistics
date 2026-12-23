import React from "react";
import { AgentCircleRow } from "@/components/agent/AgentCircle";
import { applyConsumerPrices } from "@/lib/catalogPrices/server";
import type { Metadata } from "next";
import { notFound } from "next/navigation";
import {
  CONSUMER_PRICES_PATH,
  allCatalogPaths,
  crumbs,
  getCategory,
  getInfoByPath,
  getProductByPath,
  isEmptyAttractionCategory,
  productsOf,
  seoForPath as sochSeo,
  titleOf,
} from "@/app/(content)/sochnim/catalog";
import { HomeView, PathView, titleForPath } from "@/app/(content)/sochnim/pages";
import IpadAutoRedirect from "@/app/ipad/IpadAutoRedirect";
import { CATALOG_SHARE_TOKEN } from "@/app/(content)/sochnim/catalog";
import { agentsCanonical, agentsOgImage, isPackageSlug } from "@/lib/agentsSeo";
import { categoryJsonLd, homeJsonLd, infoJsonLd, jsonLdHtml, productJsonLd, type JsonLd } from "@/lib/seoJsonLd";
import { productFaqs } from "@/app/(content)/sochnim/productFaqs";
import { removedItemIds } from "@/lib/removedCatalogItems.server";

/**
 * Public Eilat Attractions catalog at /eilat-attractions.
 * Internal catalog paths stay /sochnim/...; this route is the indexable public copy.
 */
export const dynamicParams = true;
export const revalidate = 300;

export function generateStaticParams() {
  return [{ slug: [] }, ...allCatalogPaths().map(p => ({ slug: p.split("/").filter(Boolean).slice(1) }))];
}

const pathOf = (slug?: string[]) => (slug && slug.length ? "/sochnim/" + slug.map(decodeURIComponent).join("/") : "/sochnim");
const catalogUrl = (path: string) => agentsCanonical(path === "/sochnim" ? [] : path.split("/").filter(Boolean).slice(1));

function priceNumber(price: string | null | undefined): number | null {
  if (!price) return null;
  const n = Number(String(price).replace(/[^\d.]/g, ""));
  return Number.isFinite(n) && n > 0 ? n : null;
}

async function catalogJsonLd(path: string): Promise<JsonLd | null> {
  if (path === "/sochnim") return homeJsonLd();
  if (path === "/sochnim/consumer-prices") {
    const name = "מחירון אטרקציות באילת לצרכן";
    return categoryJsonLd({
      name,
      url: catalogUrl(path),
      crumbs: [
        { name: "אטרקציות באילת", url: catalogUrl("/sochnim") },
        { name, url: catalogUrl(path) },
      ],
      items: [],
    });
  }
  const removedForLeaf = await removedItemIds();
  const product = getProductByPath(path);
  if (product) {
    if (removedForLeaf.has(product.id)) return null;
    const name = product.seo?.h1 || product.name;
    const trail = crumbs(path).map(c => ({ name: c.path === "/sochnim" ? "אטרקציות באילת" : c.title, url: catalogUrl(c.path) }));
    const cats = product.categories ?? [];
    const service = cats.some(c =>
      c === "/sochnim/food-and-beverage"
      || c === "/sochnim/field-operations"
      || c.startsWith("/sochnim/field-")
      || c.startsWith("/sochnim/camping-")
      || c.startsWith("/sochnim/eilat-camping")
      || c.startsWith("/sochnim/eilat-glamping")
      || c.startsWith("/sochnim/group-field")
      || c.startsWith("/sochnim/desert-cold")
      || c.endsWith("/extras"),
    );
    return productJsonLd({
      name,
      url: catalogUrl(path),
      description: product.seo?.metaDescription || product.short || product.about || undefined,
      image: product.thumb ?? product.images?.[0] ?? null,
      price: priceNumber(product.price),
      crumbs: [...trail, { name, url: catalogUrl(path) }],
      schemaType: service ? "Service" : "TouristAttraction",
      faqs: productFaqs(product.id),
    });
  }
  const info = getInfoByPath(path);
  if (info) {
    const name = info.seo?.h1 || info.title;
    const trail = crumbs(path).map(c => ({ name: c.path === "/sochnim" ? "אטרקציות באילת" : c.title, url: catalogUrl(c.path) }));
    return infoJsonLd({ name, url: catalogUrl(path), description: info.seo?.metaDescription, crumbs: [...trail, { name, url: catalogUrl(path) }] });
  }
  const category = getCategory(path);
  if (!category || category.missing) return null;
  const removed = await removedItemIds();
  const subs = (category.subs ?? []).filter(s => {
    const child = getCategory(s.path);
    return !!child && !child.missing && !isEmptyAttractionCategory(s.path);
  });
  const products = productsOf(category).filter(p => !removed.has(p.id));
  const items = [
    ...subs.map(s => ({ name: s.title, url: catalogUrl(s.path) })),
    ...products.map(p => ({ name: p.name, url: catalogUrl(p.path) })),
  ];
  const trail = crumbs(path).map(c => ({ name: c.path === "/sochnim" ? "אטרקציות באילת" : c.title, url: catalogUrl(c.path) }));
  const name = category.seo?.h1 || titleOf(path);
  return categoryJsonLd({ name, url: catalogUrl(path), crumbs: [...trail, { name, url: catalogUrl(path) }], items });
}

export function generateMetadata({ params }: { params: { slug?: string[] } }): Metadata {
  const path = pathOf(params.slug);
  const brand = "אטרקציות באילת";
  const known = path === "/sochnim" || path === "/sochnim/package" || path === CONSUMER_PRICES_PATH || !!getProductByPath(path) || !!getInfoByPath(path) || !!getCategory(path);
  if (!known) {
    return {
      applicationName: brand,
      title: { absolute: "העמוד לא נמצא | אטרקציות באילת" },
      robots: { index: false, follow: true },
    };
  }
  const t = path === "/sochnim" ? "אטרקציות באילת" : titleForPath(path);
  const seo = sochSeo(path);
  const title = seo?.title ?? `${t} | ${brand}`;
  const description = seo?.description;
  const image = agentsOgImage(params.slug);
  return {
    applicationName: brand,
    title: { absolute: title },
    description,
    appleWebApp: { title: t },
    robots: isPackageSlug(params.slug) || isEmptyAttractionCategory(path) ? { index: false, follow: true } : { index: true, follow: true },
    alternates: isPackageSlug(params.slug) ? undefined : { canonical: agentsCanonical(params.slug) },
    openGraph: { title: { absolute: title }, description, siteName: brand, locale: "he_IL", type: "website", ...(isPackageSlug(params.slug) ? {} : { url: agentsCanonical(params.slug) }), images: [image] },
    twitter: { card: "summary_large_image", title: { absolute: title }, description, images: [image] },
  };
}

export default async function EilatAttractionsPage({ params }: { params: { slug?: string[] } }) {
  await applyConsumerPrices();
  const base = "/eilat-attractions";
  const path = pathOf(params.slug);
  const view = path === "/sochnim" || path === "/sochnim/package" ? await HomeView({ base }) : await PathView({ path, base });
  if (!view) notFound();
  const jsonLd = !isPackageSlug(params.slug) ? await catalogJsonLd(path) : null;
  return (
    <div className="min-h-[100dvh] bg-[#fbf6f1]" dir="rtl">
      {jsonLd ? <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: jsonLdHtml(jsonLd) }} /> : null}
      <IpadAutoRedirect token={CATALOG_SHARE_TOKEN} slug={params.slug} />
      <div className="mx-auto flex w-full max-w-3xl flex-col gap-3 px-3 pb-12 pt-3 font-heebo">
        <AgentCircleRow homeHref={base} />
        {view}
      </div>
    </div>
  );
}
