/**
 * "הרכיבו חבילה": pure helpers (safe for client and server) for building a package out of the copied public catalog.
 * No agent prices, no login. Share links are stateless: /k/<nonce>.<people>.<5-char product keys>.
 */

export interface PackageItem {
  id: string;
  /** first 5 chars of the product's public share token, used inside package links */
  key: string;
  name: string;
  short: string;
  path: string;
  /** full public share token of the product (/s/<token>) */
  token: string;
  /** price as shown on the site, e.g. ₪448.00 */
  price: string | null;
  amount: number | null;
  /** textual price hint copied from deeptours (e.g. "החל מ- 100 ש"ח לאדם"), only when there is no fixed price */
  level: string | null;
  thumb: string | null;
  /** interest keys the product belongs to */
  interests: string[];
  /** sub-category path, used to vary the picks */
  cat: string;
  /** how "main" the product is (image, price, amount of copied text) */
  rank: number;
}

export interface Interest { key: string; label: string; icon: string; paths: string[] }

export const INTERESTS: Interest[] = [
  { key: "marine", label: "אטרקציות ימיות", icon: "🌊", paths: ["/sochnim/marine-activity"] },
  { key: "desert", label: "אטרקציות מדבר", icon: "🏜️", paths: ["/sochnim/desert-trips"] },
  { key: "parties", label: "מסיבות ואירועי חוף", icon: "🎉", paths: ["/sochnim/beach-events-and-parties"] },
  { key: "weather", label: "מזג אוויר", icon: "⛅", paths: [] },
  { key: "lodging", label: "לינה", icon: "🛏️", paths: ["/sochnim/accommodation-in-eilat", "/sochnim/more/79", "/sochnim/more/95"] },
  { key: "workshops", label: "סדנאות", icon: "🎨", paths: ["/sochnim/workshops"] },
  { key: "deals", label: "מבצעי חופשה", icon: "🏷️", paths: ["/sochnim/desert-and-sea-packages"] },
  { key: "food", label: "אוכל ושתייה", icon: "🍽️", paths: ["/sochnim/food-and-beverage"] },
];
export const INTEREST_LABEL: Record<string, string> = Object.fromEntries(INTERESTS.map(i => [i.key, i.label]));

export const WEATHER_URL = "https://www.google.com/search?q=" + encodeURIComponent("מזג אוויר אילת");

