import React from "react";
import { DT, DT_INFO, DT_PRODUCTS, dtSearchIndex, dtTopGroups, dtUncategorized } from "./catalog";
import { DtCard, DtHeader, DtInfoLink, DtTile } from "./views";
import SearchBox from "../sochnim/searchBox";

/** Deep Tours home: copied from the public deeptours.co.il site. */
export default function DeeptoursHome() {
  const groups = dtTopGroups();
  const loose = dtUncategorized();
  const routes = DT_INFO.filter(i => i.kind === "route");
  const pages = DT_INFO.filter(i => i.kind === "page");
  return (
    <div className="mx-auto flex w-full max-w-3xl flex-col gap-4 pb-10 font-heebo" dir="rtl">
      <DtHeader title="דיפ טורס" subtitle={`${DT_PRODUCTS.length} אטרקציות ב־${groups.length} קטגוריות ראשיות`} />
      <SearchBox items={dtSearchIndex()} />
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">{groups.map(c => <DtTile key={c.id} c={c} />)}</div>
      {loose.length > 0 && (
        <section className="flex flex-col gap-3">
          <h2 className="px-1 text-lg font-black text-[#0F172A]">אטרקציות נוספות <span className="text-sm font-bold text-[#94A3B8]">(ללא קטגוריה באתר המקורי)</span></h2>
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">{loose.map(p => <DtCard key={p.id} p={p} />)}</div>
        </section>
      )}
      {routes.length > 0 && (
        <section className="flex flex-col gap-2">
          <h2 className="px-1 text-lg font-black text-[#0F172A]">מידע ומסלולים בים ובהרים</h2>
          {routes.map(i => <DtInfoLink key={i.id} i={i} />)}
        </section>
      )}
      {pages.length > 0 && (
        <section className="flex flex-col gap-2">
          <h2 className="px-1 text-lg font-black text-[#0F172A]">עוד באתר</h2>
          {pages.map(i => <DtInfoLink key={i.id} i={i} />)}
        </section>
      )}
      <p className="pt-1 text-center text-xs font-semibold text-[#94A3B8]">התוכן הועתק מהדפים הפומביים של deeptours.co.il ({DT.fetchedAt.split("-").reverse().join("/")}).</p>
    </div>
  );
}
