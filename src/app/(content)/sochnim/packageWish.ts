/**
 * Turns a free Hebrew sentence for Moran into the same answers the package builder
 * already collects with chips (topics, who, people, dates, days, hours), then the
 * existing buildPackage() picks the catalog items. No external AI and no prices.
 */
import {
  INTERESTS, PEOPLE_CHIPS, STARTERS, buildPackage, monthOf, seasonOfMonth,
  type PackageItem, type Season,
} from "./packageData";

const L = "א-ת";

export const WISH_PLACEHOLDER = "ספרו לי במילים שלכם איזו חבילה תרצו";

export const WISH_ERRORS = {
  empty: "כתבו כמה מילים על החבילה שתרצו.",
  weather: "כדי שאוכל להרכיב חבילה, ספרו לי גם על נושא אחד לפחות: ים, מדבר, לינה, סדנאות או אוכל.",
  topic: "לא הצלחתי להבין איזו חבילה תרצו. ספרו לי על ים, מדבר, לינה, סדנה, אוכל או מסיבה.",
  none: "לא מצאתי מוצרים מתאימים בקטלוג. נסו לציין נושא כמו ים, מדבר, לינה או סדנאות.",
  fail: "משהו השתבש בהרכבת החבילה. נסו לנסח שוב.",
} as const;

export interface ParsedWish {
  interests: string[];
  who: string | null;
  people: string | null;
  dates: string | null;
  days: string | null;
  hours: string | null;
  /** set when the sentence names a season that a month name would not already imply */
  season: Season | null;
  weather: boolean;
  text: string;
}

export type WishResult = { ok: true; wish: ParsedWish } | { ok: false; error: string };

