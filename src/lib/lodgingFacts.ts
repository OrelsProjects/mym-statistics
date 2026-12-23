/** Confirmed Eilat lodging facts used by /lodging, unit pages, JSON-LD and overlapping guides. */

export const CLUB_ADDRESS = {
  streetAddress: "חוף אלמוג, סמטת טורקיז 2",
  addressLocality: "אילת",
  addressCountry: "IL",
} as const;

export const RAKEFET_ADDRESS = {
  streetAddress: "משעול רקפת 3",
  addressLocality: "אילת",
  addressCountry: "IL",
} as const;

export const AGAS_ADDRESS = {
  streetAddress: "מערב 7",
  addressLocality: "אילת",
  addressCountry: "IL",
} as const;

export const CENTRAL_PARK_POSTAL = {
  streetAddress: "גן בנימין 20",
  addressLocality: "אילת",
  postalCode: "8801428",
  addressCountry: "IL",
} as const;

export const GOLF_ADDRESS = {
  streetAddress: "גן בנימין 12",
  addressLocality: "אילת",
  addressCountry: "IL",
} as const;

export const PRIVATE_CHECK_IN = "15:00";
export const PRIVATE_CHECK_OUT = "11:00";
export const FAMILY_SUITE_GUESTS = 12;
export const APARTMENT_OPERATOR = "דיפ תיירות מדבר";

export const SUN_AND_VIEW_POLICY = {
  checkIn: "15:00–23:00",
  checkOut: "11:00 כולל שבתות וחגים",
  cancellation:
    "ביטול חינם עד 5 ימים לפני ההגעה. ביטול במהלך 5 הימים שלפני ההגעה, או אי-הגעה, מחויב בסך המחיר הכולל של ההזמנה.",
  prepayment: "במהלך 5 הימים שלפני ההגעה תחויבו במקדמה בסך המחיר הכולל של ההזמנה.",
  houseRules:
    "לקראת ההגעה נשלח אימייל לצ'ק-אין אונליין. אין כניסה לבעלי חיים. הזמנה מגיל 24 ומעלה. העישון אסור בהחלט, וקנס העישון בדירה הוא 1,000 ₪.",
} as const;

export const DIVER_GOLD = { list: 196, course: 98 } as const;
export const DIVER_SAVINGS = { list: 196, course: 149 } as const;

export function postalAddress(streetAddress: string, postalCode?: string) {
  return {
    "@type": "PostalAddress" as const,
    streetAddress,
    addressLocality: "אילת",
    ...(postalCode ? { postalCode } : {}),
    addressCountry: "IL",
  };
}
