import React from "react";
import { AgentCircleRow } from "@/components/agent/AgentCircle";
import { applyConsumerPrices } from "@/lib/catalogPrices/server";
import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { CATALOG_SHARE_TOKEN, allCatalogPaths, crumbs, getCategory, getInfoByPath, getProductByPath, isEmptyAttractionCategory, productsOf, seoForPath as sochSeo, titleOf } from "@/app/(content)/sochnim/catalog";
import { HomeView, PathView, titleForPath } from "@/app/(content)/sochnim/pages";
import { DEEPSIAM_CATALOG_TOKEN, seoForPath as dsSeo } from "@/app/(content)/deepsiam/catalog";
import { getCategoryByShareToken, pathInCategoryScope } from "@/app/(content)/deepsiam/categoryShare";
import * as ds from "@/app/(content)/deepsiam/pages";
import IpadAutoRedirect from "@/app/ipad/IpadAutoRedirect";
import { agentsCanonical, agentsOgImage, deepsiamCanonical, isPackageSlug } from "@/lib/agentsSeo";
import { categoryJsonLd, homeJsonLd, infoJsonLd, jsonLdHtml, productJsonLd, type JsonLd } from "@/lib/seoJsonLd";
import { productFaqs } from "@/app/(content)/sochnim/productFaqs";
import { removedItemIds } from "@/lib/removedCatalogItems.server";
import { deepsiamShare } from "@/lib/deepsiamOg";
import { homeOgImage } from "@/lib/defaultOg";

/**
 * Public, login-free, read-only copy of a whole catalog, reached only by its unguessable token:
 * the agents' catalog (sochnim) or Deep Siam. No site navigation; every internal link stays inside /c/<token>. noindex.
 */
// the agents' catalog is pre-rendered; Deep Siam (~1,500 pages) renders on first visit; unknown tokens 404.
export const dynamicParams = true;
// re-rendered when Itzik saves a price (revalidatePath) and at most every 5 minutes, to show his consumer prices
export const revalidate = 300;

export function generateStaticParams() {
  return [{ token: CATALOG_SHARE_TOKEN, slug: [] }, ...allCatalogPaths().map(p => ({ token: CATALOG_SHARE_TOKEN, slug: p.split("/").filter(Boolean).slice(1) }))];
}

const pathOf = (root: string, slug?: string[]) => (slug && slug.length ? `${root}/` + slug.map(decodeURIComponent).join("/") : root);
const catalogUrl = (path: string) => agentsCanonical(path.split("/").filter(Boolean).slice(1));

/** Numeric value of a displayed price such as "₪3,500"; null when the page shows no usable price. */
function priceNumber(price: string | null | undefined): number | null {
  if (!price) return null;
  const n = Number(String(price).replace(/[^\d.]/g, ""));
  return Number.isFinite(n) && n > 0 ? n : null;
}

