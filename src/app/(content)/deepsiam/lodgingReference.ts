/**
 * Shared lodging-booking constants. No catalog import, so client pages can use this without bundling the catalog.
 * Set to true to show /deepsiam/lodging-booking and its entry buttons again. The module code stays either way.
 */
export const LODGING_BOOKING_ENABLED = true;

export type LodgingKind = "dive" | "private";

export interface LodgingUnit {
  id: string;
  kind: LodgingKind;
  name: string;
  path: string;
  note: string;
  /** Paragraphs from the catalog page. Shown only in the details panel. */
  description: string[];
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
export const CERT_LEVELS = ["ללא הסמכה", "מים פתוחים", "מתקדם", "הצלה ומעלה"] as const;
export type CertLevel = (typeof CERT_LEVELS)[number];

export function nis(n: number) {
  return "₪" + Math.round(n).toLocaleString("he-IL");
}

const HE_MONTHS = ["ינואר", "פברואר", "מרץ", "אפריל", "מאי", "יוני", "יולי", "אוגוסט", "ספטמבר", "אוקטובר", "נובמבר", "דצמבר"];
const HE_DAYS = ["ראשון", "שני", "שלישי", "רביעי", "חמישי", "שישי", "שבת"];

/** Hebrew civil date. Weekday is Sunday-first, matching the booking calendar. */
export function formatHebrewDate(iso: string): string {
  const [y, m, d] = iso.split("-").map(Number);
  if (!y || !m || !d) return iso;
  const date = new Date(y, m - 1, d, 12);
  return `יום ${HE_DAYS[date.getDay()]}, ${d} ב${HE_MONTHS[m - 1]} ${y}`;
}

export function lodgingReference(id: string) {
  const compact = id.replace(/[^a-zA-Z0-9]/g, "");
  return "DS-" + compact.slice(0, 8).toUpperCase();
}

export function whatsappHref(text: string) {
  return `${CLUB_WA}?text=${encodeURIComponent(text)}`;
}

/** Israeli mobile: 05X-XXXXXXX, or the same number with a 972 prefix. Landlines are not accepted. */
export function isIsraeliMobile(raw: string): boolean {
  let digits = raw.replace(/\D/g, "");
  if (digits.startsWith("972")) digits = `0${digits.slice(3)}`;
  return /^05(?:0|1|2|3|4|5|8)\d{7}$/.test(digits);
}

/** Guest-facing WhatsApp text for Itzik. Bold labels are WhatsApp formatting. */
export function lodgingOrderText(input: {
  kind: LodgingKind;
  unitName: string;
  checkIn: string;
  checkOut: string;
  nights: number;
  name: string;
  phone: string;
}): string {
  const property = input.kind === "dive" ? "לינה באילת — לינת צוללים" : "לינה באילת — לינה פרטית";
  return [
    "*בקשת לינה חדשה – דיפ סיאם*",
    "",
    `*נכס:* ${property}`,
    `*יחידה:* ${input.unitName}`,
    `*כניסה:* ${formatHebrewDate(input.checkIn)}`,
    `*יציאה:* ${formatHebrewDate(input.checkOut)}`,
    `*לילות:* ${input.nights}`,
    `*שם:* ${input.name}`,
    `*טלפון:* ${input.phone}`,
  ].join("\n");
}

export function isCertLevel(v: string): v is CertLevel {
  return (CERT_LEVELS as readonly string[]).includes(v);
}
