import React from "react";
import { notFound } from "next/navigation";
import { allCatalogPaths } from "../catalog";
import { PathView } from "../pages";
import { applyConsumerPrices } from "@/lib/catalogPrices/server";

export const dynamicParams = false;
export const revalidate = 300;

export function generateStaticParams() {
  return allCatalogPaths().map(p => ({ slug: p.split("/").filter(Boolean).slice(1) }));
}

export default async function SochnimPath({ params }: { params: { slug: string[] } }) {
  await applyConsumerPrices();
  const path = "/sochnim/" + params.slug.map(decodeURIComponent).join("/");
  const view = await PathView({ path });
  if (!view) notFound();
  return view;
}