const norm = (t: string) =>
  t.toLowerCase().replace(/['"`׳״’‘”“]/g, "").replace(/[־–—]/g, "-").replace(/\s+/g, " ").trim();

/** A Hebrew word, also after the common prefixes ו ה ב ל כ מ ש. */
function hasWord(text: string, body: string): boolean {
  return new RegExp(`(?<![${L}])[והבלכמש]{0,3}(?:${body})(?![${L}])`).test(text);
}
const anyWord = (text: string, bodies: string[]) => bodies.some(b => hasWord(text, b));

const MONTHS = ["ינואר", "פברואר", "מרץ", "מרס", "אפריל", "מאי", "יוני", "יולי", "אוגוסט", "ספטמבר", "אוקטובר", "נובמבר", "דצמבר"];

const TOPICS: { key: string; words: string[] }[] = [
  { key: "marine", words: ["ים", "ימי", "ימית", "ימיות", "ימיים", "צלילה", "צלילת", "צלילות", "שנורקל", "שנרקול", "שנירקול", "שנורקלינג", "שנירקלינג", "יאכטה", "שייט", "קיאק", "סאפ", "סירה", "ריף"] },
  { key: "desert", words: ["מדבר", "גיפ", "גיפים", "קניון", "אופניים", "אופני", "סנפלינג", "טיפוס", "טרקטורון", "ערבה", "שטח"] },
  { key: "parties", words: ["מסיבה", "מסיבות", "מסיבת", "רווקים", "רווקות", "רווק", "רווקה"] },
  { key: "lodging", words: ["לינה", "לינת", "ללון", "לישון", "מלון", "צימר", "צימרים", "גלמפינג", "קמפינג", "אוהל", "אוהלים"] },
  { key: "workshops", words: ["סדנה", "סדנאות", "סדנת", "יוגה"] },
  { key: "food", words: ["אוכל", "ארוחה", "ארוחות", "ארוחת", "מסעדה", "כיבוד", "ברביקיו"] },
  { key: "deals", words: ["מבצע", "מבצעים", "מבצעי", "דיל", "דילים"] },
];

function topicsIn(text: string): string[] {
  const found = new Set(TOPICS.filter(t => anyWord(text, t.words)).map(t => t.key));
  return INTERESTS.map(i => i.key).filter(k => found.has(k));
}

function whoIn(text: string): string | null {
  if (anyWord(text, ["משפחה", "משפחתי", "משפחת", "פעוט", "פעוטות", "ילדים", "ילד"])) return "משפחה עם ילדים";
  if (anyWord(text, ["זוג", "זוגות", "זוגי", "רומנטי", "רומנטית"]) || /לשניים|(?<![א-ת])שניים(?![א-ת])/.test(text)) return "זוג";
  if (anyWord(text, ["חברים", "צעירים"]) || text.includes("חבר'ה")) return "חברים";
  if (anyWord(text, ["רווקים", "רווקות", "רווק", "רווקה", "מסיבה", "מסיבות", "מסיבת"])) return "חברים";
  if (anyWord(text, ["קבוצה", "קבוצת", "צוות", "כנס", "ארגון", "גיבוש", "חברה", "חברת"])) return "קבוצה / חברה";
  return null;
}

const NOT_A_HEADCOUNT = "ינואר|פברואר|מרץ|מרס|אפריל|מאי|יוני|יולי|אוגוסט|ספטמבר|אוקטובר|נובמבר|דצמבר|ימים|יום|שעות|שעה";

function peopleIn(text: string, who: string | null): string | null {
  if (/20\s*(?:ומעלה|\+)|מעל\s*20|יותר מ-?\s*20/.test(text)) return "20 ומעלה";
  const counted = text.match(/(\d{1,2})\s*-\s*(\d{1,2})\s*(?:אנשים|איש|משתתפים|משתתפות|אורחים|נפשות)/);
  const range = counted ?? text.match(new RegExp(`(\\d{1,2})\\s*-\\s*(\\d{1,2})(?!\\s*(?:ב)?(?:${NOT_A_HEADCOUNT}))`));
  if (range) {
    const chip = PEOPLE_CHIPS.find(p => p.label.replace("–", "-") === `${range[1]}-${range[2]}`);
    if (chip) return chip.label;
  }
  const n = text.match(/(\d{1,4})\s*(?:אנשים|איש|משתתפים|משתתפות|אורחים|נפשות)/);
  if (n) return n[1];
  const n2 = text.match(/(?:אנחנו|יש לנו|קבוצה של|משפחה של|לחברה של)\s*(\d{1,4})/);
  if (n2) return n2[1];
  if ((who === "זוג" && anyWord(text, ["זוג", "זוגות", "זוגי"])) || /לשניים|(?<![א-ת])שניים(?![א-ת])/.test(text)) return "1–2";
  return null;
}

function daysIn(text: string): string | null {
  if (/יום אחד|ליום אחד|יום בודד/.test(text)) return "יום אחד";
  if (/יומיים|שני ימים|(?<!\d)2 ימים|סוף שבוע|סופש/.test(text)) return "2 ימים";
  if (/שלושה ימים|שלוש ימים|(?<!\d)3 ימים/.test(text)) return "3 ימים";
  if (/ארבעה ימים|ארבע ימים|(?<!\d)4 ימים|4\+ ימים/.test(text)) return "4+ ימים";
  if (/(?<![א-ת])לשבוע(?![א-ת])|שבוע שלם/.test(text)) return "7 ימים";
  const m = text.match(/(\d{1,2})\s*ימים/);
  if (!m) return null;
  const n = Number(m[1]);
  if (n <= 1) return "יום אחד";
  if (n === 2) return "2 ימים";
  if (n === 3) return "3 ימים";
  if (n === 4) return "4+ ימים";
  return `${n} ימים`;
}

function hoursIn(text: string): string | null {
  if (/יום מלא|כל היום/.test(text)) return "יום מלא";
  if (/חצי יום/.test(text)) return "3-5 שעות";
  if (/עד 3 שעות|שעתיים|(?<![א-ת])שעה(?![א-ת])/.test(text)) return "עד 3 שעות";
  const m = text.match(/(\d{1,2})\s*שעות/);
  if (!m) return null;
  const n = Number(m[1]);
  if (n <= 3) return "עד 3 שעות";
  if (n <= 5) return "3-5 שעות";
  if (n <= 8) return "5-8 שעות";
  return "יום מלא";
}

function datesIn(text: string): { dates: string | null; season: Season | null } {
  if (/השבוע|בסוף השבוע/.test(text)) return { dates: "השבוע", season: null };
  if (/חודש הקרוב/.test(text)) return { dates: "בחודש הקרוב", season: null };
  if (/כמה חודשים/.test(text)) return { dates: "בעוד כמה חודשים", season: null };
  const month = MONTHS.find(m => text.includes(m));
  if (month) {
    const named = month === "מרס" ? "מרץ" : month;
    const range = text.match(new RegExp(`(\\d{1,2}\\s*-\\s*\\d{1,2}\\s*(?:ב)?${month})`));
    const dates = (range ? range[1].replace(/\s+/g, " ") : named).slice(0, 40);
    return { dates, season: null };
  }
  if (hasWord(text, "קיץ")) return { dates: "בקיץ", season: "summer" };
  if (hasWord(text, "חורף")) return { dates: "בחורף", season: "winter" };
  if (hasWord(text, "פסח")) return { dates: "פסח", season: "winter" };
  if (hasWord(text, "סוכות")) return { dates: "סוכות", season: "summer" };
  return { dates: null, season: null };
}

/** Read a free-text package request. Blank and topic-less sentences come back as an error, with the field left for another try. */
export function parsePackageWish(raw: string): WishResult {
  const text = norm(raw).slice(0, 500);
  if (!text) return { ok: false, error: WISH_ERRORS.empty };
  const weather = /מזג(?:\s+ה)?אוויר/.test(text);
  let interests = topicsIn(text);
  const who = whoIn(text);
  const people = peopleIn(text, who);
  let days = daysIn(text);
  let hours = hoursIn(text);
  const { dates, season } = datesIn(text);
  const starter = STARTERS.find(s => s.who === who);
  if (!interests.length && starter) interests = starter.interests.filter(k => k !== "weather");
  if (starter) {
    if (!days) days = starter.days;
    if (!hours) hours = starter.hours;
  }
  if (!interests.length) {
    return { ok: false, error: weather ? WISH_ERRORS.weather : WISH_ERRORS.topic };
  }
  return { ok: true, wish: { interests, who, people, dates, days, hours, season, weather, text } };
}

/** The catalog picks for a parsed wish, using the same builder the chips use. */
export function packageFromWish(all: PackageItem[], wish: ParsedWish): PackageItem[] {
  if (!wish.interests.length) return [];
  const mo = monthOf(wish.dates);
  const season = wish.season ?? seasonOfMonth(mo.month);
  return buildPackage(all, { interests: wish.interests, who: wish.who, days: wish.days, hours: wish.hours, season });
}
