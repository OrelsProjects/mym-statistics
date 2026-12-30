/**
 * Livo reseller properties used by /lodging booking buttons and the welcome chat.
 * The reseller key stays on the server (LIVO_RESELLER_KEY) and is never placed in these URLs.
 */

export const LIVO_SITE = "site1";
export const LIVO_BOOKING_ORIGIN = "https://www.livostay.com";

export type LivoProperty = {
  code: string;
  /** Guest-facing Hebrew name. Mapped site units keep the site name. */
  name: string;
  /** Null when capacity depends on the room type (Central Park suites). */
  maxGuests: number | null;
  hostApproval: boolean;
  /** Most properties are a single apartment; room type __standard is shown as הדירה כולה. */
  wholeApartment: boolean;
  /** /lodging apartment slug when this property is listed on the site. */
  siteSlug?: string;
};

export const LIVO_PROPERTIES: readonly LivoProperty[] = [
  { code: "centralpark", name: "סנטרל פארק", maxGuests: null, hostApproval: false, wholeApartment: false },
  { code: "golfresidence", name: "גולף רזידנס 3", maxGuests: 6, hostApproval: true, wholeApartment: true, siteSlug: "golf-residence-3" },
  { code: "golfresidence-b8", name: "גולף רזידנס 8", maxGuests: 7, hostApproval: false, wholeApartment: true, siteSlug: "golf-residence-8" },
  { code: "golfresidence-d5", name: "גולף רזידנס 5", maxGuests: 8, hostApproval: false, wholeApartment: true, siteSlug: "golf-residence-5" },
  { code: "shoham28", name: "שוהם 28", maxGuests: 7, hostApproval: false, wholeApartment: true },
  { code: "avnei-hachoshen-3", name: "אבני החושן 3", maxGuests: 9, hostApproval: false, wholeApartment: true, siteSlug: "avnei-hahoshen-3" },
  { code: "avnei-hachoshen-38-3", name: "אבני החושן 38.3", maxGuests: 8, hostApproval: false, wholeApartment: true, siteSlug: "avnei-hahoshen-38-3" },
  { code: "avnei-hachoshen-38-4", name: "אבני החושן 38.4", maxGuests: 8, hostApproval: false, wholeApartment: true, siteSlug: "avnei-hahoshen-38-4" },
  { code: "yam-suf-10", name: "ים סוף 10", maxGuests: 5, hostApproval: false, wholeApartment: true },
  { code: "yam-suf-8", name: "ים סוף 8", maxGuests: 4, hostApproval: false, wholeApartment: true },
  { code: "hatmarim-mountain-view", name: "התמרים 13", maxGuests: 8, hostApproval: false, wholeApartment: true, siteSlug: "hatmarim-13" },
  { code: "hatmarim-sea-view", name: "התמרים נוף לים", maxGuests: 6, hostApproval: false, wholeApartment: true },
];

export const APARTMENT_LIVO_CODE: Record<string, string> = Object.fromEntries(
  LIVO_PROPERTIES.filter(p => p.siteSlug).map(p => [p.siteSlug!, p.code]),
);

export function livoPropertyByCode(code: string): LivoProperty | null {
  return LIVO_PROPERTIES.find(p => p.code === code) ?? null;
}

export function livoCodeForApartment(slug: string): string | null {
  return APARTMENT_LIVO_CODE[slug] ?? null;
}

/** Public guest booking page. Same pattern as Central Park: /b/<code>?s=site1 */
export function livoBookingPage(code: string): string {
  return `${LIVO_BOOKING_ORIGIN}/b/${encodeURIComponent(code)}?s=${LIVO_SITE}`;
}

export function livoFitsGuests(property: LivoProperty, guests: number): boolean {
  return property.maxGuests == null || guests <= property.maxGuests;
}

export const GOLF_HOST_APPROVAL_NOTE =
  "בגולף רזידנס ההזמנה עוברת לאישור המארח: נתפסת מסגרת על הכרטיס, והחיוב נעשה רק אחרי האישור, עד 24 שעות.";
