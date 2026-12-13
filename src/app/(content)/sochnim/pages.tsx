import React from "react";
import { CATALOG, CATALOG_SHARE_TOKEN, CONSUMER_PRICES_PATH, HOME_SEO, getCategory, getInfoByPath, getProductByPath, homeTiles, infoSeo, searchIndex, titleOf } from "./catalog";
import { CategoryTile, CategoryView, ContentBlocks, Crumbs, InfoView, ProductDetail, SochnimHeader } from "./views";
import { ConsumerPriceList } from "./consumerPrices";
import SearchBox from "./searchBox";
import { AgentCircleRow } from "@/components/agent/AgentCircle";
import { packageItems } from "./packageItems";
import { removedItemIds } from "@/lib/removedCatalogItems.server";

/** Catalog home. `base` set = public copy (/c/<token>): links stay inside it. */
export async function HomeView({ base }: { base?: string }) {
  const removed = await removedItemIds();
  const secs = homeTiles();
  const total = Object.keys(CATALOG.products).filter(id => !removed.has(id)).length;
  return (
    <div className="phone-footer-nav mx-auto flex w-full max-w-3xl flex-col gap-4 pb-10 font-heebo" dir="rtl">
      {!base && <AgentCircleRow />}
      <SochnimHeader title={HOME_SEO.h1} subtitle={`${total} מוצרים ב־${secs.length} מדורים`} homeHref={base ?? "/sochnim"} />
      {HOME_SEO.intro?.length ? (
        <section className="rounded-[1.5rem] bg-white px-4 py-4 ring-1 ring-[#E2E8F0]"><ContentBlocks blocks={HOME_SEO.intro} base={base} /></section>
      ) : null}
      <SearchBox
        items={searchIndex().filter(i => !removed.has(i.id))}
        base={base}
        packageItems={packageItems().filter(i => !removed.has(i.id))}
        shareToken={CATALOG_SHARE_TOKEN}
        shareTitle="אתר סוכנים"
      />
      <div className="mt-4 grid grid-cols-1 gap-5 sm:grid-cols-2">
        {secs.map(s => <CategoryTile key={s.path} path={s.path} title={s.title} banner={s.image} text={s.text} base={base} variant="sand" />)}
      </div>
      <p className="pt-1 text-center text-xs font-semibold text-[#94A3B8]">התוכן הועתק מהדפים הפומביים של sochnim.net ({CATALOG.fetchedAt.split("-").reverse().join("/")}). ללא מחירי סוכן.</p>
    </div>
  );
}

/** Category / product / info page for a /sochnim/... path; null if unknown or the product was removed. */
export async function PathView({ path, base }: { path: string; base?: string }) {
  const removed = await removedItemIds();
  const wrap = (children: React.ReactNode) => (
    <div className="phone-footer-nav mx-auto flex w-full max-w-3xl flex-col gap-3 pb-10 font-heebo" dir="rtl">
      {!base && <AgentCircleRow />}
      {children}
    </div>
  );
  const product = getProductByPath(path);
  if (product) {
    if (removed.has(product.id)) return null;
    return wrap(<><Crumbs path={path} base={base} /><ProductDetail p={product} standalone={!!base} /></>);
  }
  if (path === CONSUMER_PRICES_PATH) {
    const seo = infoSeo("consumer-prices");
    if (!seo) return null;
    return wrap(
      <>
        <SochnimHeader title={seo.h1} small homeHref={base ?? "/sochnim"} />
        <Crumbs path={path} base={base} />
        {seo.intro?.length ? (
          <section className="rounded-[1.5rem] bg-white px-4 py-4 ring-1 ring-[#E2E8F0]"><ContentBlocks blocks={seo.intro} base={base} /></section>
        ) : null}
        <ConsumerPriceList base={base} removed={removed} />
      </>,
    );
  }
  const info = getInfoByPath(path);
  if (info) return wrap(<><SochnimHeader title={info.seo?.h1 ?? info.title} small homeHref={base ?? "/sochnim"} /><Crumbs path={path} base={base} /><InfoView i={info} base={base} /></>);
  const category = getCategory(path);
  if (!category || category.missing) return null;
  const title = titleOf(path);
  return wrap(<><SochnimHeader title={category.seo?.h1 ?? title} small homeHref={base ?? "/sochnim"} /><Crumbs path={path} base={base} /><CategoryView c={category} title={title} base={base} removed={removed} /></>);
}

export function titleForPath(path: string) {
  if (path === CONSUMER_PRICES_PATH) return infoSeo("consumer-prices")?.h1 ?? "מחירון לצרכן";
  return getProductByPath(path)?.name ?? getInfoByPath(path)?.title ?? (getCategory(path) ? titleOf(path) : "אתר סוכנים");
}
