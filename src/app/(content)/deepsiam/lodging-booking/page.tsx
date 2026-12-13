import type { Metadata } from "next";
import LodgingBooking from "../LodgingBooking";
import { lodgingUnits } from "../lodgingUnits";

const TITLE = "הזמנת לינה באילת | מועדון צלילה דיפ סיאם";
const DESCRIPTION = "בקשת לינה באילת דרך Deep Siam: לינת צוללים ולינה פרטית. בוחרים תאריכים ויחידה באתר, והמועדון מאשר זמינות ומחיר.";

export const metadata: Metadata = {
  title: { absolute: TITLE },
  description: DESCRIPTION,
  robots: { index: false, follow: false },
};

export default function LodgingBookingPage({ searchParams }: { searchParams?: { unit?: string } }) {
  return <LodgingBooking units={lodgingUnits()} initialUnitId={searchParams?.unit ?? null} />;
}
