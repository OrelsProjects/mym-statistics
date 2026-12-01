import React from "react";
import { CATALOG, homeTiles, searchIndex } from "./catalog";
import { CategoryTile, SochnimHeader } from "./views";
import SearchBox from "./searchBox";

/** Agents' catalog home: copied from the public sochnim.net site. */
export default function SochnimHome() {
  const secs = homeTiles();
  const total = Object.keys(CATALOG.products).length;
  return (
    <div className="mx-auto flex w-full max-w-3xl flex-col gap-4 pb-10 font-heebo" dir="rtl">
      <SochnimHeader title="אתר סוכנים" subtitle={`${total} מוצרים ב־${secs.length} מדורים`} />
      <SearchBox items={searchIndex()} />
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
        {secs.map(s => <CategoryTile key={s.path} path={s.path} title={s.title} banner={s.image} text={s.text} />)}
      </div>
      <p className="pt-1 text-center text-xs font-semibold text-[#94A3B8]">התוכן הועתק מהדפים הפומביים של sochnim.net ({CATALOG.fetchedAt.split("-").reverse().join("/")}). ללא מחירי סוכן.</p>
    </div>
  );
}
