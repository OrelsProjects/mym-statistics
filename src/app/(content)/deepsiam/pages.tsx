import React from "react";
import { CATALOG, DEEPSIAM_CATALOG_TOKEN, HOME_SEO, ROOT, getCategory, getProductByPath, homeTiles, searchIndex, titleOf } from "./catalog";
import { CategoryTile, CategoryView, ContentBlocks, Crumbs, DeepSiamHeader, ProductDetail } from "./views";
import SearchBox from "../sochnim/searchBox";
import { ShareButton } from "../prices/priceViews";

/** Deep Siam home. `base` set = public copy (/c/<token>): links stay inside it, no share-the-site button. */
export function HomeView({ base }: { base?: string }) {
  const tiles = homeTiles();
  const total = Object.keys(CATALOG.products).length;
  return (
    <div className="mx-auto flex w-full max-w-3xl flex-col gap-4 pb-10 font-heebo" dir="rtl">
      <DeepSiamHeader title={HOME_SEO.h1} subtitle={`${total} מוצרים ב־${tiles.length} מדורים`} />
      {HOME_SEO.intro.length > 0 && (
        <section className="rounded-[1.5rem] bg-white px-4 py-4 ring-1 ring-[#E2E8F0]"><ContentBlocks blocks={HOME_SEO.intro} /></section>
      )}
      {!base && (
        <div className="flex justify-start">
          <ShareButton token={DEEPSIAM_CATALOG_TOKEN} title="דיפ סיאם" basePath="/c" label="שיתוף האתר" />
        </div>
      )}
      <SearchBox items={searchIndex()} base={base} root={ROOT} />
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
        {tiles.map(t => <CategoryTile key={t.path} path={t.path} title={t.title} banner={t.image} base={base} />)}
      </div>
      <p className="pt-1 text-center text-xs font-semibold text-[#94A3B8]">התוכן הועתק מהדפים הפומביים של deepsiam.co.il ({CATALOG.fetchedAt.split("-").reverse().join("/")}). מחירים רגילים בלבד, ללא מחירי סוכן.</p>
    </div>
  );
}

export function PathView({ path, base }: { path: string; base?: string }) {
  const wrap = (children: React.ReactNode) => <div className="mx-auto flex w-full max-w-3xl flex-col gap-3 pb-10 font-heebo" dir="rtl">{children}</div>;
  const product = getProductByPath(path);
  if (product) return wrap(<><Crumbs path={path} base={base} /><ProductDetail p={product} standalone={!!base} /></>);
  const category = getCategory(path);
  if (!category || category.missing) return null;
  const title = titleOf(path);
  return wrap(<><Crumbs path={path} base={base} /><DeepSiamHeader title={category.seo?.h1 ?? title} small /><CategoryView c={category} base={base} /></>);
}

export function titleForPath(path: string) {
  return getProductByPath(path)?.name ?? (getCategory(path) ? titleOf(path) : "דיפ סיאם");
}
