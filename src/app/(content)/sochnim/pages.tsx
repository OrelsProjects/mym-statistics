import React from "react";
import { CATALOG, CATALOG_SHARE_TOKEN, getCategory, getInfoByPath, getProductByPath, homeTiles, searchIndex, titleOf } from "./catalog";
import { CategoryTile, CategoryView, Crumbs, InfoView, ProductDetail, SochnimHeader } from "./views";
import SearchBox from "./searchBox";
import { ShareButton } from "../prices/priceViews";

/** Catalog home. `base` set = public copy (/c/<token>): links stay inside it, no share-the-catalog button. */
export function HomeView({ base }: { base?: string }) {
  const secs = homeTiles();
  const total = Object.keys(CATALOG.products).length;
  return (
    <div className="mx-auto flex w-full max-w-3xl flex-col gap-4 pb-10 font-heebo" dir="rtl">
      <SochnimHeader title="אתר סוכנים" subtitle={`${total} מוצרים ב־${secs.length} מדורים`} />
      {!base && (
        <div className="flex items-center justify-between gap-3 rounded-2xl bg-white px-4 py-3 shadow-sm ring-1 ring-[#E2E8F0]">
          <span className="text-sm font-bold text-[#334155]">שיתוף כל אתר הסוכנים בקישור אחד</span>
          <ShareButton token={CATALOG_SHARE_TOKEN} title="אתר סוכנים" basePath="/c" label="שיתוף האתר" />
        </div>
      )}
      <SearchBox items={searchIndex()} base={base} />
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
        {secs.map(s => <CategoryTile key={s.path} path={s.path} title={s.title} banner={s.image} text={s.text} base={base} />)}
      </div>
      <p className="pt-1 text-center text-xs font-semibold text-[#94A3B8]">התוכן הועתק מהדפים הפומביים של sochnim.net ({CATALOG.fetchedAt.split("-").reverse().join("/")}). ללא מחירי סוכן.</p>
    </div>
  );
}

/** Category / product / info page for a /sochnim/... path; null if unknown. */
export function PathView({ path, base }: { path: string; base?: string }) {
  const wrap = (children: React.ReactNode) => <div className="mx-auto flex w-full max-w-3xl flex-col gap-3 pb-10 font-heebo" dir="rtl">{children}</div>;
  const product = getProductByPath(path);
  if (product) return wrap(<><Crumbs path={path} base={base} /><ProductDetail p={product} standalone={!!base} /></>);
  const info = getInfoByPath(path);
  if (info) return wrap(<><Crumbs path={path} base={base} /><SochnimHeader title={info.title} small /><InfoView i={info} /></>);
  const category = getCategory(path);
  if (!category || category.missing) return null;
  const title = titleOf(path);
  return wrap(<><Crumbs path={path} base={base} /><SochnimHeader title={title} small /><CategoryView c={category} title={title} base={base} /></>);
}

export function titleForPath(path: string) {
  return getProductByPath(path)?.name ?? getInfoByPath(path)?.title ?? (getCategory(path) ? titleOf(path) : "אתר סוכנים");
}
