import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { seoForPath } from "../catalog";
import { deepsiamShare } from "@/lib/deepsiamOg";
import { PathView } from "../pages";

// ~1,500 pages: rendered on first visit and then cached, instead of all at build time.
export const dynamicParams = true;
export const revalidate = false;
export function generateStaticParams() {
  return [];
}

export function generateMetadata({ params }: { params: { slug: string[] } }): Metadata {
  const seo = seoForPath("/deepsiam/" + params.slug.map(decodeURIComponent).join("/"));
  if (!seo) return {};
  const path = "/deepsiam/" + params.slug.map(decodeURIComponent).join("/");
  const { meta } = deepsiamShare(path, seo.title, seo.description);
  return { title: { absolute: seo.title }, description: seo.description, ...meta };
}

export default function DeepSiamPath({ params }: { params: { slug: string[] } }) {
  const path = "/deepsiam/" + params.slug.map(decodeURIComponent).join("/");
  const view = PathView({ path });
  if (!view) notFound();
  return view;
}
