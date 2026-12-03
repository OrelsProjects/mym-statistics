import React from "react";
import { CATALOG, CATALOG_SHARE_TOKEN, getCategory, getInfoByPath, getProductByPath, homeTiles, searchIndex, titleOf } from "./catalog";
import { CategoryTile, CategoryView, Crumbs, InfoView, ProductDetail, SochnimHeader } from "./views";
import SearchBox from "./searchBox";
import { packageItems } from "./packageItems";

/** Catalog home. `base` set = public copy (/c/<token>): links stay inside it, no share-the-catalog button. */
export function HomeView({ base }: { base?: string }) {
  const secs = homeTiles();
  const total = Object.keys(CATALOG.products).length;
  return (
    <div className="mx-auto flex w-full max-w-3xl flex-col gap-4 pb-10 font-heebo" dir="rtl">
      <SochnimHeader title="אתר סוכנים" subtitle={`${total} מוצרים ב־${secs.length} מדורים`} />
      <SearchBox
        items={searchIndex()}
        base={base}
        packageItems={packageItems()}
        shareToken={base ? undefined : CATALOG_SHARE_TOKEN}
        shareTitle="אתר סוכנים"
      />
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
        {secs.map(s => <CategoryTile key={s.path} path={s.path} title={s.title} banner={s.image} text={s.text} base={base} />)}
      </div>
      {!base && (
        <div className="flex flex-wrap justify-center gap-2">
          <a href="/package-quotes" className="rounded-full bg-white px-4 py-2 text-sm font-extrabold text-[#C2410C] ring-1 ring-[#FED7AA]">📄 בקשות הצעת מחיר</a>
          <a href="/catalog-prices" className="rounded-full bg-white px-4 py-2 text-sm font-extrabold text-[#C2410C] ring-1 ring-[#FED7AA]">💲 מחירונים</a>
          <a href="/agent-codes" className="rounded-full bg-white px-4 py-2 text-sm font-extrabold text-[#C2410C] ring-1 ring-[#FED7AA]">🔑 קודי סוכנים</a>
        </div>
      )}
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
