/**
 * Shared lodging-booking constants. No catalog import, so client pages can use this without bundling the catalog.
 * Set to true to show /deepsiam/lodging-booking and its entry buttons again. The module code stays either way.
 */
export const LODGING_BOOKING_ENABLED = false;

export type LodgingKind = "dive" | "private";

export interface LodgingUnit {
  id: string;
  kind: LodgingKind;
  name: string;
  path: string;
  note: string;
  images: string[];
  amenities: string[];
  /** Published list price, whole shekels. Diver lodging only. */
  listPrice: number | null;
  /** Published package price (חבילת זהב / חבילת חיסכון), whole shekels. Diver lodging only. */
  packagePrice: number | null;
  packageLabel: string | null;
  /** External checkout. Diver lodging → deepsiam.co.il. Private → the promotions booking frame. */
  buyUrl: string | null;
  buyLabel: string;
}

export const CLUB_WA = "https://wa.me/972542444505";
export const CLUB_TEL = "tel:0542444505";
export const MIN_NIGHTS = 2;
export const CERT_LEVELS = ["ללא הסמכה", "Open Water", "Advanced", "Rescue ומעלה"] as const;
export type CertLevel = (typeof CERT_LEVELS)[number];

export function nis(n: number) {
  return "₪" + Math.round(n).toLocaleString("he-IL");
}

export function lodgingReference(id: string) {
  const compact = id.replace(/[^a-zA-Z0-9]/g, "");
  return "DS-" + compact.slice(0, 8).toUpperCase();
}

export function whatsappHref(text: string) {
  return `${CLUB_WA}?text=${encodeURIComponent(text)}`;
}

export function isCertLevel(v: string): v is CertLevel {
  return (CERT_LEVELS as readonly string[]).includes(v);
}
