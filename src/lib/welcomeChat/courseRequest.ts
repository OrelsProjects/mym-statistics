/**
 * Course / specialty requests that name a date or ask to book, answered from the club course calendar.
 * A day inside a listed range counts as available. A bare day ("ל 3") is read in the month/year
 * already discussed. Bookable courses end with "תרצו להזמין?".
 */
import { COURSES_FOR_BOOKING, upcomingCourses, type CourseOccurrence } from "./courseCalendar";
import { bookingLinkForCourse } from "./booking";
import type { ChatTurn } from "./reply";
import { EN_COURSE_LABEL } from "./englishCopy";
import type { ChatLocale } from "./locale";
import { BOOK_QUESTION_EN } from "./copy";

const strip = (s: string) => s.replace(/[\u2066\u2069]/g, "");
const ltr = (s: string) => "\u2066" + s + "\u2069";
const WEEKDAYS = ["ראשון", "שני", "שלישי", "רביעי", "חמישי", "שישי", "שבת"];
const MONTHS: Record<string, number> = {
  ינואר: 1, פברואר: 2, מרץ: 3, מרס: 3, אפריל: 4, מאי: 5, יוני: 6, יולי: 7, אוגוסט: 8, ספטמבר: 9, אוקטובר: 10, נובמבר: 11, דצמבר: 12,
};

const pad = (n: number) => String(n).padStart(2, "0");
const dmy = (iso: string) => ltr(Number(iso.slice(8)) + "." + Number(iso.slice(5, 7)) + "." + iso.slice(0, 4));
const weekday = (iso: string) => WEEKDAYS[new Date(iso + "T12:00:00Z").getUTCDay()];

const EN_WEEKDAYS = ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"];
const EN_MONTHS: Record<string, number> = {
  january: 1, february: 2, march: 3, april: 4, may: 5, june: 6, july: 7, august: 8, september: 9, october: 10, november: 11, december: 12,
};

function rangeText(o: CourseOccurrence, locale: ChatLocale = "he"): string {
  if (locale === "en") {
    const start = dmy(o.start).replace(/[\u2066\u2069]/g, "");
    const end = dmy(o.end).replace(/[\u2066\u2069]/g, "");
    const a = EN_WEEKDAYS[new Date(o.start + "T12:00:00Z").getUTCDay()] + " " + start;
    return o.start === o.end ? a : a + " to " + EN_WEEKDAYS[new Date(o.end + "T12:00:00Z").getUTCDay()] + " " + end;
  }
  const a = "יום " + weekday(o.start) + " " + dmy(o.start);
  return o.start === o.end ? a : a + " עד יום " + weekday(o.end) + " " + dmy(o.end);
}

function yearOf(y: string | undefined, today: string): number {
  if (!y) return Number(today.slice(0, 4));
  const n = Number(y);
  return n < 100 ? 2000 + n : n;
}

type Found = { iso: string; month: number; year: number } | { day: number } | null;

/** Full date (d/m, d.m.yy, "3 בינואר") or a bare day. */
export function findDate(text: string, today: string): Found {
  const t = strip(text);
  let m = t.match(/(?<!\d)(\d{1,2})\s*[./]\s*(\d{1,2})(?:\s*[./]\s*(\d{2,4}))?(?!\d)/);
  if (m) {
    const d = Number(m[1]), mo = Number(m[2]);
    let y = yearOf(m[3], today);
    if (!m[3] && pad(mo) + "-" + pad(d) < today.slice(5)) y += 1;
    if (d >= 1 && d <= 31 && mo >= 1 && mo <= 12) return { iso: y + "-" + pad(mo) + "-" + pad(d), month: mo, year: y };
  }
  m = t.match(/(?<!\d)(\d{1,2})\s*(?:ל|ב)?(ינואר|פברואר|מרץ|מרס|אפריל|מאי|יוני|יולי|אוגוסט|ספטמבר|אוקטובר|נובמבר|דצמבר)(?:\s*(\d{4}))?/);
  if (!m) {
    const en = t.toLowerCase().match(/(?<!\d)(\d{1,2})\s+(january|february|march|april|may|june|july|august|september|october|november|december)(?:\s+(\d{4}))?/);
    if (en) {
      const d = Number(en[1]), mo = EN_MONTHS[en[2]];
      let y = en[3] ? Number(en[3]) : Number(today.slice(0, 4));
      if (!en[3] && pad(mo) + "-" + pad(d) < today.slice(5)) y += 1;
      return { iso: y + "-" + pad(mo) + "-" + pad(d), month: mo, year: y };
    }
  }
  if (m) {
    const d = Number(m[1]), mo = MONTHS[m[2]];
    let y = m[3] ? Number(m[3]) : Number(today.slice(0, 4));
    if (!m[3] && pad(mo) + "-" + pad(d) < today.slice(5)) y += 1;
    return { iso: y + "-" + pad(mo) + "-" + pad(d), month: mo, year: y };
  }
  const bare = t.replace(/כוכב\s*(?:1\s*\+\s*2|1|2|ראשון|שני|אחד ושניים)/g, " ");
  m = bare.match(/(?:^|\s)(?:ל|ב|ב-|ל-|בתאריך|תאריך)\s*(\d{1,2})(?!\d|\s*[+./]\s*\d|\s*\+)/) ?? bare.match(/^\s*(\d{1,2})\s*[?!.]?\s*$/);
  if (m && !/\d{3,}/.test(t)) {
    const d = Number(m[1]);
    if (d >= 1 && d <= 31) return { day: d };
  }
  return null;
}

