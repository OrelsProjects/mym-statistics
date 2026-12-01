import React from "react";
import { notFound } from "next/navigation";
import { CATALOG, INFO, PRODUCTS, getCategory, getInfoByPath, getProductByPath, titleOf } from "../catalog";
import { CategoryView, Crumbs, InfoView, ProductDetail, SochnimHeader } from "../views";

export const dynamicParams = false;

export function generateStaticParams() {
  const paths = [...Object.values(CATALOG.categories).filter(c => !c.missing).map(c => c.path), ...PRODUCTS.map(p => p.path), ...INFO.map(i => i.path)];
  return paths.map(p => ({ slug: p.split("/").filter(Boolean).slice(1) }));
}

export default function SochnimPath({ params }: { params: { slug: string[] } }) {
  const path = "/sochnim/" + params.slug.map(decodeURIComponent).join("/");
  const product = getProductByPath(path);
  const category = getCategory(path);
  if (product) {
    return (
      <div className="mx-auto flex w-full max-w-3xl flex-col gap-3 pb-10 font-heebo" dir="rtl">
        <Crumbs path={path} />
        <ProductDetail p={product} />
      </div>
    );
  }
  const info = getInfoByPath(path);
  if (info) {
    return (
      <div className="mx-auto flex w-full max-w-3xl flex-col gap-3 pb-10 font-heebo" dir="rtl">
        <Crumbs path={path} />
        <SochnimHeader title={info.title} small />
        <InfoView i={info} />
      </div>
    );
  }
  if (!category || category.missing) notFound();
  const title = titleOf(path);
  return (
    <div className="mx-auto flex w-full max-w-3xl flex-col gap-3 pb-10 font-heebo" dir="rtl">
      <Crumbs path={path} />
      <SochnimHeader title={title} small />
      <CategoryView c={category} title={title} />
    </div>
  );
}
