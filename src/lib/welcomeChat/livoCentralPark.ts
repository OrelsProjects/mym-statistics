/**
 * Central Park Residence (Livo) live availability and prices for the welcome chat.
 *
 * Only the Central Park units (cp-garden, cp-royal, cp-tulip, cp-royal-tulip, cp-prime) use this.
 * Rakefet (Mini Hotel) and diver lodging are not touched.
 *
 * The reseller key is read from the server environment (LIVO_RESELLER_KEY) and is only sent to Livo.
 * Only read-only GET calls are made (quote and availability). Nothing is booked here.
 * Prices and booking links come only from Livo's response; nothing is invented.
 */
import { dateInTimeZone, JERUSALEM_TZ } from "@/lib/scubacloud/parseSummary";
import type { ChatTurn } from "./reply";
import type { ChatLocale } from "./locale";

const LIVO_BASE = "https://www.livostay.com/api/v1/reseller";
const LIVO_SITE = "site1";
const PROPERTY = "centralpark";

const ltr = (value: string | number) => `\u2066${value}\u2069`;
const norm = (text: string) =>
  text
    .replace(/[\u2066-\u2069]/g, "")
    .toLowerCase()
    .replace(/['"`׳״’‘”“]/g, "")
    .replace(/[־–—]/g, "-")
    .replace(/\s+/g, " ")
    .trim();

const CP = /סנטרל\s*פארק|סנטראל\s*פארק|central\s*park|centralpark/;
const OTHER_LODGING = /רקפת|אגס|צוללים|לינת צוללים|צליל|קורס|התמחו|ציוד|השכר|ג'יפ|שייט|סדנ|ריטריט|ביטוח|אטרקצי/;
const CP_UNIT = /(?<![א-ת])(?:סוויטת\s+|יחידת\s+)?(royal tulip|רויאל טוליפ|garden|גארדן|royal|רויאל|tulip|טוליפ|prime|פריים)(?![א-תa-z])/;

/** Marker phrases that identify this flow's own replies in the history. */
const ASK_MARK = "כדי לבדוק זמינות ומחיר בסנטרל פארק";
const LIST_MARK = "הסוויטות הפנויות בסנטרל פארק";
const ALT_MARK = "תאריכים חלופיים בסנטרל פארק";
const LINK_MARK = "להזמנת סוויטת";
const PARTIAL_MARK = /^רשמתי: /;

export function mentionsCentralPark(text: string): boolean {
  return CP.test(norm(text));
}

function isFlowReply(text: string): boolean {
  return [ASK_MARK, LIST_MARK, ALT_MARK, LINK_MARK, "To check availability and price at Central Park", "Free Central Park suites", "Alternative Central Park dates", "To book the"].some(m => text.includes(m)) || PARTIAL_MARK.test(text) || /^Noted: /.test(text) || /^תאריך הכניסה הזה כבר עבר/.test(text) || /^This check-in date has already passed/.test(text) || /^לא הצלחתי לבדוק/.test(text) || /^I could not check/.test(text) || /^אין סוויטה בסנטרל פארק שמתאימה/.test(text) || /^No Central Park suite fits/.test(text) || /^איזו סוויטה תרצו\?/.test(text) || /^Which suite would you like\?/.test(text) || /^סוויטת .* לא פנויה בתאריכים האלה/.test(text) || /suite is not free on these dates/.test(text);
}

// ---------- dates ----------

function addDays(iso: string, days: number): string {
  const [y, m, d] = iso.split("-").map(Number);
  return new Date(Date.UTC(y, m - 1, d + days)).toISOString().slice(0, 10);
}

function daysBetween(a: string, b: string): number {
  return Math.round((Date.parse(b + "T00:00:00Z") - Date.parse(a + "T00:00:00Z")) / 86400000);
}

function makeIso(day: number, month: number, year: number): string | null {
  if (month < 1 || month > 12 || day < 1 || day > 31) return null;
  const d = new Date(Date.UTC(year, month - 1, day));
  if (d.getUTCMonth() + 1 !== month || d.getUTCDate() !== day) return null;
  return d.toISOString().slice(0, 10);
}

const MONTHS: Record<string, number> = {
  ינואר: 1, פברואר: 2, מרץ: 3, מרס: 3, אפריל: 4, מאי: 5, יוני: 6, יולי: 7, אוגוסט: 8, ספטמבר: 9, אוקטובר: 10, נובמבר: 11, דצמבר: 12,
  january: 1, february: 2, march: 3, april: 4, may: 5, june: 6, july: 7, august: 8, september: 9, october: 10, november: 11, december: 12,
};
const MONTH_RE = Object.keys(MONTHS).join("|");

type FoundDate = { iso: string; index: number; end: number; hasYear: boolean };

/** Dates in a message: 20/12, 20.12.26, 2026-12-20, 20 בדצמבר, and ranges like 20-23/12 or 20 עד 23 בדצמבר. */
export function findDates(raw: string, today: string): FoundDate[] {
  const text = norm(raw);
  const thisYear = Number(today.slice(0, 4));
  const found: FoundDate[] = [];
  const taken: Array<[number, number]> = [];
  const overlaps = (s: number, e: number) => taken.some(([a, b]) => s < b && e > a);
  const push = (iso: string | null, index: number, end: number, hasYear: boolean) => {
    if (!iso) return;
    let fixed = iso;
    if (!hasYear && fixed < today) fixed = `${Number(fixed.slice(0, 4)) + 1}${fixed.slice(4)}`;
    found.push({ iso: fixed, index, end, hasYear });
    taken.push([index, end]);
  };
  const yearOf = (y?: string) => {
    if (!y) return { year: thisYear, hasYear: false };
    let n = Number(y);
    if (n < 100) n += 2000;
    return { year: n, hasYear: true };
  };

  // ISO
  for (const m of Array.from(text.matchAll(/(?<!\d)(\d{4})-(\d{1,2})-(\d{1,2})(?!\d)/g))) {
    push(makeIso(Number(m[3]), Number(m[2]), Number(m[1])), m.index!, m.index! + m[0].length, true);
  }
  // Full range: 21.12-24.12, 28/12 עד 2/1/27 (the year, when given once at the end, covers both)
  for (const m of Array.from(text.matchAll(/(?<![\d./])(\d{1,2})[./](\d{1,2})\s*(?:-|עד)\s*(\d{1,2})[./](\d{1,2})(?:[./](\d{2,4}))?(?![\d/]|\.\d)/g))) {
    if (overlaps(m.index!, m.index! + m[0].length)) continue;
    const { year, hasYear } = yearOf(m[5]);
    const m1 = Number(m[2]);
    const m2 = Number(m[4]);
    const a = makeIso(Number(m[1]), m1, m2 < m1 ? year - (hasYear ? 1 : 0) : year);
    const b = makeIso(Number(m[3]), m2, m2 < m1 && !hasYear ? year + 1 : year);
    if (a && b) {
      let aFixed = a;
      let bFixed = b;
      if (!hasYear && aFixed < today) {
        aFixed = (Number(aFixed.slice(0, 4)) + 1) + aFixed.slice(4);
        bFixed = (Number(bFixed.slice(0, 4)) + 1) + bFixed.slice(4);
      }
      found.push({ iso: aFixed, index: m.index!, end: m.index! + m[0].length, hasYear });
      found.push({ iso: bFixed, index: m.index!, end: m.index! + m[0].length, hasYear });
      taken.push([m.index!, m.index! + m[0].length]);
    }
  }
  // Range sharing a month: 20-23/12, 20 עד 23.12, 20-23/12/26
  for (const m of Array.from(text.matchAll(/(?<![\d./])(\d{1,2})\s*(?:-|עד)\s*(\d{1,2})[./](\d{1,2})(?:[./](\d{2,4}))?(?![\d/]|\.\d)/g))) {
    if (overlaps(m.index!, m.index! + m[0].length)) continue;
    const { year, hasYear } = yearOf(m[4]);
    const month = Number(m[3]);
    const d1 = Number(m[1]);
    const d2 = Number(m[2]);
    const a = makeIso(d1, month, year);
    let b = makeIso(d2, d2 > d1 ? month : month + 1 > 12 ? 1 : month + 1, d2 > d1 ? year : month + 1 > 12 ? year + 1 : year);
    if (a && b) {
      let aFixed = a;
      if (!hasYear && aFixed < today) {
        aFixed = `${year + 1}${aFixed.slice(4)}`;
        b = `${Number(b.slice(0, 4)) + 1}${b.slice(4)}`;
      }
      found.push({ iso: aFixed, index: m.index!, end: m.index! + m[0].length, hasYear });
      found.push({ iso: b, index: m.index!, end: m.index! + m[0].length, hasYear });
      taken.push([m.index!, m.index! + m[0].length]);
    }
  }
  // Numeric d/m(/y)
  for (const m of Array.from(text.matchAll(/(?<![\d./])(\d{1,2})[./-](\d{1,2})(?:[./-](\d{2,4}))?(?![\d/]|\.\d)/g))) {
    if (overlaps(m.index!, m.index! + m[0].length)) continue;
    const { year, hasYear } = yearOf(m[3]);
    push(makeIso(Number(m[1]), Number(m[2]), year), m.index!, m.index! + m[0].length, hasYear);
  }
  // Month-name range: 20 עד 23 בדצמבר, 28 בדצמבר עד 2 בינואר
  const nameRange = new RegExp(`(?<!\\d)(\\d{1,2})\\s*(?:ב)?(${MONTH_RE})?\\s*(?:-|עד|ל-?)\\s*(\\d{1,2})\\s*(?:ב)?(${MONTH_RE})(?:\\s+(\\d{4}))?`, "g");
  for (const m of Array.from(text.matchAll(nameRange))) {
    if (overlaps(m.index!, m.index! + m[0].length)) continue;
    const m2 = MONTHS[m[4]];
    const m1 = m[2] ? MONTHS[m[2]] : m2;
    const { year, hasYear } = yearOf(m[5]);
    const a = makeIso(Number(m[1]), m1, year);
    const bYear = m2 < m1 ? year + 1 : year;
    const b = makeIso(Number(m[3]), m2, bYear);
    if (a && b) {
      let aFixed = a;
      let bFixed = b;
      if (!hasYear && aFixed < today) {
        aFixed = `${year + 1}${aFixed.slice(4)}`;
        bFixed = `${Number(bFixed.slice(0, 4)) + 1}${bFixed.slice(4)}`;
      }
      found.push({ iso: aFixed, index: m.index!, end: m.index! + m[0].length, hasYear });
      found.push({ iso: bFixed, index: m.index!, end: m.index! + m[0].length, hasYear });
      taken.push([m.index!, m.index! + m[0].length]);
    }
  }
  // Single day with month name: 20 בדצמבר
  const nameSingle = new RegExp(`(?<!\\d)(\\d{1,2})\\s*(?:ל)?ב?(${MONTH_RE})(?:\\s+(\\d{4}))?`, "g");
  for (const m of Array.from(text.matchAll(nameSingle))) {
    if (overlaps(m.index!, m.index! + m[0].length)) continue;
    const { year, hasYear } = yearOf(m[3]);
    push(makeIso(Number(m[1]), MONTHS[m[2]], year), m.index!, m.index! + m[0].length, hasYear);
  }
  // Relative days
  for (const [re, off] of [[/(?<![א-ת])מחרתיים(?![א-ת])/, 2], [/(?<![א-ת])מחר(?![א-ת])/, 1], [/(?<![א-ת])היום(?![א-ת])/, 0], [/\bday after tomorrow\b/, 2], [/\btomorrow\b/, 1], [/\btoday\b/, 0]] as Array<[RegExp, number]>) {
    const m = re.exec(text);
    if (m && !overlaps(m.index, m.index + m[0].length)) push(addDays(today, off), m.index, m.index + m[0].length, true);
  }
  return found.sort((a, b) => a.index - b.index);
}

// ---------- guests ----------

const WORDS: Record<string, number> = {
  אחד: 1, אחת: 1, שניים: 2, שתי: 2, שני: 2, זוג: 2, שלושה: 3, שלוש: 3, ארבעה: 4, ארבע: 4, חמישה: 5, חמש: 5,
  שישה: 6, שש: 6, שבעה: 7, שבע: 7, שמונה: 8, תשעה: 9, תשע: 9, עשרה: 10, עשר: 10,
};
const WORD_RE = Object.keys(WORDS).sort((a, b) => b.length - a.length).join("|");

function countBefore(text: string, noun: string): number | null {
  const digit = new RegExp(`(?<!\\d)(\\d{1,2})\\s*(?:${noun})`).exec(text);
  if (digit) return Number(digit[1]);
  const word = new RegExp(`(?<![א-ת])[והבלמש]{0,2}(${WORD_RE})\\s+(?:${noun})`).exec(text);
  if (word) return WORDS[word[1]];
  return null;
}

export type Guests = { adults: number | null; children: number | null };

export function findGuests(raw: string): Guests {
  const text = norm(raw);
  let adults = countBefore(text, "מבוגר(?:ים|ת|ות)?") ?? countBefore(text, "adults?");
  let children = countBefore(text, "ילד(?:ים|ה|ות)?") ?? countBefore(text, "child(?:ren)?|kids?");
  if (children == null && /(?:בלי|ללא|אין|0)\s*ילדים|לא\s+ילדים|\bno children\b|\bwithout children\b|\b0 children\b/.test(text)) children = 0;
  if (children == null && /(?<![א-ת])(?:ו)?(?:ילד|ילדה)\s+אח(?:ד|ת)(?![א-ת])|(?<![א-ת])וילד(?![א-ת])|\bone child\b|\b1 child\b/.test(text)) children = 1;
  if (adults == null && /(?<![א-ת])[לו]?(?:זוג|שנינו|אנחנו שניים)(?![א-ת])|\bcouple\b|\btwo of us\b/.test(text)) adults = 2;
  if (adults == null && /מבוגר\s+אחד|מבוגרת\s+אחת|\bone adult\b|\b1 adult\b/.test(text)) adults = 1;
  if (children == null && /ילד\s+אחד|ילדה\s+אחת/.test(text)) children = 1;
  if (adults == null && /(?<![א-ת])לבד(?![א-ת])|\balone\b|\bjust me\b/.test(text)) adults = 1;
  return { adults, children };
}

// ---------- state from history ----------

export type StayState = {
  checkIn: string | null;
  checkOut: string | null;
  adults: number | null;
  children: number | null;
  unit: string | null;
};

function unitIn(text: string): string | null {
  const m = CP_UNIT.exec(norm(text));
  if (!m) return null;
  const v = m[1];
  if (/royal tulip|רויאל טוליפ/.test(v)) return "Royal Tulip";
  if (/garden|גארדן/.test(v)) return "Garden";
  if (/royal|רויאל/.test(v)) return "Royal";
  if (/tulip|טוליפ/.test(v)) return "Tulip";
  return "Prime";
}

function applyDates(state: StayState, text: string, today: string): void {
  const dates = findDates(text, today);
  if (!dates.length) return;
  const t = norm(text);
  const nights = /(?<!\d)(\d{1,2})\s*לילות/.exec(t) ?? (/לילה\s+אחד|לילה\s+בודד/.test(t) ? (["", "1"] as unknown as RegExpExecArray) : null);
  if (dates.length >= 2) {
    const [a, b] = dates;
    if (b.iso > a.iso) {
      state.checkIn = a.iso;
      state.checkOut = b.iso;
    } else if (b.iso < a.iso) {
      state.checkIn = b.iso;
      state.checkOut = a.iso;
    }
    return;
  }
  const only = dates[0].iso;
  if (nights && Number(nights[1]) >= 1) {
    state.checkIn = only;
    state.checkOut = addDays(only, Number(nights[1]));
    return;
  }
  const before = t.slice(Math.max(0, dates[0].index - 12), dates[0].index);
  if (/יציאה|יוצאים|עוזבים|עד\s*$/.test(before) && state.checkIn && only > state.checkIn) {
    state.checkOut = only;
    return;
  }
  if (state.checkIn && !state.checkOut && only > state.checkIn && !/כניסה|מגיעים/.test(before)) {
    state.checkOut = only;
    return;
  }
  state.checkIn = only;
  state.checkOut = null;
}

/** Index of the user turn that started the current Central Park thread, or -1. */
function threadStart(history: ChatTurn[]): number {
  // Walk back from the end: the thread is alive while turns are CP-related or answers to this flow.
  let start = -1;
  for (let i = history.length - 1; i >= 0; i -= 1) {
    const turn = history[i];
    if (turn.role === "assistant") {
      if (isFlowReply(turn.content)) {
        start = i;
        continue;
      }
      if (start >= 0) break;
      continue;
    }
    const t = norm(turn.content);
    if (CP.test(t)) {
      start = i;
      continue;
    }
    if (start >= 0) {
      // A follow-up inside the thread, unless it clearly moves to another lodging or topic.
      const prev = history[i - 1];
      const answering = prev?.role === "assistant" && isFlowReply(prev.content);
      if (answering && !OTHER_LODGING.test(t)) {
        start = i;
        continue;
      }
      break;
    }
    // Earlier unrelated user turns: keep scanning only if an assistant flow reply follows them (handled above).
  }
  return start;
}

export function centralParkState(history: ChatTurn[], today: string): { state: StayState; start: number } | null {
  let start = threadStart(history);
  if (start < 0) return null;
  // Start at the visitor message that opened the thread, so earlier details are kept.
  while (start > 0 && history[start].role != "user") start -= 1;
  if (history[start].role != "user") return null;
  const state: StayState = { checkIn: null, checkOut: null, adults: null, children: null, unit: null };
  for (let i = start; i < history.length; i += 1) {
    if (history[i].role !== "user") continue;
    const text = history[i].content;
    applyDates(state, text, today);
    const g = findGuests(text);
    if (g.adults != null) state.adults = g.adults;
    if (g.children != null) state.children = g.children;
    const u = unitIn(text);
    if (u && (CP.test(norm(text)) || i > start)) state.unit = u;
  }
  return { state, start };
}

// ---------- Livo ----------

type RoomType = {
  key: string;
  label: string;
  available: boolean;
  unitsLeft?: number;
  total?: number;
  perNight?: number;
  payNow?: number;
  payAtCheckIn?: number;
  bookingUrl?: string;
  reason?: string;
};

type Quote = {
  checkIn: string;
  checkOut: string;
  nights: number;
  available: boolean;
  reason?: string;
  roomTypes?: RoomType[];
  bookingUrl?: string;
};

type CalendarDay = { date: string; available: boolean; freeUnits: Record<string, number>; noCheckIn?: boolean; noCheckOut?: boolean };
type Availability = { calendar?: CalendarDay[]; roomTypes?: Array<{ name: string; key: string }> };

function key(): string {
  return (process.env.LIVO_RESELLER_KEY || "").trim();
}

async function livoGet<T>(path: string, params: Record<string, string>): Promise<{ status: number; data: T | null }> {
  const k = key();
  if (!k) return { status: 0, data: null };
  const q = new URLSearchParams({ property: PROPERTY, ...params, key: k });
  try {
    const res = await fetch(`${LIVO_BASE}/${path}?${q.toString()}`, {
      headers: { Accept: "application/json" },
      cache: "no-store",
      signal: AbortSignal.timeout(12000),
    });
    const data = (await res.json().catch(() => null)) as T | null;
    return { status: res.status, data };
  } catch {
    return { status: 0, data: null };
  }
}

export async function livoQuote(checkIn: string, checkOut: string, adults: number, children: number) {
  return livoGet<Quote & { error?: string }>("quote", {
    checkIn,
    checkOut,
    adults: String(adults),
    children: String(children),
    site: LIVO_SITE,
  });
}

export async function livoAvailability(from: string, to: string) {
  return livoGet<Availability & { error?: string }>("availability", { from, to });
}

// ---------- formatting ----------

function shortDate(iso: string): string {
  const [y, m, d] = iso.split("-");
  return ltr(`${Number(d)}.${Number(m)}.${y}`);
}

function money(n: number): string {
  return ltr("₪" + n.toLocaleString("he-IL"));
}

function guestsText(adults: number, children: number, locale: ChatLocale = "he"): string {
  if (locale === "en") {
    const a = adults === 1 ? "1 adult" : `${adults} adults`;
    const c = children === 0 ? "no children" : children === 1 ? "1 child" : `${children} children`;
    return `${a}, ${c}`;
  }
  const a = adults === 1 ? "מבוגר אחד" : `${ltr(adults)} מבוגרים`;
  const c = children === 0 ? "בלי ילדים" : children === 1 ? "ילד אחד" : `${ltr(children)} ילדים`;
  return `${a}, ${c}`;
}

function nightsText(n: number, locale: ChatLocale = "he"): string {
  if (locale === "en") return n === 1 ? "1 night" : `${n} nights`;
  return n === 1 ? "לילה אחד" : `${ltr(n)} לילות`;
}

const plain = (value: string) => value.replace(/[\u2066\u2069]/g, "");

function safeBookingUrl(url: string | undefined): string | null {
  if (!url) return null;
  try {
    const u = new URL(url);
    if (u.protocol !== "https:" || u.hostname !== "www.livostay.com") return null;
    if (u.searchParams.has("key")) return null;
    return u.toString();
  } catch {
    return null;
  }
}

function askMissing(state: StayState, locale: ChatLocale = "he"): string {
  const missing: string[] = [];
  if (!state.checkIn) missing.push(locale === "en" ? "check-in date" : "תאריך כניסה");
  if (!state.checkOut) missing.push(locale === "en" ? "check-out date" : "תאריך יציאה");
  if (state.adults == null) missing.push(locale === "en" ? "number of adults" : "מספר מבוגרים");
  if (state.children == null) missing.push(locale === "en" ? "number of children" : "מספר ילדים");
  const known: string[] = [];
  if (state.checkIn) known.push(locale === "en" ? `check-in ${plain(shortDate(state.checkIn))}` : `כניסה ${shortDate(state.checkIn)}`);
  if (state.checkOut) known.push(locale === "en" ? `check-out ${plain(shortDate(state.checkOut))}` : `יציאה ${shortDate(state.checkOut)}`);
  if (state.adults != null) known.push(locale === "en" ? (state.adults === 1 ? "1 adult" : `${state.adults} adults`) : (state.adults === 1 ? "מבוגר אחד" : `${ltr(state.adults)} מבוגרים`));
  if (state.children != null) known.push(locale === "en" ? (state.children === 0 ? "no children" : `${state.children} children`) : (state.children === 0 ? "בלי ילדים" : `${ltr(state.children)} ילדים`));
  if (locale === "en") {
    const list = missing.length === 1 ? missing[0] : missing.slice(0, -1).join(", ") + " and " + missing.at(-1);
    const prefix = known.length ? `Noted: ${known.join(", ")}. ` : "";
    const intro = known.length ? "" : "To check availability and price at Central Park, ";
    return `${prefix}${intro}I would like to know ${list}.`;
  }
  const list = missing.length === 1 ? missing[0] : missing.slice(0, -1).join(", ") + " ו" + missing.at(-1);
  const prefix = known.length ? `רשמתי: ${known.join(", ")}. ` : "";
  const intro = known.length ? "" : `${ASK_MARK}, `;
  return `${prefix}${intro}אשמח לדעת ${list}.`.replace(/^אשמח לדעת/, known.length ? "אשמח לדעת" : "אשמח לדעת");
}

const CANNOT = "לא הצלחתי לבדוק כרגע זמינות ומחירים בסנטרל פארק. אפשר לנסות שוב בעוד כמה דקות, או להתקשר ל-054-2444505.";
const CANNOT_EN = "I could not check Central Park availability and prices right now. You can try again in a few minutes, or call 054-2444505.";

async function alternatives(state: StayState, today: string, reason: string | undefined, locale: ChatLocale = "he"): Promise<string> {
  const checkIn = state.checkIn!;
  const nights = daysBetween(checkIn, state.checkOut!);
  const from = checkIn > today ? checkIn : today;
  let to = addDays(from, 91);
  const res = await livoAvailability(from, to);
  const cal = res.data?.calendar;
  const stay = locale === "en" ? `from ${plain(shortDate(checkIn))} to ${plain(shortDate(state.checkOut!))}` : `מ-${shortDate(checkIn)} עד ${shortDate(state.checkOut!)}`;
  const why =
    reason === "closed_to_arrival"
      ? (locale === "en" ? `Check-in on ${plain(shortDate(checkIn))} is not possible at Central Park.` : `בתאריך ${shortDate(checkIn)} אי אפשר להיכנס לסנטרל פארק.`)
      : (locale === "en" ? `${stay} there is no free Central Park suite for ${guestsText(state.adults!, state.children!, locale)}.` : `${stay} אין סוויטה פנויה בסנטרל פארק ל${guestsText(state.adults!, state.children!)}.`);
  if (!cal?.length) return locale === "en" ? `${why} You can try other dates.` : `${why} אפשר לנסות תאריכים אחרים.`;
  const byDate = new Map(cal.map(d => [d.date, d]));
  const candidates: string[] = [];
  for (const day of cal) {
    if (day.date < today || day.date === checkIn) continue;
    if (day.noCheckIn) continue;
    let ok = true;
    for (let n = 0; n < nights; n += 1) {
      const d = byDate.get(addDays(day.date, n));
      if (!d || !d.available || !Object.values(d.freeUnits || {}).some(v => v > 0)) {
        ok = false;
        break;
      }
    }
    const out = byDate.get(addDays(day.date, nights));
    if (out?.noCheckOut) ok = false;
    if (ok) candidates.push(day.date);
    if (candidates.length >= 12) break;
  }
  // Confirm the closest candidates with a real quote (prices only from Livo).
  const picked: Array<{ checkIn: string; checkOut: string; rooms: RoomType[] }> = [];
  for (const c of candidates) {
    if (picked.length >= 3) break;
    const out = addDays(c, nights);
    const q = await livoQuote(c, out, state.adults!, state.children!);
    const rooms = (q.data?.roomTypes ?? []).filter(r => r.available && typeof r.total === "number");
    if (q.status === 200 && rooms.length) picked.push({ checkIn: c, checkOut: out, rooms });
  }
  if (!picked.length) return locale === "en" ? `${why} I did not find free dates in the next 3 months. You can check other dates.` : `${why} לא מצאתי תאריכים פנויים בטווח של עד 3 חודשים קדימה. אפשר לבדוק תאריכים אחרים.`;
  const lines = picked.map(p => {
    const cheapest = p.rooms.reduce((a, b) => (a.total! <= b.total! ? a : b));
    return locale === "en"
      ? `• check-in ${plain(shortDate(p.checkIn))}, check-out ${plain(shortDate(p.checkOut))}: ${p.rooms.map(r => r.label).join(", ")} (from ${plain(money(cheapest.total!))} for the stay, ${cheapest.label} suite)`
      : `• כניסה ${shortDate(p.checkIn)}, יציאה ${shortDate(p.checkOut)}: ${p.rooms.map(r => r.label).join(", ")} (החל מ-${money(cheapest.total!)} לכל השהייה, סוויטת ${cheapest.label})`;
  });
  return locale === "en"
    ? `${why}\nAlternative Central Park dates (${nightsText(nights, locale)}, ${guestsText(state.adults!, state.children!, locale)}):\n${lines.join("\n")}\nYou can write one of these dates and I will check again.`
    : `${why}\n${ALT_MARK} (${nightsText(nights)}, ${guestsText(state.adults!, state.children!)}):\n${lines.join("\n")}\nאפשר לכתוב לי אחד מהתאריכים ואבדוק שוב.`;
}

function roomList(q: Quote, state: StayState, locale: ChatLocale = "he"): string {
  const rooms = q.roomTypes ?? [];
  const free = rooms.filter(r => r.available && typeof r.total === "number");
  const stay = locale === "en"
    ? `check-in ${plain(shortDate(q.checkIn))}, check-out ${plain(shortDate(q.checkOut))} (${nightsText(q.nights, locale)}), ${guestsText(state.adults!, state.children!, locale)}`
    : `כניסה ${shortDate(q.checkIn)}, יציאה ${shortDate(q.checkOut)} (${nightsText(q.nights)}), ${guestsText(state.adults!, state.children!)}`;
  const lines = free.map(r => {
    const pay = typeof r.payNow === "number" ? (locale === "en" ? `. Pay now ${plain(money(r.payNow))}` : `. משלמים עכשיו ${money(r.payNow)}`) : "";
    return locale === "en"
      ? `• ${r.label} suite: final stay price ${plain(money(r.total!))}${pay}`
      : `• סוויטת ${r.label}: מחיר סופי לכל השהייה ${money(r.total!)}${pay}`;
  });
  const busy = rooms.filter(r => !r.available).map(r => locale === "en" ? `${r.label} suite` : `סוויטת ${r.label}`);
  const busyLine = busy.length ? (locale === "en" ? `\nNot free on these dates: ${busy.join(", ")}.` : `\nלא פנויות בתאריכים האלה: ${busy.join(", ")}.`) : "";
  return locale === "en"
    ? `Free Central Park suites, ${stay}:\n${lines.join("\n")}${busyLine}\nWhich suite would you like? I will send a booking link.`
    : `${LIST_MARK}, ${stay}:\n${lines.join("\n")}${busyLine}\nאיזו סוויטה תרצו? אשלח קישור להזמנה.`;
}

function chosenRoom(lastUser: string, rooms: RoomType[], state: StayState, history: ChatTurn[]): RoomType | null {
  const t = norm(lastUser);
  const named = unitIn(t);
  const free = rooms.filter(r => r.available);
  if (named) return rooms.find(r => r.label === named) ?? null;
  if (state.unit && free.length) {
    // The visitor named a unit earlier in the thread and now confirms.
    if (/^(?:כן|בטח|אשמח|מעניין|רוצה|רוצים|להזמין|נשמח|yes|ok|okay|please|book)/.test(t)) return rooms.find(r => r.label === state.unit) ?? null;
  }
  const num = /^(?:ה)?(?:סוויטה\s+)?(\d|ראשונה|שנייה|שניה|שלישית|רביעית|חמישית)$/.exec(t);
  if (num) {
    const map: Record<string, number> = { ראשונה: 1, שנייה: 2, שניה: 2, שלישית: 3, רביעית: 4, חמישית: 5 };
    const n = map[num[1]] ?? Number(num[1]);
    const prev = history.at(-2);
    if (prev?.role === "assistant" && (prev.content.includes(LIST_MARK) || prev.content.includes("Free Central Park suites"))) {
      const order = Array.from(prev.content.matchAll(/• (?:סוויטת )?([^:]+?)(?: suite)?:/g)).map(m => m[1].trim());
      const label = order[n - 1];
      if (label) return rooms.find(r => r.label === label) ?? null;
    }
  }
  return null;
}

/**
 * Returns a reply when the conversation is about Central Park availability or price, otherwise null
 * so the existing chat flow continues unchanged.
 */
export async function centralParkAnswer(history: ChatTurn[], now: Date = new Date(), locale: ChatLocale = "he"): Promise<string | null> {
  const last = history.at(-1);
  if (!last || last.role !== "user") return null;
  const today = dateInTimeZone(now, JERUSALEM_TZ);
  const found = centralParkState(history, today);
  if (!found) return null;
  const { state } = found;
  const lastText = norm(last.content);

  // Only availability/price/booking questions start the flow; a plain "ספר לי על סנטרל פארק" stays as before.
  const threadUserStart = history[found.start];
  const startText = threadUserStart?.role === "user" ? norm(threadUserStart.content) : "";
  const inFlow = history.slice(found.start).some(t => t.role === "assistant" && isFlowReply(t.content));
  const asksStay = /זמינ|פנוי|פנויה|מקום|מחיר|כמה עולה|עולה|עלות|להזמין|הזמנה|ללון|לינה|תאריכ|סוף שבוע|לילות|לילה/.test(startText)
    || (locale === "en" && /\b(?:available|availability|price|book|lodging|dates?|nights?|weekend)\b/.test(startText))
    || findDates(startText, today).length > 0;
  if (!inFlow && !asksStay) return null;
  if (OTHER_LODGING.test(lastText) && !CP.test(lastText)) return null;

  if (!state.checkIn || !state.checkOut || state.adults == null || state.children == null) {
    if (state.checkIn && state.checkIn < today) return locale === "en" ? "This check-in date has already passed. What are the check-in and check-out dates?" : "תאריך הכניסה הזה כבר עבר. מה תאריך הכניסה ותאריך היציאה?";
    return askMissing(state, locale);
  }
  if (state.checkIn < today) return locale === "en" ? "This check-in date has already passed. What are the check-in and check-out dates?" : "תאריך הכניסה הזה כבר עבר. מה תאריך הכניסה ותאריך היציאה?";
  if (state.adults < 1 || state.adults > 30 || state.children < 0 || state.children > 30) {
    return locale === "en" ? "I did not understand the guest count. How many adults and how many children?" : "לא הבנתי את מספר האורחים. כמה מבוגרים וכמה ילדים?";
  }

  const res = await livoQuote(state.checkIn, state.checkOut, state.adults, state.children);
  if (res.status === 400) {
    return locale === "en"
      ? "I could not check those dates. I need a check-in date from today onward, a later check-out date, and up to 60 nights. What are the check-in and check-out dates?"
      : "לא הצלחתי לבדוק את התאריכים האלה. צריך תאריך כניסה מהיום והלאה, תאריך יציאה אחריו, ועד 60 לילות. מה תאריך הכניסה ותאריך היציאה?";
  }
  if (res.status !== 200 || !res.data) return locale === "en" ? CANNOT_EN : CANNOT;
  const q = res.data;
  const rooms = q.roomTypes ?? [];
  const free = rooms.filter(r => r.available && typeof r.total === "number");

  if (!free.length) {
    if (rooms.length && rooms.some(r => r.reason === "too_many_guests") && rooms.every(r => !r.available && (r.reason === "too_many_guests" || r.reason === "sold_out"))) {
      return locale === "en"
        ? `No Central Park suite fits ${guestsText(state.adults, state.children, locale)} in one unit. You can check with fewer guests, or call 054-2444505.`
        : `אין סוויטה בסנטרל פארק שמתאימה ל${guestsText(state.adults, state.children)} ביחידה אחת. אפשר לבדוק עם פחות אורחים, או להתקשר ל-054-2444505.`;
    }
    return alternatives(state, today, q.reason, locale);
  }

  const prevAssistant = history.at(-2);
  const afterList = prevAssistant?.role === "assistant" && (prevAssistant.content.includes(LIST_MARK) || prevAssistant.content.includes("Free Central Park suites"));
  const namedNow = unitIn(lastText);
  if (afterList || (namedNow && history.length > 1 && found.start < history.length - 1)) {
    const chosen = chosenRoom(last.content, rooms, state, history);
    if (chosen) {
      if (!chosen.available || typeof chosen.total !== "number") {
        return locale === "en"
          ? `The ${chosen.label} suite is not free on these dates. ${roomList(q, state, locale)}`
          : `סוויטת ${chosen.label} לא פנויה בתאריכים האלה. ${roomList(q, state)}`;
      }
      const url = safeBookingUrl(chosen.bookingUrl);
      const pay = typeof chosen.payNow === "number" ? (locale === "en" ? ` Pay now ${plain(money(chosen.payNow))}.` : ` משלמים עכשיו ${money(chosen.payNow)}.`) : "";
      if (!url) return locale === "en" ? `${chosen.label} suite: final stay price ${plain(money(chosen.total))}.${pay}` : `סוויטת ${chosen.label}: מחיר סופי לכל השהייה ${money(chosen.total)}.${pay}`;
      return locale === "en"
        ? `To book the ${chosen.label} suite at Central Park, check-in ${plain(shortDate(q.checkIn))}, check-out ${plain(shortDate(q.checkOut))}:\n${url}\nFinal stay price ${plain(money(chosen.total))}.${pay}`
        : `${LINK_MARK} ${chosen.label} בסנטרל פארק, כניסה ${shortDate(q.checkIn)}, יציאה ${shortDate(q.checkOut)}:\n${url}\nמחיר סופי לכל השהייה ${money(chosen.total)}.${pay}`;
    }
    if (afterList && (/^(?:כן|בטח|אשמח|מעניין|רוצה|רוצים|להזמין|נשמח)/.test(lastText) || (locale === "en" && /^(?:yes|ok|okay|please|book)\b/.test(lastText)))) {
      return locale === "en" ? `Which suite would you like? ${free.map(r => r.label + " suite").join(", ")}.` : `איזו סוויטה תרצו? ${free.map(r => "סוויטת " + r.label).join(", ")}.`;
    }
  }
  return roomList(q, state, locale);
}
