import React from "react";
import Link from "next/link";
import { CATALOG, CATALOG_SHARE_TOKEN, CONSUMER_PRICES_PATH, HOME_SEO, getCategory, getInfoByPath, getProductByPath, homeTiles, infoSeo, searchIndex, titleOf } from "./catalog";
import { CategoryTile, CategoryView, ContentBlocks, Crumbs, InfoView, ProductDetail, SochnimHeader } from "./views";
import { ConsumerPriceList } from "./consumerPrices";
import SearchBox from "./searchBox";
import { AgentCircleRow } from "@/components/agent/AgentCircle";
import { packageItems } from "./packageItems";
import { removedItemIds } from "@/lib/removedCatalogItems.server";

/** Catalog home. `base` set = public copy (/c/<token>): links stay inside it. */
const LODGING_TILE = "/sochnim/accommodation-in-eilat";

export async function HomeView({ base }: { base?: string }) {
  const removed = await removedItemIds();
  const lodgingIds = new Set(
    Object.values(CATALOG.products).filter(product => (product.categories ?? []).includes(LODGING_TILE)).map(product => product.id),
  );
  const secs = homeTiles().filter(section => section.path !== LODGING_TILE);
  const total = Object.keys(CATALOG.products).filter(id => !removed.has(id) && !lodgingIds.has(id)).length;
  return (
    <div className="ea-site phone-footer-nav mx-auto flex w-full max-w-3xl flex-col gap-4 pb-10 font-heebo" dir="rtl">
      {!base && <AgentCircleRow />}
      <SochnimHeader title={HOME_SEO.h1} subtitle={`${total} מוצרים ב־${secs.length} מדורים`} homeHref={base ?? "/sochnim"} />
      {HOME_SEO.intro?.length ? (
        <section className="ea-note"><ContentBlocks blocks={HOME_SEO.intro} base={base} /></section>
      ) : null}
      <SearchBox
        items={searchIndex().filter(i => !removed.has(i.id))}
        base={base}
        packageItems={packageItems().filter(i => !removed.has(i.id))}
        shareToken={CATALOG_SHARE_TOKEN}
        shareTitle="אטרקציות באילת"
        shareTone="sand"
      />
      <div className="mt-4 grid grid-cols-1 gap-5 sm:grid-cols-2">
        {secs.map((s, i) => <CategoryTile key={s.path} path={s.path} title={s.title} banner={s.image} text={s.text} base={base} variant="sand" eager={i === 0} />)}
      </div>
      <p className="text-center text-sm font-extrabold"><Link href="/lodging" className="underline" style={{ color: "#c2410c" }}>לינה באילת — אתר הלינה והזמנה</Link></p>
      <p className="text-center text-sm font-semibold"><Link href={base ? `${base}/consumer-prices` : "/eilat-attractions/consumer-prices"} className="underline" style={{ color: "#0b4f5e" }}>מחירון לצרכן</Link></p>
      <p className="text-center text-sm font-semibold"><Link href={base ? `${base}/for-agents` : "/eilat-attractions/for-agents"} className="underline" style={{ color: "#0b4f5e" }}>לסוכני תיירות</Link></p>
    </div>
  );
}

/** Category / product / info page for a /sochnim/... path; null if unknown or the product was removed. */
export async function PathView({ path, base }: { path: string; base?: string }) {
  const removed = await removedItemIds();
  const wrap = (children: React.ReactNode) => (
    <div className="ea-site phone-footer-nav mx-auto flex w-full max-w-3xl flex-col gap-3 pb-10 font-heebo" dir="rtl">
      {!base && <AgentCircleRow />}
      {children}
    </div>
  );
  const product = getProductByPath(path);
  if (product) {
    if (removed.has(product.id)) return null;
    return wrap(<><Crumbs path={path} base={base} /><ProductDetail p={product} base={base} /></>);
  }
  if (path === CONSUMER_PRICES_PATH) {
    const seo = infoSeo("consumer-prices");
    if (!seo) return null;
    return wrap(
      <>
        <SochnimHeader title={seo.h1} small homeHref={base ?? "/sochnim"} />
        <Crumbs path={path} base={base} />
        {seo.intro?.length ? (
          <section className="ea-note"><ContentBlocks blocks={seo.intro} base={base} /></section>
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
  return wrap(<><SochnimHeader title={category.seo?.h1 ?? title} small homeHref={base ?? "/sochnim"} /><Crumbs path={path} base={base} /><CategoryView c={category} base={base} removed={removed} /></>);
}

export function titleForPath(path: string) {
  if (path === CONSUMER_PRICES_PATH) return infoSeo("consumer-prices")?.h1 ?? "מחירון לצרכן";
  return getProductByPath(path)?.name ?? getInfoByPath(path)?.title ?? (getCategory(path) ? titleOf(path) : "אטרקציות באילת");
}