const EN_COURSE_ASK: Record<string, RegExp> = {
  deep: /\bdeep(?: diver)?(?: specialty)?\b/i,
  nav: /\bnavigation(?: specialty)?\b/i,
  buoyancy: /\bbuoyancy(?: specialty)?\b/i,
  wreck: /\bwreck(?: specialty)?\b/i,
  night: /\bnight(?: diving)?(?: specialty)?\b/i,
  rescue: /\brescue(?: diver)?\b/i,
  scooter: /\bscooter(?: specialty)?\b/i,
  sidemount: /\bsidemount\b/i,
  search: /\bsearch and recovery\b/i,
  drysuit: /\bdry suit\b|\bdrysuit\b/i,
  nitrox: /\bnitrox\b/i,
  dm: /\bdivemaster\b|\bdive master\b/i,
  ai: /\bassistant instructor\b/i,
  ow12: /\b1\s*\+\s*2\b/i,
  ow1: /\b1-star\b|\bopen water\b/i,
  ow2: /\b2-star\b|\badvanced open water\b/i,
  idc: /\binstructor course\b/i,
  ccr: /\bclosed circuit\b|\bccr\b/i,
  tech: /\btechnical diving\b|\bintro to tech\b/i,
};

function coursesIn(text: string, locale: ChatLocale = "he"): string[] {
  const hebrew = COURSES_FOR_BOOKING.filter(c => c.ask.test(text)).map(c => c.key);
  if (locale !== "en") return hebrew;
  const english = COURSES_FOR_BOOKING.filter(c => EN_COURSE_ASK[c.key]?.test(text)).map(c => c.key);
  return Array.from(new Set([...hebrew, ...english]));
}

const BOOK_INTENT = /להזמין|להירשם|להרשם|רישום|הרשמה|מקום|אפשר|רוצה|רוצים|אשמח|נשמח|מתאים/;
const BOOK_INTENT_EN = /\b(?:book|booking|register|registration|space|can i|want|would like)\b/i;

