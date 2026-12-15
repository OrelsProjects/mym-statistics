import type { Metadata } from "next";
import { redirect } from "next/navigation";
import LodgingBooking from "../LodgingBooking";
import { centralParkNightlyPrices } from "../centralParkPrices";
import { lodgingUnits } from "../lodgingUnits";
import { LODGING_BOOKING_ENABLED } from "../lodgingReference";
import { homeOgImage } from "@/lib/defaultOg";

const TITLE = "הזמנת לינה באילת | מועדון צלילה דיפ סיאם";
const DESCRIPTION = "בקשת לינה באילת דרך דיפ סיאם: לינת צוללים ולינה פרטית. בוחרים תאריכים ויחידה באתר, והמועדון מאשר זמינות ומחיר.";

export const metadata: Metadata = {
  title: { absolute: TITLE },
  description: DESCRIPTION,
  applicationName: "דיפ סיאם",
  robots: { index: false, follow: false },
  openGraph: {
    // absolute skips the site-wide "%s | Deep Siam" share-title template.
    title: { absolute: TITLE, default: TITLE, template: "%s" } as { default: string; template: string },
    description: DESCRIPTION,
    siteName: "דיפ סיאם",
    locale: "he_IL",
    images: [homeOgImage],
  },
  twitter: {
    card: "summary_large_image",
    title: { absolute: TITLE, default: TITLE, template: "%s" } as { default: string; template: string },
    description: DESCRIPTION,
    images: [homeOgImage],
  },
  appleWebApp: { title: "דיפ סיאם", capable: true, statusBarStyle: "default" },
};

export const revalidate = 900;

export default async function LodgingBookingPage({ searchParams }: { searchParams?: { unit?: string } }) {
  if (!LODGING_BOOKING_ENABLED) redirect("/deepsiam/promotions");
  const prices = await centralParkNightlyPrices();
  const units = lodgingUnits().map(unit => {
    const shekels = prices[unit.id];
    return shekels == null ? unit : { ...unit, listPrice: shekels };
  });
  return <LodgingBooking units={units} initialUnitId={searchParams?.unit ?? null} />;
}
