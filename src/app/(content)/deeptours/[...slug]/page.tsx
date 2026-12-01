import React from "react";
import { notFound } from "next/navigation";
import { DT, DT_INFO, DT_PRODUCTS, dtCategoryByPath, dtInfoByPath, dtProductByPath } from "../catalog";
import { DtCategoryView, DtCrumbs, DtHeader, DtInfoView, DtProductDetail } from "../views";

export const dynamicParams = false;

export function generateStaticParams() {
  const paths = [...Object.values(DT.categories).map(c => c.path), ...DT_PRODUCTS.map(p => p.path), ...DT_INFO.map(i => i.path)];
  return paths.map(p => ({ slug: p.split("/").filter(Boolean).slice(1) }));
}

export default function DeeptoursPath({ params }: { params: { slug: string[] } }) {
  const path = "/deeptours/" + params.slug.join("/");
  const wrap = (node: React.ReactNode) => <div className="mx-auto flex w-full max-w-3xl flex-col gap-3 pb-10 font-heebo" dir="rtl">{node}</div>;
  const p = dtProductByPath(path);
  if (p) return wrap(<><DtCrumbs path={path} /><DtProductDetail p={p} /></>);
  const c = dtCategoryByPath(path);
  if (c) return wrap(<><DtCrumbs path={path} /><DtHeader title={c.title} small /><DtCategoryView c={c} /></>);
  const i = dtInfoByPath(path);
  if (i) return wrap(<><DtCrumbs path={path} /><DtHeader title={i.title} small /><DtInfoView i={i} /></>);
  notFound();
}