export async function courseRequestAnswer(history: ChatTurn[], now: Date, locale: ChatLocale = "he"): Promise<string | null> {
  const users = history.filter(t => t.role === "user");
  const last = strip(users.at(-1)?.content ?? "");
  if (!last) return null;
  const today = now.toLocaleDateString("en-CA", { timeZone: "Asia/Jerusalem" });

  // Course: named now, or earlier in the conversation.
  let keys = coursesIn(last, locale);
  if (!keys.length) {
    for (let i = history.length - 2; i >= 0 && !keys.length; i -= 1) keys = coursesIn(strip(history[i].content), locale);
  }
  if (keys.length !== 1) return null;
  const key = keys[0];
  const label = locale === "en"
    ? (EN_COURSE_LABEL[key] ?? COURSES_FOR_BOOKING.find(c => c.key === key)!.label)
    : COURSES_FOR_BOOKING.find(c => c.key === key)!.label;

  const found = findDate(last, today);
  const namedCourseNow = coursesIn(last, locale).length > 0;
  const wantsBook = BOOK_INTENT.test(last) || (locale === "en" && BOOK_INTENT_EN.test(last));
  // Handle: a date in a course conversation, or a booking request for a course.
  if (!found && !(namedCourseNow && (/להזמין|להירשם|להרשם|הרשמה/.test(last) || (locale === "en" && /\b(?:book|register)\b/i.test(last))))) return null;
  if (found && !wantsBook && !namedCourseNow && !/\d/.test(last)) return null;
  // Price questions stay with the normal flow.
  if (/כמה עולה|מחיר/.test(last) || (locale === "en" && /\b(?:how much|price)\b/i.test(last))) return null;

  const all = await upcomingCourses(now);
  if (!all) return null;
  const list = all.filter(o => o.course === key).slice(0, 4);
  const link = bookingLinkForCourse(key);
  const offer = link ? (locale === "en" ? "\n" + BOOK_QUESTION_EN : "\nתרצו להזמין?") : "";
  const dates = list.map(o => "• " + rangeText(o, locale)).join("\n");
  const plain = (value: string) => locale === "en" ? value.replace(/[\u2066\u2069]/g, "") : value;

  if (!list.length) return null;

  if (!found) {
    return locale === "en"
      ? "The upcoming dates for " + label + " according to the course calendar on deepsiam.co.il:\n" + dates + offer
      : "המועדים הקרובים של " + label + " לפי יומן הקורסים באתר deepsiam.co.il:\n" + dates + offer;
  }

  let iso: string;
  if ("iso" in found) iso = found.iso;
  else {
    // Bare day: use the month/year most recently discussed (a date the visitor gave, or a listed range).
    let month = 0, year = 0;
    for (let i = history.length - 2; i >= 0 && !month; i -= 1) {
      const t = strip(history[i].content);
      const prev = findDate(t, today);
      if (prev && "iso" in prev && history[i].role === "user") { month = prev.month; year = prev.year; break; }
      const dm = t.match(/(?<!\d)(\d{1,2})[./](\d{1,2})[./](\d{4})/);
      if (dm) { month = Number(dm[2]); year = Number(dm[3]); break; }
      const heb = t.match(/(ינואר|פברואר|מרץ|אפריל|מאי|יוני|יולי|אוגוסט|ספטמבר|אוקטובר|נובמבר|דצמבר)\s*(\d{4})?/);
      if (heb) { month = MONTHS[heb[1]]; year = heb[2] ? Number(heb[2]) : Number(today.slice(0, 4)); break; }
    }
    if (!month) {
      // Default: the month of the next occurrence of this course.
      month = Number(list[0].start.slice(5, 7));
      year = Number(list[0].start.slice(0, 4));
    }
    iso = year + "-" + pad(month) + "-" + pad(found.day);
  }

  const hit = list.find(o => o.start <= iso && iso <= o.end) ?? all.find(o => o.course === key && o.start <= iso && iso <= o.end);
  if (hit) {
    if (locale === "en") {
      const when = hit.start === hit.end ? "on " + plain(dmy(hit.start)) : "between " + plain(dmy(hit.start)) + " and " + plain(dmy(hit.end));
      return "Yes, " + label + " takes place " + when + ", so " + plain(dmy(iso)) + " falls inside that date." + (hit.full ? " The date is marked full on the calendar." : "") + offer;
    }
    const when = hit.start === hit.end ? "בתאריך " + dmy(hit.start) : "בין " + dmy(hit.start) + " ל-" + dmy(hit.end);
    return "כן, " + label + " מתקיימת " + when + ", כך שהתאריך " + dmy(iso) + " נמצא בתוך המועד הזה." + (hit.full ? " המועד מסומן ביומן כמלא." : "") + offer;
  }
  if (locale === "en") {
    return "On " + plain(dmy(iso)) + " there is no " + label + ". The upcoming dates for " + label + " according to the course calendar:\n" + dates + (link ? "\nYou can book one of these dates. " + BOOK_QUESTION_EN : "");
  }
  return "בתאריך " + dmy(iso) + " אין " + label + ". המועדים הקרובים של " + label + " לפי יומן הקורסים:\n" + dates + (link ? "\nאפשר להזמין לאחד המועדים האלה. תרצו להזמין?" : "");
}
