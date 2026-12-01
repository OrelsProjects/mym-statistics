import React from "react";
import { notFound } from "next/navigation";
import { allCatalogPaths } from "../catalog";
import { PathView } from "../pages";

export const dynamicParams = false;

export function generateStaticParams() {
  return allCatalogPaths().map(p => ({ slug: p.split("/").filter(Boolean).slice(1) }));
}

export default function SochnimPath({ params }: { params: { slug: string[] } }) {
  const path = "/sochnim/" + params.slug.map(decodeURIComponent).join("/");
  const view = PathView({ path });
  if (!view) notFound();
  return view;
}
