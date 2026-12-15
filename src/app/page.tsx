import type { Metadata } from "next";
import { EilatHome } from "@/app/home/EilatHome";
import { removedItemIds } from "@/lib/removedCatalogItems.server";
import { jsonLdHtml } from "@/lib/seoJsonLd";
import {
  HOME_CANONICAL,
  HOME_DESCRIPTION,
  HOME_NAME,
  HOME_OG_DESCRIPTION,
  HOME_TITLE,
  homeJsonLd,
  homeSearch,
} from "@/lib/homePage";
import { homeOgImage } from "@/lib/defaultOg";

export const metadata: Metadata = {
  applicationName: HOME_NAME,
  title: { absolute: HOME_TITLE },
  description: HOME_DESCRIPTION,
  robots: { index: true, follow: true },
  alternates: { canonical: HOME_CANONICAL },
  icons: {
    icon: [
      { url: "/favicon-360.svg", type: "image/svg+xml" },
      { url: "/favicon-360.png", sizes: "96x96", type: "image/png" },
    ],
  },
  appleWebApp: {
    capable: true,
    statusBarStyle: "default",
    title: HOME_NAME,
  },
  openGraph: {
    type: "website",
    url: HOME_CANONICAL,
    siteName: HOME_NAME,
    locale: "he_IL",
    title: { absolute: HOME_TITLE },
    description: HOME_OG_DESCRIPTION,
    images: [homeOgImage],
  },
  twitter: {
    card: "summary_large_image",
    title: { absolute: HOME_TITLE },
    description: HOME_OG_DESCRIPTION,
    images: [homeOgImage],
  },
};

type HomeProps = { searchParams?: { q?: string | string[] } };

function queryOf(searchParams: HomeProps["searchParams"]): string {
  const raw = searchParams?.q;
  return (Array.isArray(raw) ? raw[0] : raw) ?? "";
}

/**
 * Public front door. The old cookie-aware 307 (staff → /messages, everyone else →
 * the agents catalog) is gone: https://www.0542444505.com/ answers 200 with this page.
 */
export default async function Home({ searchParams }: HomeProps) {
  const raw = queryOf(searchParams);
  const removed = raw.trim().length >= 2 ? await removedItemIds() : new Set<string>();
  const found = homeSearch(raw, removed);
  return (
    <>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: jsonLdHtml(homeJsonLd()) }} />
      <EilatHome query={found.query} hits={found.hits} total={found.total} tooShort={found.tooShort} />
    </>
  );
}
