/**
 * Lodging availability and stay-price questions for units that are NOT Central Park.
 *
 * Central Park (Livo) and the Rakefet/Agas units (the public Mini Hotel booking frame, see miniHotel.ts)
 * have live availability and stay totals, answered here by rules from the live source only.
 * Diver lodging (Scuba Cloud) and the other private units have no live connection, so for them the chat
 * must never say they are free, never compute a stay total or a pay-now amount,
 * and never ask which unit to book as if availability were confirmed.
 * AI replies never carry live figures; the AI guard below still drops any AI availability or stay-total claim.
 */
import { dateInTimeZone, JERUSALEM_TZ } from "@/lib/scubacloud/parseSummary";
import { suites, extraPrivateStays, diverStays } from "@/lib/lodgingSite";
import type { ChatTurn } from "./reply";
import { findDates, findGuests, livoQuote, mentionsCentralPark } from "./livoCentralPark";
import { diverLodgingBeds, diverPrices } from "./diverLodging";
import { MINI_HOTEL_UNITS, miniHotelAvailability, miniHotelLink, miniHotelUnitIn, type MiniHotelUnit } from "./miniHotel";

const ltr = (value: string | number) => `\u2066${value}\u2069`;
const norm = (text: string) =>
  text
    .replace(/[\u2066-\u2069]/g, "")
    .toLowerCase()
    .replace(/['"`׳״’‘”“]/g, "")
    .replace(/[־–—]/g, "-")
    .replace(/\s+/g, " ")
    .trim();

export const LODGING_PAGE = "https://www.0542444505.com/lodging";

const RAKEFET = /רקפת|אגס|(?<![א-ת])סטודיו(?![א-ת])|סוויטת\s+משפחה|משפחה\s+רקפת|ויל[הת]\s+רקפת|mini\s*hotel|מיני\s*הוטל/;
const GARDEN_NOT_CP = /סוויטת\s+גארדן(?!\s+סנטרל)|garden\s+suite/;
const DIVERS = /לינת\s+(?:ה)?צוללים|לינה\s+לצוללים|חדר\s+צוללים|מגורי\s+צוללים|הוסטל|בית\s+למטיילים|חבילת\s+(?:ה)?זהב|חבילת\s+(?:ה)?חיסכון/;
const PRIVATE_OTHER = /פרדייז|התמרים|גולף\s+רזידנס|אבני\s+החושן|לינה\s+פרטית|יחידות\s+פרטיות/;
const GENERIC_LODGING = /לינה|ללון|לנים|אירוח|יחיד(?:ה|ות)|סוויט(?:ה|ות)|דיר(?:ה|ות)|צימר|מלון|חדר(?:ים)?\s+(?:פנוי|פנויים)|נופש/;
const COURSE_LIKE = /קורס|ריטריט|סדנ|התמחו|צלילה\s+חופשית|גלמפינג|מדבר|ציוד|השכר|ביטוח/;

const ASK_WORDS = /זמינ|פנוי|פנויה|פנויים|פנויות|מקום|מחיר|כמה\s+עולה|עולה|עולים|עלות|להזמין|הזמנ|תאריכ|לילות|לילה|שהייה|סוף\s+שבוע/;

export type LodgingScope = "rakefet" | "divers" | "other" | "generic" | null;

/** Which non-Central-Park lodging a message is about. */
export function lodgingScope(text: string): LodgingScope {
  const t = norm(text);
  if (RAKEFET.test(t) || GARDEN_NOT_CP.test(t)) return "rakefet";
  if (DIVERS.test(t)) return "divers";
  if (PRIVATE_OTHER.test(t)) return "other";
  if (GENERIC_LODGING.test(t) && !mentionsCentralPark(t)) return "generic";
  return null;
}

function isDetailsOnly(text: string): boolean {
  const t = norm(text);
  if (t.length > 90) return false;
  return /\d/.test(t) || /מבוגר|ילד|זוג|בלי ילדים|ללא ילדים/.test(t);
}

type Context = {
  scope: LodgingScope;
  cp: boolean;
  asked: boolean;
  texts: string[];
};

export const RAKEFET_ASK_MARK = "כדי לבדוק זמינות ומחיר ברקפת ובאגס";
export const RAKEFET_LIST_MARK = "ממערכת ההזמנות של רקפת ואגס";
const RAKEFET_LINK_MARK = "להזמנת ";

export const SAFE_MARKS = [
  "אין לי בצ'אט חיבור לזמינות",
  "בדקתי זמינות ומחיר בזמן אמת בסנטרל פארק וביחידות רקפת ואגס",
  RAKEFET_ASK_MARK,
  RAKEFET_LIST_MARK,
  "כדי לבדוק מקום בלינת הצוללים",
  "בזמן אמת ממערכת ההזמנות של המועדון",
  "בדקתי זמינות בזמן אמת בסנטרל פארק, ביחידות רקפת ואגס ובלינת הצוללים",
  "בדקתי זמינות ומחיר בזמן אמת רק לסנטרל פארק",
  "בשביל סנטרל פארק אשמח לדעת",
];

function isSafeReply(text: string): boolean {
  return SAFE_MARKS.some(m => text.includes(m));
}

/** Collect the lodging context of the conversation ending at the last user turn. */
function contextOf(history: ChatTurn[]): Context {
  const ctx: Context = { scope: null, cp: false, asked: false, texts: [] };
  const recent = history.slice(-10);
  for (let i = 0; i < recent.length; i += 1) {
    const turn = recent[i];
    if (turn.role !== "user") continue;
    const t = norm(turn.content);
    const scope = lodgingScope(t);
    const cp = mentionsCentralPark(t);
    const isLast = i === recent.length - 1;
    if (scope || cp) {
      // Switching lodging ("וברקפת?") inside an availability/price conversation keeps that intent.
      const carried = ASK_WORDS.test(t) || ((ctx.scope !== null || ctx.cp) && ctx.asked);
      ctx.scope = scope;
      ctx.cp = cp;
      ctx.asked = carried;
      ctx.texts.push(turn.content);
      continue;
    }
    if (COURSE_LIKE.test(t)) {
      ctx.scope = null;
      ctx.cp = false;
      ctx.texts = [];
      continue;
    }
    const prev = recent[i - 1];
    const afterSafe = prev?.role === "assistant" && isSafeReply(prev.content);
    if ((ctx.scope || ctx.cp) && (isDetailsOnly(t) || afterSafe || ASK_WORDS.test(t))) {
      if (ASK_WORDS.test(t)) ctx.asked = true;
      ctx.texts.push(turn.content);
      continue;
    }
    if (isLast && !ctx.scope && !ctx.cp) {
      // Dates given with no lodging named: only a lodging context if earlier turns set one.
    }
  }
  return ctx;
}

function shortDate(iso: string): string {
  const [y, m, d] = iso.split("-");
  return ltr(`${Number(d)}.${Number(m)}.${y}`);
}

function money(n: number): string {
  return ltr("₪" + n.toLocaleString("he-IL"));
}

function addDays(iso: string, days: number): string {
  const [y, m, d] = iso.split("-").map(Number);
  return new Date(Date.UTC(y, m - 1, d + days)).toISOString().slice(0, 10);
}

type Dates = { checkIn: string | null; checkOut: string | null; adults: number | null; children: number | null; guests?: number | null };

const PEOPLE_WORDS: Record<string, number> = {
  אחד: 1, אחת: 1, שניים: 2, שתיים: 2, שתי: 2, שני: 2, שלושה: 3, שלוש: 3, ארבעה: 4, ארבע: 4, חמישה: 5, חמש: 5,
  שישה: 6, שש: 6, שבעה: 7, שבע: 7, שמונה: 8, תשעה: 9, תשע: 9, עשרה: 10, עשר: 10,
};

/** A total head count such as "2 אורחים", "ל-3 אנשים", "שני צוללים" (used for diver lodging beds). */
function peopleCount(raw: string): number | null {
  const t = norm(raw);
  const noun = "(?:אורח(?:ים|ות)?|אנשים|נפשות|צוללים|צוללות|מיטות)(?![א-ת])";
  const digit = new RegExp(String.raw`(?<!\d)(\d{1,2})\s*` + noun).exec(t);
  if (digit) return Number(digit[1]);
  const words = Object.keys(PEOPLE_WORDS).sort((x, y) => y.length - x.length).join("|");
  const word = new RegExp("(?<![א-ת])[והבלמש]{0,2}(" + words + ")" + String.raw`\s+` + noun).exec(t);
  return word ? PEOPLE_WORDS[word[1]] : null;
}

function datesOf(texts: string[], today: string): Dates {
  const out: Dates = { checkIn: null, checkOut: null, adults: null, children: null };
  for (const text of texts) {
    const dates = findDates(text, today);
    const t = norm(text);
    if (dates.length >= 2) {
      const [a, b] = dates;
      out.checkIn = a.iso < b.iso ? a.iso : b.iso;
      out.checkOut = a.iso < b.iso ? b.iso : a.iso;
    } else if (dates.length === 1) {
      const nights = /(?<!\d)(\d{1,2})\s*לילות/.exec(t);
      const one = /לילה\s+אחד/.test(t);
      out.checkIn = dates[0].iso;
      out.checkOut = nights ? addDays(dates[0].iso, Number(nights[1])) : one ? addDays(dates[0].iso, 1) : null;
    }
    const people = peopleCount(text);
    if (people != null) out.guests = people;
    const g = findGuests(text);
    if (g.adults != null) out.adults = g.adults;
    if (g.children != null) out.children = g.children;
  }
  return out;
}

function unitLinks(scope: LodgingScope): string[] {
  if (scope === "divers") {
    return diverStays()
      .filter(s => s.buyHref)
      .map(s => "• " + s.name.replace(/\s+/g, " ").trim() + ": " + s.buyHref);
  }
  const rakefet = suites().filter(s => s.buyHref);
  if (scope === "rakefet") return rakefet.map(s => "• " + s.name.trim() + ": " + s.buyHref);
  return ["• עמוד הלינה באתר, עם כפתור ההזמנה של כל יחידה: " + LODGING_PAGE];
}

function diverPriceLines(): string[] {
  const lines: string[] = [];
  for (const s of diverStays()) {
    if (!s.priceLines.length) continue;
    lines.push(
      "• " + s.name.replace(/\s+/g, " ").trim() + ": " +
        s.priceLines.map(p => p.label + " " + ltr(p.value)).join(", ") + " (מחיר ללילה מהאתר, לא מחיר לשהייה)",
    );
  }
  return lines;
}

function datesText(d: Dates): string {
  if (d.checkIn && d.checkOut) return ` לתאריכים ${shortDate(d.checkIn)} עד ${shortDate(d.checkOut)}`;
  if (d.checkIn) return ` מתאריך ${shortDate(d.checkIn)}`;
  return "";
}

/** Safe answer for Rakefet / diver / other non-Central-Park lodging. */
export function safeOtherLodgingAnswer(scope: LodgingScope, d: Dates): string {
  const what =
    scope === "divers" ? "ללינת הצוללים" : scope === "rakefet" ? "ליחידות רקפת ואגס" : "ליחידות הלינה האלה";
  const system = scope === "divers" ? "במערכת ההזמנות של לינת הצוללים" : "במערכת ההזמנות של היחידה";
  const lines = [
    `אין לי בצ'אט חיבור לזמינות של ${what.slice(1)}, אז אני לא יכול לבדוק אם יש מקום${datesText(d)} ולא למסור מחיר לשהייה.`,
  ];
  if (scope === "divers") {
    const prices = diverPriceLines();
    if (prices.length) lines.push("מחירי לילה שמופיעים באתר:", ...prices);
  } else {
    lines.push("באתר לא מוצג מחיר ללילה ליחידות האלה.");
  }
  lines.push(`הזמינות והמחיר העדכניים מופיעים ${system}, דרך כפתור ההזמנה:`, ...unitLinks(scope));
  lines.push("אפשר גם להתקשר ל-054-2444505.");
  return lines.join("\n");
}


// ---------- Rakefet / Agas live (Mini Hotel public booking frame) ----------

function guestsLine(adults: number, children: number): string {
  const a = adults === 1 ? "מבוגר אחד" : `${ltr(adults)} מבוגרים`;
  const c = children === 0 ? "בלי ילדים" : children === 1 ? "ילד אחד" : `${ltr(children)} ילדים`;
  return `${a}, ${c}`;
}

function nightsOf(checkIn: string, checkOut: string): number {
  return Math.round((Date.parse(checkOut + "T00:00:00Z") - Date.parse(checkIn + "T00:00:00Z")) / 86400000);
}

/** Missing stay details for the Rakefet/Agas check, or null when it can run. */
function rakefetMissing(d: Dates): string[] | null {
  const missing: string[] = [];
  if (!d.checkIn) missing.push("תאריך כניסה");
  if (!d.checkOut) missing.push("תאריך יציאה");
  if (d.adults == null) missing.push("מספר מבוגרים");
  return missing.length ? missing : null;
}

/**
 * Live Rakefet/Agas lines for the given stay, straight from the booking frame's response.
 * Returns null when the frame could not be read (the caller then uses the safe answer).
 */
async function rakefetLiveLines(d: Dates, today: string, named: MiniHotelUnit | null, withHeader: boolean): Promise<string[] | null> {
  const checkIn = d.checkIn!;
  const checkOut = d.checkOut!;
  const adults = d.adults!;
  const children = d.children ?? 0;
  const nights = nightsOf(checkIn, checkOut);
  const when = `כניסה ${shortDate(checkIn)}, יציאה ${shortDate(checkOut)} (${nights === 1 ? "לילה אחד" : ltr(nights) + " לילות"}), ${guestsLine(adults, children)}`;
  if (checkIn < today) return [`ברקפת ובאגס: תאריך הכניסה ${shortDate(checkIn)} כבר עבר. אפשר לכתוב לי תאריכים אחרים.`];
  if (nights < 1 || nights > 30) return null;
  const res = await miniHotelAvailability(checkIn, checkOut, adults, children);
  if (!res.ok) return null;
  const freeIds = new Set(res.free.map(r => r.unit.id));
  const guests = adults + children;
  const lines: string[] = [];
  lines.push(withHeader ? `זמינות ומחיר בזמן אמת ${RAKEFET_LIST_MARK}, ${when}:` : `רקפת ואגס, בזמן אמת ממערכת ההזמנות, ${when}:`);
  const namedBusy = Boolean(named && !freeIds.has(named.id));
  if (named && namedBusy) {
    lines.push(guests > named.max ? `${named.label} מתאימה לעד ${ltr(named.max)} אורחים, ולכן היא לא אפשרות לשהייה הזו.` : `${named.label} לא פנויה בתאריכים האלה.`);
  }
  const free = [...res.free].sort((a, b) => a.total - b.total);
  for (const r of free) lines.push(`• ${r.unit.label}: פנויה, מחיר לכל השהייה ${money(r.total)}`);
  const busy = MINI_HOTEL_UNITS.filter(u => !freeIds.has(u.id) && u.id !== named?.id);
  const tooSmall = busy.filter(u => guests > u.max).map(u => u.label);
  const notFree = busy.filter(u => guests <= u.max).map(u => u.label);
  if (!free.length) lines.push(namedBusy ? "גם שאר היחידות ברקפת ובאגס לא פנויות בתאריכים האלה." : "אין יחידה פנויה ברקפת ובאגס בתאריכים האלה.");
  if (free.length && notFree.length) lines.push(`לא פנויות בתאריכים האלה: ${notFree.join(", ")}.`);
  if (tooSmall.length) lines.push(`לא מתאימות ל-${ltr(guests)} אורחים: ${tooSmall.join(", ")}.`);
  if (free.length) {
    const pick = named && freeIds.has(named.id) ? named : free.length === 1 ? free[0].unit : null;
    if (pick) {
      lines.push(`${RAKEFET_LINK_MARK}${pick.label}, התאריכים כבר מסומנים במערכת ההזמנות ואת מספר האורחים בוחרים שם:`, miniHotelLink(checkIn, checkOut, pick));
    } else {
      lines.push("להזמנה במערכת ההזמנות, התאריכים כבר מסומנים ואת מספר האורחים בוחרים שם:", miniHotelLink(checkIn, checkOut));
    }
  }
  return lines;
}

/** Rakefet/Agas availability answer: live from the booking frame, or the safe answer on any error. */
export async function rakefetAnswer(d: Dates, today: string, named: MiniHotelUnit | null): Promise<string> {
  const missing = rakefetMissing(d);
  if (missing) {
    return `${RAKEFET_ASK_MARK} אשמח לדעת ${missing.join(", ")}${d.children == null ? " (ומספר ילדים, אם יש)" : ""}.`;
  }
  const lines = await rakefetLiveLines(d, today, named, true);
  if (!lines) return safeOtherLodgingAnswer("rakefet", d);
  lines.push("אפשר גם להתקשר ל-054-2444505.");
  return lines.join("\n");
}

// ---------- Diver lodging live (SCUBACLOUD CMS lodging calendar, read-only) ----------

export const DIVER_ASK_MARK = "כדי לבדוק מקום בלינת הצוללים";
export const DIVER_LIST_MARK = "בזמן אמת ממערכת ההזמנות של המועדון";

function diverMissing(d: Dates): string[] | null {
  const missing: string[] = [];
  if (!d.checkIn) missing.push("תאריך כניסה");
  if (!d.checkOut) missing.push("תאריך יציאה");
  if (diverGuests(d) == null) missing.push("מספר אורחים");
  return missing.length ? missing : null;
}

function diverGuests(d: Dates): number | null {
  if (d.guests != null) return d.guests;
  if (d.adults != null) return d.adults + (d.children ?? 0);
  return null;
}

/** Live diver-lodging lines, or null when the calendar could not be read. */
async function diverLiveLines(d: Dates, today: string): Promise<string[] | null> {
  const checkIn = d.checkIn!;
  const checkOut = d.checkOut!;
  const guests = diverGuests(d)!;
  const nights = nightsOf(checkIn, checkOut);
  if (checkIn < today) return [`בלינת הצוללים: תאריך הכניסה ${shortDate(checkIn)} כבר עבר. אפשר לכתוב לי תאריכים אחרים.`];
  if (nights < 1 || nights > 30) return null;
  const beds = await diverLodgingBeds(checkIn, checkOut);
  if (!beds.ok) return null;
  const prices = beds.freeBeds >= guests ? await diverPrices() : [];
  const who = guests === 1 ? "אורח אחד" : `${ltr(guests)} אורחים`;
  const lines = [`לינת צוללים (וילת הצוללים), ${DIVER_LIST_MARK}, כניסה ${shortDate(checkIn)}, יציאה ${shortDate(checkOut)} (${nights === 1 ? "לילה אחד" : ltr(nights) + " לילות"}), ${who}:`];
  if (beds.freeBeds >= guests) {
    lines.push(`יש מקום בוילת הצוללים ל${guests === 1 ? "אורח אחד" : "-" + ltr(guests) + " אורחים"} בכל הלילות של השהייה.`);
    if (prices.length) {
      lines.push("מחיר ללילה למיטה, כמו שמופיע בעמוד ההזמנה (הסכום הסופי לשהייה מחושב בהזמנה):");
      for (const p of prices) lines.push(`• ${p.label}: ${money(p.price)} ללילה${p.listPrice && p.listPrice !== p.price ? ` (מחירון ${money(p.listPrice)})` : ""}, להזמנה: ${p.url}`);
    } else {
      lines.push("להזמנה דרך עמוד הלינה: " + LODGING_PAGE);
    }
  } else if (beds.freeBeds === 0) {
    lines.push("וילת הצוללים מלאה בתאריכים האלה.");
  } else {
    lines.push(`אין בוילת הצוללים מספיק מיטות פנויות ל-${ltr(guests)} אורחים בכל הלילות של השהייה.`);
  }
  return lines;
}

/** Diver lodging answer: live from the CMS lodging calendar, or the safe answer on any error. */
export async function diverAnswer(d: Dates, today: string): Promise<string> {
  const missing = diverMissing(d);
  if (missing) return `${DIVER_ASK_MARK} אשמח לדעת ${missing.join(", ")}.`;
  const lines = await diverLiveLines(d, today);
  if (!lines) return safeOtherLodgingAnswer("divers", d);
  lines.push("אפשר גם להתקשר ל-054-2444505.");
  return lines.join("\n");
}

type RoomType = { label: string; available: boolean; total?: number; payNow?: number };

async function centralParkPart(d: Dates): Promise<string> {
  if (!d.checkIn || !d.checkOut || d.adults == null) {
    const missing: string[] = [];
    if (!d.checkIn) missing.push("תאריך כניסה");
    if (!d.checkOut) missing.push("תאריך יציאה");
    if (d.adults == null) missing.push("מספר מבוגרים");
    if (d.children == null) missing.push("מספר ילדים");
    return `בשביל סנטרל פארק אשמח לדעת ${missing.join(", ")}.`;
  }
  const children = d.children ?? 0;
  const res = await livoQuote(d.checkIn, d.checkOut, d.adults, children);
  const q = res.data as { nights?: number; roomTypes?: RoomType[] } | null;
  if (res.status !== 200 || !q) return "לא הצלחתי לבדוק כרגע זמינות בסנטרל פארק.";
  const rooms = q.roomTypes ?? [];
  const free = rooms.filter(r => r.available && typeof r.total === "number");
  const when = `כניסה ${shortDate(d.checkIn)}, יציאה ${shortDate(d.checkOut)}`;
  if (!free.length) return `בסנטרל פארק אין סוויטה פנויה, ${when}.`;
  const lines = free.map(r => {
    const pay = typeof r.payNow === "number" ? `. משלמים עכשיו ${money(r.payNow)}` : "";
    return `• סוויטת ${r.label}: מחיר סופי לכל השהייה ${money(r.total!)}${pay}`;
  });
  return [`הסוויטות הפנויות בסנטרל פארק, ${when}:`, ...lines, "איזו סוויטה תרצו? אשלח קישור להזמנה."].join("\n");
}

/** Generic lodging availability with dates: Central Park (Livo), Rakefet/Agas (Mini Hotel frame) and diver lodging (CMS), all live. */
export async function genericLodgingAnswer(d: Dates, today: string = d.checkIn ?? "0000-00-00"): Promise<string> {
  const needs = rakefetMissing(d);
  const [cp, rakefet, divers] = await Promise.all([
    centralParkPart(d),
    needs ? Promise.resolve(null) : rakefetLiveLines(d, today, null, false),
    needs ? Promise.resolve(null) : diverLiveLines(d, today),
  ]);
  const rakefetPart = needs
    ? null
    : rakefet
      ? rakefet.join("\n")
      : "ברקפת ובאגס לא הצלחתי לבדוק כרגע. הזמינות והמחיר מופיעים במערכת ההזמנות, דרך כפתור ההזמנה בעמוד הלינה.";
  const diverPart = needs
    ? null
    : divers
      ? divers.join("\n")
      : "בלינת הצוללים לא הצלחתי לבדוק כרגע. אפשר להזמין דרך עמוד הלינה או להתקשר ל-054-2444505.";
  return [
    "בדקתי זמינות בזמן אמת בסנטרל פארק, ביחידות רקפת ואגס ובלינת הצוללים.",
    cp,
    ...(rakefetPart ? ["", rakefetPart] : []),
    ...(diverPart ? ["", diverPart] : []),
    "",
    "לשאר יחידות הלינה אין לי בצ'אט חיבור לזמינות. הזמינות והמחיר שלהן מופיעים במערכת ההזמנות, דרך כפתור ההזמנה של כל יחידה בעמוד הלינה:",
    LODGING_PAGE,
  ].join("\n");
}

/**
 * Returns a safe reply for lodging availability/price questions about non-Central-Park units,
 * or for generic lodging availability with dates. Null means the existing flow continues.
 */
export async function otherLodgingAnswer(history: ChatTurn[], now: Date = new Date()): Promise<string | null> {
  const last = history.at(-1);
  if (!last || last.role !== "user") return null;
  const today = dateInTimeZone(now, JERUSALEM_TZ);
  const lastText = norm(last.content);
  if (/ריטריט|קורס|סדנ|התמחו|צלילה\s+חופשית|גלמפינג/.test(lastText)) return null;
  const ctx = contextOf(history);
  if (!ctx.scope && !ctx.cp) return null;
  const d = datesOf(ctx.texts, today);
  const hasDates = Boolean(d.checkIn);
  const lastAsks = ASK_WORDS.test(lastText) || findDates(lastText, today).length > 0;
  if (!ctx.asked && !lastAsks) return null;

  if (ctx.scope === "rakefet") {
    const named = miniHotelUnitIn(last.content) ?? lastNamedUnit(ctx.texts);
    return rakefetAnswer(d, today, named);
  }
  if (ctx.scope === "divers") return diverAnswer(d, today);
  if (ctx.scope === "other") {
    // "רקפת" inside a retreat description is not a lodging question.
    return safeOtherLodgingAnswer(ctx.scope, d);
  }
  if (ctx.cp && ctx.scope !== "generic") return null;
  // Generic lodging: only when availability or dates are involved.
  const avail = /זמינ|פנוי|פנויה|פנויים|פנויות|מקום|מחיר|כמה\s+עולה|עולה|עלות/.test(ctx.texts.map(norm).join(" "));
  if (!hasDates && !/זמינ|פנוי|פנויה|פנויים|פנויות|יש\s+מקום/.test(lastText)) return null;
  if (!avail && !hasDates) return null;
  return genericLodgingAnswer(d, today);
}

function lastNamedUnit(texts: string[]): MiniHotelUnit | null {
  for (let i = texts.length - 1; i >= 0; i -= 1) {
    const u = miniHotelUnitIn(texts[i]);
    if (u) return u;
  }
  return null;
}

// ---------- guard on AI replies ----------

const NON_CP_UNIT = /רקפת|אגס|סטודיו|סוויטת\s+משפחה|סוויטת\s+גארדן(?!\s+סנטרל)|לינת\s+(?:ה)?צוללים|לינה\s+לצוללים|בית\s+למטיילים|פרדייז|התמרים|גולף\s+רזידנס|אבני\s+החושן|יחיד(?:ה|ות)\s+(?:ה)?אירוח/;
const CLAIM = /פנוי|פנויה|פנויים|פנויות|יש\s+מקום|יש\s+לנו\s+מקום|זמין|זמינה|זמינות\s+מאושרת|מחיר\s+סופי|לכל\s+השהייה|תשלום\s+ראשוני|משלמים\s+עכשיו|מקדמה|איזו\s+יחידה\s+תרצו|איזו\s+סוויטה\s+תרצו|כן,?\s+יש/;
const STAY_TOTAL = /מחיר\s+סופי|לכל\s+השהייה|תשלום\s+ראשוני|משלמים\s+עכשיו|מקדמה|איזו\s+יחידה\s+תרצו\s+להזמין/;

/**
 * True when an AI reply claims availability or gives stay totals / pay-now amounts for lodging
 * that is not Central Park. Central Park replies from the rules flow never pass through here.
 */
export function aiLodgingClaimUnsafe(reply: string, history: ChatTurn[]): boolean {
  const r = norm(reply);
  const users = history.filter(t => t.role === "user").slice(-4).map(t => norm(t.content)).join(" ");
  const convoLodging = NON_CP_UNIT.test(users) || GENERIC_LODGING.test(users) || mentionsCentralPark(users) || /לינה|ללון/.test(users);
  const replyLodging = NON_CP_UNIT.test(r) || GENERIC_LODGING.test(r) || mentionsCentralPark(r) || /יחידה|סוויט/.test(r);
  if (!convoLodging && !replyLodging) return false;
  if (COURSE_LIKE.test(users) && !NON_CP_UNIT.test(r) && !/לינה/.test(users)) return false;
  // Stay totals and pay-now amounts are only legitimate in the Central Park rules flow.
  if (STAY_TOTAL.test(r)) return true;
  if (NON_CP_UNIT.test(r) && CLAIM.test(r)) return true;
  if (NON_CP_UNIT.test(users) && CLAIM.test(r)) return true;
  if ((GENERIC_LODGING.test(users) || /לינה/.test(users)) && /פנוי|פנויה|פנויים|פנויות|יש\s+מקום|כן,?\s+יש/.test(r)) return true;
  return false;
}

/** Safe fallback when an AI lodging reply was dropped. */
export async function safeLodgingFallback(history: ChatTurn[], now: Date = new Date()): Promise<string> {
  const today = dateInTimeZone(now, JERUSALEM_TZ);
  const ctx = contextOf(history);
  const users = history.filter(t => t.role === "user").slice(-4).map(t => t.content);
  const d = datesOf(ctx.texts.length ? ctx.texts : users, today);
  if (ctx.scope === "rakefet") return rakefetAnswer(d, today, lastNamedUnit(ctx.texts.length ? ctx.texts : users));
  if (ctx.scope === "divers") return diverAnswer(d, today);
  if (ctx.scope === "other") return safeOtherLodgingAnswer(ctx.scope, d);
  const all = norm(users.join(" "));
  if (RAKEFET.test(all) || GARDEN_NOT_CP.test(all)) return rakefetAnswer(d, today, lastNamedUnit(users));
  if (DIVERS.test(all)) return diverAnswer(d, today);
  if (mentionsCentralPark(all) && !GENERIC_LODGING.test(all.replace(/סנטרל\s*פארק/g, ""))) {
    return "בשביל סנטרל פארק אשמח לדעת תאריך כניסה, תאריך יציאה, מספר מבוגרים ומספר ילדים.";
  }
  return genericLodgingAnswer(d, today);
}