export const PEOPLE_CHIPS = [
  { label: "1–2", code: "a" },
  { label: "3–5", code: "b" },
  { label: "6–10", code: "c" },
  { label: "11–20", code: "d" },
  { label: "20 ומעלה", code: "e" },
];
export const WHO_CHIPS = [
  { label: "זוג", re: /זוג|רומנט|שניים|לשניים/ },
  { label: "משפחה עם ילדים", re: /משפח|ילדים|ילד|פעוט|קטנים/ },
  { label: "חברים", re: /חברים|חבר'ה|צעירים|מסיב/ },
  { label: "קבוצה / חברה", re: /קבוצ|חברה|צוות|כנס|ארגון|אירוע/ },
];
export const parseAmount = (price: string | null | undefined): number | null => {
  if (!price) return null;
  const m = price.replace(/,/g, "").match(/(\d+(?:\.\d+)?)/);
  return m ? Math.round(parseFloat(m[1])) : null;
};
export const fmtShekel = (n: number) => "₪" + Math.round(n).toLocaleString("en-US");

export function totalOf(items: PackageItem[]) {
  const priced = items.filter(i => i.amount != null);
  return { sum: priced.reduce((s, i) => s + (i.amount ?? 0), 0), priced: priced.length, unpriced: items.length - priced.length };
}

export const DAYS_CHIPS = [
  { label: "יום אחד", score: 1 },
  { label: "2 ימים", score: 2 },
  { label: "3 ימים", score: 3 },
  { label: "4+ ימים", score: 4 },
];
export const HOURS_CHIPS = [
  { label: "עד 3 שעות", score: 1 },
  { label: "3-5 שעות", score: 2 },
  { label: "5-8 שעות", score: 3 },
  { label: "יום מלא", score: 4 },
];

const scoreDays = (label: string | null | undefined): number => {
  const c = DAYS_CHIPS.find(x => x.label === label);
  if (c) return c.score;
  if (!label) return 2;
  const n = parseInt(label.replace(/\D/g, ""), 10);
  if (!n) return 2;
  return Math.min(4, Math.max(1, n));
};
const scoreHours = (label: string | null | undefined): number => {
  const c = HOURS_CHIPS.find(x => x.label === label);
  if (c) return c.score;
  if (!label) return 2;
  const n = parseInt(label.replace(/\D/g, ""), 10);
  if (!n) return 2;
  if (n <= 3) return 1;
  if (n <= 5) return 2;
  if (n <= 8) return 3;
  return 4;
};

export interface BuildAnswers {
  interests: string[];
  who: string | null;
  days?: string | null;
  hours?: string | null;
}

/** Rule-based pick over the catalog: per chosen interest the most substantial products, varied across sub-categories, softly matched to the group. The package is a starting point for a separate price quote. */
export function buildPackage(all: PackageItem[], a: BuildAnswers): PackageItem[] {
  const keys = a.interests.filter(k => k !== "weather");
  if (!keys.length) return [];
  const scaled = !!(a.days || a.hours);
  const target = Math.min(20, Math.max(2, scoreDays(a.days) * scoreHours(a.hours)));
  const per = scaled
    ? Math.max(1, Math.ceil(target / keys.length))
    : keys.length === 1 ? 4 : keys.length === 2 ? 3 : 2;
  const who = WHO_CHIPS.find(w => w.label === a.who);
  const chosen: PackageItem[] = [];
  const seen = new Set<string>();
  for (const k of keys) {
    const score = (i: PackageItem) => {
      let s = i.rank;
      if (who && who.re.test(`${i.name} ${i.short}`)) s += 2;
      if (who?.label !== "קבוצה / חברה" && /(?:מעל|עד) \d+ איש/.test(i.name)) s -= 3;
      return s;
    };
    const isAddon = (i: PackageItem) => /שוברים|תוספות/.test(i.cat) || /^שובר|גלידה|קרטיב|בקבוק|צ'ייסר|כוס בירה/.test(i.name);
    const all0 = all.filter(i => i.interests.includes(k) && !seen.has(i.id));
    const main = all0.filter(i => !isAddon(i));
    // vouchers and add-ons (single drinks, ice cream...) are not package anchors: used only when nothing else is left
    const cands = (main.length >= per ? main : all0).sort((x, y) => score(y) - score(x));
    const picks: PackageItem[] = [];
    const cats = new Set<string>();
    for (const c of cands) {
      if (picks.length >= per) break;
      if (!cats.has(c.cat)) {
        picks.push(c);
        cats.add(c.cat);
      }
    }
    for (const c of cands) {
      if (picks.length >= per) break;
      if (!picks.includes(c)) picks.push(c);
    }
    picks.forEach(p => {
      seen.add(p.id);
      chosen.push(p);
    });
  }
  return chosen;
}

/* ---------- share links ---------- */

export const peopleToCode = (label: string | null): string => {
  if (!label) return "0";
  const chip = PEOPLE_CHIPS.find(p => p.label === label);
  if (chip) return chip.code;
  const n = label.replace(/\D/g, "").slice(0, 4);
  return n ? "n" + n : "0";
};
export const codeToPeople = (code: string): string | null => {
  const chip = PEOPLE_CHIPS.find(p => p.code === code);
  if (chip) return chip.label;
  const m = code.match(/^n(\d{1,4})$/);
  return m ? m[1] : null;
};

const ALNUM = "abcdefghijklmnopqrstuvwxyzABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789";
export function newNonce(len = 10): string {
  const bytes = new Uint8Array(len);
  crypto.getRandomValues(bytes);
  return Array.from(bytes, b => ALNUM[b % ALNUM.length]).join("");
}

export function encodePackageToken(nonce: string, people: string | null, items: PackageItem[]): string {
  return `${nonce}.${peopleToCode(people)}.${items.map(i => i.key).join("")}`;
}

export function decodePackageToken(token: string, all: PackageItem[]): { items: PackageItem[]; people: string | null } | null {
  const parts = token.split(".");
  if (parts.length !== 3 || !/^[A-Za-z0-9]{8,16}$/.test(parts[0]) || !parts[2] || parts[2].length % 5 !== 0 || parts[2].length > 5 * 40) return null;
  const byKey = new Map(all.map(i => [i.key, i]));
  const items: PackageItem[] = [];
  for (let n = 0; n < parts[2].length; n += 5) {
    const it = byKey.get(parts[2].slice(n, n + 5));
    if (it && !items.includes(it)) items.push(it);
  }
  if (!items.length) return null;
  return { items, people: codeToPeople(parts[1]) };
}

export function packageQuery(opts: { dates?: string | null; days?: string | null; hours?: string | null }): string {
  const q = new URLSearchParams();
  if (opts.dates) q.set("d", opts.dates.slice(0, 40));
  if (opts.days) q.set("y", opts.days.slice(0, 40));
  if (opts.hours) q.set("h", opts.hours.slice(0, 40));
  const s = q.toString();
  return s ? `?${s}` : "";
}

export function summaryText(items: PackageItem[], opts: { people?: string | null; dates?: string | null; days?: string | null; hours?: string | null; url?: string }): string {
  const t = totalOf(items);
  const lines = ["החבילה שהרכבתי באתר הסוכנים 🌴", ""];
  if (opts.people) lines.push(`👥 מספר אנשים: ${opts.people}`);
  if (opts.dates) lines.push(`📅 תאריכים: ${opts.dates}`);
  if (opts.days) lines.push(`📆 משך החבילה: ${opts.days}`);
  if (opts.hours) lines.push(`⏰ שעות ביום: ${opts.hours}`);
  if (opts.people || opts.dates || opts.days || opts.hours) lines.push("");
  items.forEach(i => lines.push(`• ${i.name}${i.price ? ` – ${i.price.replace(/\.00$/, "")}` : i.level ? ` – ${i.level}` : ""}`));
  lines.push("");
  if (t.priced) lines.push(`סה״כ (מחירים כפי שמופיעים באתר): ${fmtShekel(t.sum)}${t.unpriced ? ` + ${t.unpriced} פריטים ללא מחיר קבוע` : ""}`);
  if (opts.url) lines.push("", opts.url);
  return lines.join("\n");
}