/** JSON-LD for the public agents catalog only: TravelAgency + WebSite on the home, BreadcrumbList + ItemList on a section. */
async function catalogJsonLd(path: string): Promise<JsonLd | null> {
  if (path === "/sochnim") return homeJsonLd();
  const removedForLeaf = await removedItemIds();
  const product = getProductByPath(path);
  if (product) {
    if (removedForLeaf.has(product.id)) return null;
    const name = product.seo?.h1 || product.name;
    const trail = crumbs(path).map(c => ({ name: c.path === "/sochnim" ? "אטרקציות באילת" : c.title, url: catalogUrl(c.path) }));
    const cats = product.categories ?? [];
    const service = cats.some(c =>
      (c.startsWith("/sochnim/field-") || c.startsWith("/sochnim/camping-") || c.startsWith("/sochnim/eilat-camping") || c.startsWith("/sochnim/eilat-glamping") || c.startsWith("/sochnim/group-field") || c.startsWith("/sochnim/desert-cold"))
      || c === "/sochnim/food-and-beverage"
      || c.endsWith("/kisusextra"),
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

export function generateMetadata({ params }: { params: { token: string; slug?: string[] } }): Metadata {
  const scoped = getCategoryByShareToken(params.token);
  const isDs = params.token === DEEPSIAM_CATALOG_TOKEN || !!scoped;
  const root = isDs ? "/deepsiam" : "/sochnim";
  const path = scoped && !(params.slug && params.slug.length) ? scoped.path : pathOf(root, params.slug);
  const brand = isDs ? "Deep Siam" : "אטרקציות באילת";
  const t = path === root ? (isDs ? "Deep Siam" : "אטרקציות באילת") : isDs ? ds.titleForPath(path) : titleForPath(path);
  const seo = isDs ? dsSeo(path) : sochSeo(path);
  const rawTitle = seo?.title ?? `${t} | ${brand}`;
  const title = isDs && path === "/deepsiam" && !rawTitle.includes("מועדון צלילה דיפ סיאם")
    ? `מועדון צלילה דיפ סיאם – ${rawTitle}`
    : rawTitle;
  const description = seo?.description;
  if (params.token === CATALOG_SHARE_TOKEN) {
    // The public agents catalog is open to Google (Deep Siam and every other /c/<token> stay noindex below).
    const image = agentsOgImage(params.slug);
    return {
      applicationName: brand,
      title: { absolute: title },
      description,
      appleWebApp: { title: t },
      // /package is the builder, a duplicate of the home page: keep it out of the index
      robots: isPackageSlug(params.slug) || isEmptyAttractionCategory(path) ? { index: false, follow: true } : { index: true, follow: true },
      alternates: isPackageSlug(params.slug) ? undefined : { canonical: agentsCanonical(params.slug) },
      openGraph: { title: { absolute: title }, description, siteName: brand, locale: "he_IL", type: "website", ...(isPackageSlug(params.slug) ? {} : { url: agentsCanonical(params.slug) }), images: [image] },
      twitter: { card: "summary_large_image", title: { absolute: title }, description, images: [image] },
    };
  }
  const dsShare = isDs ? deepsiamShare(path, title, description).meta : null;
  const insurance = isDs && (path === "/deepsiam/insurance" || path.startsWith("/deepsiam/insurance/"));
  return {
    applicationName: brand,
    title: { absolute: title },
    description,
    appleWebApp: { title: t },
    robots: { index: false, follow: false },
    alternates: insurance ? { canonical: deepsiamCanonical(path) } : undefined,
    openGraph: dsShare?.openGraph
      ? { ...dsShare.openGraph, url: deepsiamCanonical(path) }
      : { title: { absolute: title }, description, siteName: brand, locale: "he_IL", images: [homeOgImage] },
    twitter: dsShare?.twitter
      ? { ...dsShare.twitter, title: { absolute: title } }
      : { card: "summary_large_image", title: { absolute: title }, description, images: [homeOgImage] },
  };
}

export default async function PublicCatalogPage({ params }: { params: { token: string; slug?: string[] } }) {
  await applyConsumerPrices();
  let view: React.ReactNode = null;
  if (params.token === CATALOG_SHARE_TOKEN) {
    const base = "/eilat-attractions";
    const path = pathOf("/sochnim", params.slug);
    // /c/<token>/package is the builder (same as home, which embeds it). Do not 404 this slug.
    view = path === "/sochnim" || path === "/sochnim/package" ? await HomeView({ base }) : await PathView({ path, base });
  } else if (params.token === DEEPSIAM_CATALOG_TOKEN) {
    const base = `/c/${DEEPSIAM_CATALOG_TOKEN}`;
    const path = pathOf("/deepsiam", params.slug);
    view = path === "/deepsiam" ? <ds.HomeView base={base} /> : ds.PathView({ path, base });
  } else {
    const scoped = getCategoryByShareToken(params.token);
    if (scoped) {
      const base = `/c/${params.token}`;
      const path = params.slug && params.slug.length ? pathOf("/deepsiam", params.slug) : scoped.path;
      if (!pathInCategoryScope(scoped, path)) notFound();
      view = ds.PathView({ path, base, shareRoot: scoped.path });
    }
  }
  if (!view) notFound();
  const jsonLd = params.token === CATALOG_SHARE_TOKEN && !isPackageSlug(params.slug)
    ? await catalogJsonLd(pathOf("/sochnim", params.slug))
    : null;
  return (
    <div className={`min-h-[100dvh] ${params.token === CATALOG_SHARE_TOKEN ? "bg-[#fbf6f1]" : "bg-[#F8FAFC]"}`} dir="rtl">
      {jsonLd ? <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: jsonLdHtml(jsonLd) }} /> : null}
      {params.token === CATALOG_SHARE_TOKEN && <IpadAutoRedirect token={params.token} slug={params.slug} />}
      <div className="mx-auto flex w-full max-w-3xl flex-col gap-3 px-3 pb-12 pt-3 font-heebo">
        {params.token === CATALOG_SHARE_TOKEN && <AgentCircleRow homeHref="/eilat-attractions" />}
        {view}
      </div>
    </div>
  );
}
