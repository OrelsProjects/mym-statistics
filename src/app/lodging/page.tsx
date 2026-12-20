import type { Metadata } from "next";
import { jsonLdHtml } from "@/lib/seoJsonLd";
import {
  LODGING_CANONICAL,
  LODGING_DESCRIPTION,
  LODGING_NAME,
  LODGING_OG_DESCRIPTION,
  LODGING_TITLE,
  lodgingJsonLd,
} from "@/lib/lodgingSite";
import { lodgingOgImage } from "@/lib/defaultOg";
import { centralParkNightlyPrices } from "@/app/(content)/deepsiam/centralParkPrices";
import { LodgingHome } from "./LodgingHome";

export const metadata: Metadata = {
  applicationName: LODGING_NAME,
  title: { absolute: LODGING_TITLE },
  description: LODGING_DESCRIPTION,
  robots: { index: true, follow: true },
  alternates: { canonical: LODGING_CANONICAL },
  openGraph: {
    type: "website",
    url: LODGING_CANONICAL,
    siteName: LODGING_NAME,
    locale: "he_IL",
    title: { absolute: LODGING_TITLE },
    description: LODGING_OG_DESCRIPTION,
    images: [lodgingOgImage],
  },
  twitter: {
    card: "summary_large_image",
    title: { absolute: LODGING_TITLE },
    description: LODGING_OG_DESCRIPTION,
    images: [lodgingOgImage],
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
