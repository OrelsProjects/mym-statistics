import type { Metadata } from "next";
import { jsonLdHtml } from "@/lib/seoJsonLd";
import {
  LODGING_CANONICAL,
  LODGING_DESCRIPTION,
  LODGING_NAME,
  LODGING_OG_DESCRIPTION,
  LODGING_TITLE,
  lodgingCoverImages,
  lodgingJsonLd,
} from "@/lib/lodgingSite";
import { SITE_ORIGIN } from "@/lib/agentsSeo";
import { centralParkNightlyPrices } from "@/app/(content)/deepsiam/centralParkPrices";
import { LodgingHome } from "./LodgingHome";

function abs(src: string): string {
  return src.startsWith("http") ? src : `${SITE_ORIGIN}${src.startsWith("/") ? src : `/${src}`}`;
}

const image = lodgingCoverImages()[0];

export const metadata: Metadata = {
  applicationName: LODGING_NAME,
  title: { absolute: LODGING_TITLE },
  description: LODGING_DESCRIPTION,
  robots: { index: true, follow: true },
  alternates: { canonical: LODGING_CANONICAL },
  icons: {
    icon: [
      { url: "/favicon-360.svg", type: "image/svg+xml" },
      { url: "/favicon-360.png", sizes: "96x96", type: "image/png" },
    ],
  },
  openGraph: {
    type: "website",
    url: LODGING_CANONICAL,
    siteName: LODGING_NAME,
    locale: "he_IL",
    title: { absolute: LODGING_TITLE },
    description: LODGING_OG_DESCRIPTION,
    ...(image ? { images: [{ url: abs(image), alt: LODGING_NAME }] } : {}),
  },
  twitter: {
    card: "summary_large_image",
    title: { absolute: LODGING_TITLE },
    description: LODGING_OG_DESCRIPTION,
    ...(image ? { images: [abs(image)] } : {}),
  },
};

export const revalidate = 900;

export default async function LodgingPage() {
  const prices = await centralParkNightlyPrices();
  return (
    <>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: jsonLdHtml(lodgingJsonLd(prices)) }} />
      <LodgingHome prices={prices} />
    </>
  );
}
