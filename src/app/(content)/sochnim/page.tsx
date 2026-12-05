import React from "react";
import { HomeView } from "./pages";
import { applyConsumerPrices } from "@/lib/catalogPrices/server";
import type { Metadata } from "next";
import { HOME_SEO } from "./catalog";

export const revalidate = 300;

export function generateMetadata(): Metadata {
  const title = HOME_SEO.seoTitle;
  const description = HOME_SEO.metaDescription;
  return { title: { absolute: title }, description, openGraph: { title, description, siteName: "הסוכנים", locale: "he_IL" } };
}

/** Agents' catalog home: copied from the public sochnim.net site. */
export default async function SochnimHome() {
  await applyConsumerPrices();
  return <HomeView />;
}
