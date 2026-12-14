import type { Metadata } from "next";
import { redirect } from "next/navigation";
import LodgingBooking from "../LodgingBooking";
import { lodgingUnits } from "../lodgingUnits";
import { LODGING_BOOKING_ENABLED } from "../lodgingReference";

const TITLE = "הזמנת לינה באילת | מועדון צלילה דיפ סיאם";
const DESCRIPTION = "בקשת לינה באילת דרך דיפ סיאם: לינת צוללים ולינה פרטית. בוחרים תאריכים ויחידה באתר, והמועדון מאשר זמינות ומחיר.";

export const metadata: Metadata = {
  title: { absolute: TITLE },
  description: DESCRIPTION,
  applicationName: "דיפ סיאם",
  robots: { index: false, follow: false },
  openGraph: {
    title: TITLE,
    description: DESCRIPTION,
    siteName: "דיפ סיאם",
    locale: "he_IL",
  },
  twitter: {
    title: TITLE,
    description: DESCRIPTION,
  },
};

export default function LodgingBookingPage({ searchParams }: { searchParams?: { unit?: string } }) {
  if (!LODGING_BOOKING_ENABLED) redirect("/deepsiam/promotions");
  return <LodgingBooking units={lodgingUnits()} initialUnitId={searchParams?.unit ?? null} />;
}
