/**
 * Deterministic lodging booking answers.
 * Every unit has its own booking link on the product page. Links come only from site data.
 */
import { suites, centralParkStays, extraPrivateStays, diverStays, type StayCard } from "@/lib/lodgingSite";

export const LODGING_PAGE = "https://www.0542444505.com/lodging";
const SITE = "https://www.0542444505.com";

export const GENERIC_LODGING_BOOKING =
  `כל אפשרויות הלינה כאן: ${LODGING_PAGE}\nבכל יחידה יש קישור להזמנה.`;

const norm = (text: string) =>
  text
    .replace(/[\u2066-\u2069]/g, "")
    .toLowerCase()
    .replace(/['"`׳״’‘”“]/g, "")
    .replace(/[־–—]/g, "-")
    .replace(/\s+/g, " ")
    .trim();

const LODGING_ASK =
  /לינה|ללון|לנים|אירוח|ויל(?:ה|ת)|סוויט|דיר(?:ה|ות)|צימר|סטודיו|רקפת|אגס|סנטרל\s*פארק|התמרים|גולף\s*רזידנס|אבני\s*החושן|שוהם|ים\s*סוף|לינת\s*(?:ה)?צוללים/;
const BOOKING = /איך\s+מזמינ|להזמין|הזמנה|לקבוע|קישור\s+להזמנה/;
const GENERIC_AVAIL = /יש\s+לכם|יש\s+|זמינ|פנוי|מקום/;
const LIVE_GROUP = /רקפת|אגס|לינת\s*(?:ה)?צוללים|סנטרל\s*פארק|התמרים|גולף\s*רזידנס|אבני\s*החושן|שוהם|ים\s*סוף/;
const KEEP_EXISTING = /איפה|כתובת|מיקום|כניסה|יציאה|שעת|check.?in|check.?out/;
const COURSE_LIKE = /קורס|ריטריט|סדנ|התמחו|צלילה\s+חופשית|גלמפינג/;
const HAS_DATE = /\d{1,2}[./-]\d{1,2}|היום|מחר|מחרתיים|לילות|לילה/;

function allStays(): StayCard[] {
  return [...suites(), ...centralParkStays(), ...extraPrivateStays(), ...diverStays()];
}

function absUrl(path: string | null | undefined): string | null {
  if (!path) return null;
  if (/^https?:\/\//.test(path)) return path;
  if (path.startsWith("/")) return SITE + path;
  return null;
}

/** Product page first, because the booking button lives on the unit itself. */
export function stayProductUrl(stay: StayCard): string | null {
  return absUrl(stay.detailHref) ?? absUrl(stay.buyHref);
}

function aliasesOf(stay: StayCard): string[] {
  const name = stay.name.replace(/\s+/g, " ").trim().toLowerCase();
  const head = name.split("–")[0]?.trim() ?? name;
  return Array.from(new Set([name, head].filter(a => a.length >= 3)));
}

/** A single named unit, or null when none or more than one match. */
export function namedStay(question: string): StayCard | null {
  const t = norm(question);
  if (/סטודיו\s*רקפת/.test(t)) return suites().find(s => /סטודיו רקפת/.test(s.name)) ?? null;
  if (/גארדן\s*רקפת|סוויטת\s*גארדן(?!\s*סנטרל)/.test(t)) return suites().find(s => /גארדן רקפת/.test(s.name)) ?? null;
  if (/(?:יחידת\s*)?אגס/.test(t) && !/סנטרל/.test(t)) return suites().find(s => /אגס/.test(s.name)) ?? null;
  if (/משפחה\s*רקפת|סוויטת\s*משפחה\s*רקפת/.test(t)) return suites().find(s => /משפחה רקפת/.test(s.name)) ?? null;
  if (/התמרים\s*13/.test(t)) return extraPrivateStays().find(s => /התמרים 13/.test(s.name)) ?? null;
  if (/גולף\s*רזידנס\s*3(?!\d)/.test(t)) return extraPrivateStays().find(s => /גולף רזידנס 3/.test(s.name)) ?? null;
  if (/גולף\s*רזידנס\s*5/.test(t)) return extraPrivateStays().find(s => /גולף רזידנס 5/.test(s.name)) ?? null;
  if (/גולף\s*רזידנס\s*8/.test(t)) return extraPrivateStays().find(s => /גולף רזידנס 8/.test(s.name)) ?? null;
  if (/אבני\s*החושן\s*38\.3/.test(t)) return extraPrivateStays().find(s => /38\.3/.test(s.name)) ?? null;
  if (/אבני\s*החושן\s*38\.4/.test(t)) return extraPrivateStays().find(s => /38\.4/.test(s.name)) ?? null;
  if (/אבני\s*החושן\s*3(?!\d)/.test(t)) return extraPrivateStays().find(s => /אבני החושן 3 /.test(s.name + " ")) ?? null;
  if (/לינת\s*(?:ה)?צוללים\s*זהב|חבילת\s*(?:ה)?זהב/.test(t)) return diverStays().find(s => /זהב/.test(s.name)) ?? null;
  if (/לינת\s*(?:ה)?צוללים\s*חיסכון|חבילת\s*(?:ה)?חיסכון/.test(t)) return diverStays().find(s => /חיסכון/.test(s.name)) ?? null;
  const hits = allStays().filter(stay => aliasesOf(stay).some(alias => t.includes(alias)));
  return hits.length === 1 ? hits[0] : null;
}

function unitReply(stay: StayCard): string {
  const url = stayProductUrl(stay);
  if (!url) return GENERIC_LODGING_BOOKING;
  return `להזמנה בקישור של היחידה:\n${url}`;
}

const DESCRIBE = /מה זה|מהי |מהו |ספר(?:י|ו)?(?: לי)? על|תיאור|תאר(?:י|ו)? /;
const AVAIL_OR_BOOK = /זמינ|פנוי|יש מקום|תאריכ|להזמין|הזמנה|\d{1,2}[./-]\d{1,2}/;

/** Description questions about a named unit: facts and the product link first, then offer an availability check. */
export function lodgingDescriptionAnswer(question: string): string | null {
  const t = norm(question);
  if (!DESCRIBE.test(t) || AVAIL_OR_BOOK.test(t) || COURSE_LIKE.test(t)) return null;
  const stay = namedStay(question);
  if (!stay) return null;
  const url = stayProductUrl(stay);
  const note = stay.priceNote ? ` ${stay.priceNote}` : "";
  return `${stay.summary}${note}${url ? `\n${url}` : ""}\nאם תרצו, אפשר לבדוק זמינות לפי תאריכים.`;
}

/**
 * Booking/availability questions that the live date flows did not already answer.
 * Null means the existing flow continues.
 */
export function lodgingBookingAnswer(question: string): string | null {
  const t = norm(question);
  if (!t || COURSE_LIKE.test(t) || KEEP_EXISTING.test(t)) return null;
  if (!LODGING_ASK.test(t)) return null;
  // Dated live checks, and undated availability for units that already ask for dates, stay on the existing flow.
  if (HAS_DATE.test(t) && /זמינ|פנוי|מקום|מחיר|עולה/.test(t)) return null;
  if (!BOOKING.test(t) && LIVE_GROUP.test(t) && /זמינ|פנוי|מקום/.test(t)) return null;
  if (!BOOKING.test(t) && !GENERIC_AVAIL.test(t)) return null;
  const stay = namedStay(question);
  if (stay) return unitReply(stay);
  return GENERIC_LODGING_BOOKING;
}

const LEAK = /הפנו אותי|הפנה לכפתור|אי אפשר לבדוק זמינות כאן|אמור שאי אפשר לבדוק/;

/** Replace a leaked model instruction with the lodging booking template. */
export function rewriteLodgingLeak(reply: string, question: string): string {
  if (!LEAK.test(reply)) return reply;
  return lodgingBookingAnswer(question) ?? GENERIC_LODGING_BOOKING;
}
