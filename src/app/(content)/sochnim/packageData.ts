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
  /** gazetteer id (places.ts) when the product's own title/short/specs name a known place; never guessed */
  place?: string | null;
  /** preferred time of day: m morning, n noon, e evening, stay = lodging */
  slot?: Slot;
  /** units in this package. 1 when the headcount is unknown. Lodging stays 1; a jeep is one per 7 people; everything else is one per person. */
  qty?: number;
}
export type Slot = "m" | "n" | "e" | "stay";

export interface Interest { key: string; label: string; icon: string; paths: string[] }

export const INTERESTS: Interest[] = [
  { key: "marine", label: "אטרקציות ימיות", icon: "🌊", paths: ["/sochnim/marine-activity"] },
  { key: "desert", label: "אטרקציות מדבר", icon: "🏜️", paths: ["/sochnim/desert-trips"] },
  { key: "parties", label: "מסיבות ואירועי חוף", icon: "🎉", paths: ["/sochnim/beach-events-and-parties"] },
  { key: "weather", label: "מזג אוויר", icon: "⛅", paths: [] },
  { key: "lodging", label: "לינה", icon: "🛏️", paths: ["/sochnim/accommodation-in-eilat", "/sochnim/eilat-camping-site", "/sochnim/eilat-glamping-site"] },
  { key: "workshops", label: "סדנאות ופעילויות", icon: "🎨", paths: ["/sochnim/workshops"] },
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
  const units = (i: PackageItem) => Math.max(1, i.qty ?? 1);
  return { sum: priced.reduce((s, i) => s + (i.amount ?? 0) * units(i), 0), priced: priced.length, unpriced: items.length - priced.length };
}

/** An exact headcount ("6", "8"). Ranges ("6–10", "20 ומעלה") and an empty answer are not a known number. */
export function headcount(people: string | null | undefined): number | null {
  const t = (people ?? "").trim();
  if (!/^\d{1,4}$/.test(t)) return null;
  const n = Number(t);
  return n >= 1 && n <= 9999 ? n : null;
}

const flatName = (s: string) => s.toLowerCase().replace(/['"`׳״’‘”“]/g, "");

/** A jeep is priced per vehicle: one jeep seats up to 7 people. */
export function isJeepItem(item: { name: string }): boolean {
  return /גיפ|jeep/.test(flatName(item.name));
}

/** A lodging line is one unit for the whole group, not one per person. */
export function isLodgingItem(item: { interests?: string[]; slot?: string | null }): boolean {
  return item.slot === "stay" || !!item.interests?.includes("lodging");
}

/** Units of one catalog line for a known headcount. Unknown headcount stays 1, so a package with no number is unchanged. */
export function itemQty(item: { name: string; interests?: string[]; slot?: string | null }, people: string | null | undefined): number {
  const n = headcount(people);
  if (n == null) return 1;
  if (isJeepItem(item)) return Math.ceil(n / 7);
  if (isLodgingItem(item)) return 1;
  return n;
}

export function withQty<T extends { name: string; interests?: string[]; slot?: string | null }>(items: T[], people: string | null | undefined): T[] {
  return items.map(i => ({ ...i, qty: itemQty(i, people) }));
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

/** product meant only for big groups (e.g. "מעל 40 משתתפים", "11-40 משתתפים", "עד 50 איש") */
export function bigGroupOnly(name: string): boolean {
  if (/(?:מעל|עד) \d+ (?:איש|משתתפים)/.test(name) && !/עד 10 /.test(name)) return true;
  const r = name.match(/(\d+)\s*-\s*(\d+) משתתפים/);
  return !!r && parseInt(r[1], 10) >= 11;
}

export interface BuildAnswers {
  interests: string[];
  who: string | null;
  days?: string | null;
  hours?: string | null;
  season?: Season | null;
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
      if (who?.label !== "קבוצה / חברה" && bigGroupOnly(i.name)) s -= 3;
      s += seasonBoost(i, a.season);
      return s;
    };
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

export function packageQuery(opts: { dates?: string | null; days?: string | null; hours?: string | null; group?: string | null; tier?: string | null }): string {
  const q = new URLSearchParams();
  if (opts.group) q.set("g", opts.group.slice(0, 40));
  if (opts.tier) q.set("t", opts.tier.slice(0, 20));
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
  items.forEach(i => {
    const q = Math.max(1, i.qty ?? 1);
    if (i.amount != null && q > 1) lines.push(`• ${i.name} – ${fmtShekel(i.amount)} × ${q} = ${fmtShekel(i.amount * q)}`);
    else if (q > 1) lines.push(`• ${i.name}${i.price ? ` – ${i.price.replace(/\.00$/, "")} × ${q}` : i.level ? ` – ${i.level} × ${q}` : ` × ${q}`}`);
    else lines.push(`• ${i.name}${i.price ? ` – ${i.price.replace(/\.00$/, "")}` : i.level ? ` – ${i.level}` : ""}`);
  });
  lines.push("");
  if (t.priced) lines.push(`סה״כ (מחירים כפי שמופיעים באתר): ${fmtShekel(t.sum)}${t.unpriced ? ` + ${t.unpriced} פריטים ללא מחיר קבוע` : ""}`);
  if (opts.url) lines.push("", opts.url);
  return lines.join("\n");
}

/* ================= package engine extras (all rule-based over the copied public catalog) ================= */

export const isAddon = (i: PackageItem) => /שוברים|תוספות/.test(i.cat) || /^שובר|גלידה|קרטיב|בקבוק|צ'ייסר|כוס בירה/.test(i.name);
const CAMPING = /ציוד קמפינג|מנהלות שטח|הקפצות ציוד|משהו קר/;
/** one coarse "kind" per product, used for pairing and swaps */
export const kindOf = (i: PackageItem): string => i.interests.find(k => k !== "deals") ?? i.interests[0] ?? (CAMPING.test(i.cat) ? "camping" : "other");

/** preferred time of day, from the product's own title/short text */
export function slotOf(text: string, interests: string[]): Slot {
  if (interests.includes("lodging") && !interests.includes("marine") && !interests.includes("desert")) return "stay";
  if (/(?<![א-ת])[בהל]?(?:ערב|לילה)(?![א-ת])|שקיעה|כוכבים|מסיב|חשיכה|קריוקי|בר חוף/.test(text)) return "e";
  if (interests.includes("food") || /ארוח|צהרי/.test(text)) return "n";
  if (/בוקר|זריחה|צליל|שנורקל|שנירקול|סנפלינג|טיפוס|טיול רגלי|מסלול|קניון|נחל|הר /.test(text)) return "m";
  return "n";
}
export const SLOT_LABEL: Record<"m" | "n" | "e", string> = { m: "בוקר", n: "צהריים", e: "ערב" };
export const SLOT_ICON: Record<"m" | "n" | "e", string> = { m: "🌅", n: "☀️", e: "🌙" };

/* ---------- season (idea 8): no weather numbers, only the month ---------- */
export type Season = "summer" | "winter";
const MONTHS = ["ינואר", "פברואר", "מרץ", "אפריל", "מאי", "יוני", "יולי", "אוגוסט", "ספטמבר", "אוקטובר", "נובמבר", "דצמבר"];
/** month (1-12) named in the free-text dates, else a guess from the quick chips, else the current month */
export function monthOf(dates: string | null | undefined, now = new Date()): { month: number; fromDates: boolean } {
  const cur = now.getMonth() + 1;
  const t = (dates ?? "").trim();
  if (t) {
    for (let m = 0; m < 12; m++) if (t.includes(MONTHS[m]) || t.includes(MONTHS[m].replace("מרץ", "מרס"))) return { month: m + 1, fromDates: true };
    const num = t.match(/\d{1,2}\s*[./]\s*(\d{1,2})(?!\d)/);
    if (num) {
      const m = parseInt(num[1], 10);
      if (m >= 1 && m <= 12) return { month: m, fromDates: true };
    }
    if (/חודש הקרוב/.test(t)) return { month: (cur % 12) + 1, fromDates: true };
    if (/כמה חודשים/.test(t)) return { month: ((cur + 2) % 12) + 1, fromDates: true };
  }
  return { month: cur, fromDates: false };
}
export const seasonOfMonth = (m: number): Season => (m >= 5 && m <= 10 ? "summer" : "winter");
export function seasonNote(season: Season, fromDates: boolean): string {
  const when = fromDates ? "לפי התאריכים שבחרתם" : "לפי החודש הנוכחי (לא נבחרו תאריכים)";
  return season === "summer"
    ? `☀️ ${when} זו עונת הקיץ באילת (מאי–אוקטובר): העדפנו פעילויות ים, ופעילויות מדבר ושטח שובצו לבוקר המוקדם.`
    : `🍂 ${when} זו עונת החורף באילת (נובמבר–אפריל): עונה נוחה למדבר, לכן העדפנו אטרקציות מדבר וטיולי שטח.`;
}
export function seasonBoost(i: PackageItem, season?: Season | null): number {
  if (!season) return 0;
  const k = i.interests;
  if (season === "summer") return (k.includes("marine") ? 1.5 : 0) - (/טיול רגלי|הליכה/.test(i.name) ? 1 : 0);
  return k.includes("desert") ? 1.5 : 0;
}

/* ---------- itinerary (idea 1) ---------- */
export function daysCount(label: string | null | undefined): number | null {
  if (!label) return null;
  const c = DAYS_CHIPS.find(x => x.label === label);
  if (c) return c.score;
  const n = parseInt(label.replace(/\D/g, ""), 10);
  return n ? Math.min(7, Math.max(1, n)) : null;
}
export function slotsFor(hours: string | null | undefined): ("m" | "n" | "e")[] {
  const s = hours ? scoreHours(hours) : 3;
  return s <= 1 ? ["m"] : s === 2 ? ["m", "e"] : ["m", "n", "e"];
}
export interface Itinerary {
  stay: PackageItem[];
  days: { n: number; slots: { slot: "m" | "n" | "e"; items: PackageItem[] }[] }[];
  extra: PackageItem[];
}
export function buildItinerary(items: PackageItem[], o: { days?: string | null; hours?: string | null; season?: Season | null }): Itinerary {
  const stay = items.filter(i => i.slot === "stay");
  const addons = items.filter(i => i.slot !== "stay" && isAddon(i));
  const meals = items.filter(i => i.slot !== "stay" && !isAddon(i) && i.interests.includes("food"));
  const acts = items.filter(i => i.slot !== "stay" && !isAddon(i) && !i.interests.includes("food"));
  const slots = slotsFor(o.hours);
  const D = daysCount(o.days) ?? Math.min(7, Math.max(1, Math.ceil(acts.length / slots.length), meals.length ? 1 : 0));
  const ALL: ("m" | "n" | "e")[] = ["m", "n", "e"];
  const grid = Array.from({ length: D }, (_, d) => ({ n: d + 1, slots: ALL.map(slot => ({ slot, items: [] as PackageItem[] })) }));
  const order = (i: PackageItem): ("m" | "n" | "e")[] => {
    let p = (i.slot ?? "n") as "m" | "n" | "e";
    // summer: desert / field activities move to the early morning
    if (o.season === "summer" && p === "n" && (i.interests.includes("desert") || kindOf(i) === "camping")) p = "m";
    const rest = (p === "n" ? ["m", "e"] : p === "m" ? ["n", "e"] : ["n", "m"]) as ("m" | "n" | "e")[];
    return [p, ...rest].filter(x => slots.includes(x));
  };
  const extra: PackageItem[] = [];
  for (const i of acts) {
    let cell: { slot: string; items: PackageItem[] } | undefined;
    for (const s of order(i)) {
      for (const d of grid) {
        cell = d.slots.find(x => x.slot === s && x.items.length === 0);
        if (cell) break;
      }
      if (cell) break;
    }
    if (cell) cell.items.push(i);
    else extra.push(i);
  }
  // meals don't use activity hours: one per day at noon, spread over the days
  meals.forEach((m, n) => {
    if (n < D) grid[n].slots[1].items.push(m);
    else extra.push(m);
  });
  return {
    stay,
    days: grid.map(d => ({ n: d.n, slots: d.slots.filter(x => x.items.length || slots.includes(x.slot)) })),
    extra: extra.concat(addons),
  };
}

/* ---------- swap (idea 3) ---------- */
export function alternativesFor(item: PackageItem, all: PackageItem[], pkg: PackageItem[], n = 3, group?: string | null): PackageItem[] {
  const inPkg = new Set(pkg.map(p => p.id));
  const addon = isAddon(item);
  const ok = (i: PackageItem) => !inPkg.has(i.id) && isAddon(i) === addon && (group === "קבוצה / חברה" || !bigGroupOnly(i.name) || bigGroupOnly(item.name));
  const same = all.filter(i => ok(i) && i.cat === item.cat).sort((a, b) => b.rank - a.rank);
  const kind = kindOf(item);
  const near = all.filter(i => ok(i) && i.cat !== item.cat && kindOf(i) === kind).sort((a, b) => b.rank - a.rank);
  return same.concat(near).slice(0, n);
}

/* ---------- goes well together (idea 2) ---------- */
export const PAIRS: Record<string, string[]> = {
  marine: ["food", "parties", "lodging"],
  desert: ["food", "camping", "workshops"],
  parties: ["marine", "food"],
  workshops: ["desert", "food"],
  lodging: ["marine", "desert"],
  deals: ["lodging", "food"],
  food: ["parties", "marine"],
  camping: ["desert", "food"],
};
export const KIND_LABEL: Record<string, string> = { ...INTEREST_LABEL, camping: "ציוד ושטח", other: "נוסף" };
export function suggestFor(pkg: PackageItem[], all: PackageItem[], focus?: PackageItem | null, n = 3, group?: string | null): PackageItem[] {
  const inPkg = new Set(pkg.map(p => p.id));
  const present = new Set(pkg.map(kindOf));
  let kinds: string[];
  if (focus) kinds = PAIRS[kindOf(focus)] ?? [];
  else {
    const all0 = Array.from(present).flatMap(k => PAIRS[k] ?? []);
    kinds = all0.filter(k => !present.has(k));
    if (!kinds.length) kinds = all0;
  }
  const uniq = Array.from(new Set(kinds));
  const out: PackageItem[] = [];
  // round-robin across the paired kinds so the suggestions vary
  const pools = uniq.map(k => all.filter(i => !inPkg.has(i.id) && !isAddon(i) && kindOf(i) === k && (group === "קבוצה / חברה" || !bigGroupOnly(i.name))).sort((a, b) => b.rank - a.rank));
  for (let r = 0; out.length < n && r < 6; r++) for (const p of pools) if (p[r] && out.length < n && !out.includes(p[r])) out.push(p[r]);
  return out;
}

/* ---------- three tiers (idea 4) ---------- */
export type TierKey = "eco" | "rec" | "prem";
export const TIERS: { key: TierKey; label: string; icon: string }[] = [
  { key: "eco", label: "חסכונית", icon: "💰" },
  { key: "rec", label: "מומלצת", icon: "⭐" },
  { key: "prem", label: "פרימיום", icon: "💎" },
];
/** price used only to ORDER alternatives: the fixed site price, else the "from" number in deeptours' price hint */
const sortPrice = (i: PackageItem): number | null => i.amount ?? parseAmount(i.level);
export function tiersFrom(base: PackageItem[], all: PackageItem[], group?: string | null): Record<TierKey, PackageItem[]> {
  const fits = (i: PackageItem) => group === "קבוצה / חברה" || !bigGroupOnly(i.name);
  const baseIds = new Set(base.map(b => b.id));
  const pick = (cheap: boolean) => {
    const used = new Set<string>();
    const out: PackageItem[] = [];
    for (const item of base) {
      const pool = all.filter(i => i.id !== item.id && !baseIds.has(i.id) && i.cat === item.cat && isAddon(i) === isAddon(item) && fits(i) && !used.has(i.id));
      const priced = pool.concat(used.has(item.id) ? [] : [item]).filter(i => sortPrice(i) != null);
      priced.sort((a, b) => (cheap ? 1 : -1) * ((sortPrice(a) ?? 0) - (sortPrice(b) ?? 0)) || b.rank - a.rank);
      const chosen = priced[0] ?? (used.has(item.id) ? null : item);
      if (!chosen) continue;
      used.add(chosen.id);
      out.push(chosen);
    }
    return out;
  };
  return { eco: pick(true), rec: base.slice(), prem: pick(false) };
}

/* ---------- ready-made starters by audience (idea 5) ---------- */
export interface Starter { key: string; label: string; icon: string; interests: string[]; who: string; days: string; hours: string }
export const STARTERS: Starter[] = [
  { key: "family", label: "משפחות", icon: "👨‍👩‍👧", interests: ["marine", "desert", "food"], who: "משפחה עם ילדים", days: "2 ימים", hours: "3-5 שעות" },
  { key: "couple", label: "זוגות", icon: "💑", interests: ["marine", "desert", "lodging"], who: "זוג", days: "2 ימים", hours: "3-5 שעות" },
  { key: "team", label: "גיבוש לחברות", icon: "🤝", interests: ["desert", "workshops", "marine", "food"], who: "קבוצה / חברה", days: "יום אחד", hours: "יום מלא" },
  { key: "bach", label: "מסיבת רווקים/ות", icon: "🥂", interests: ["parties", "marine", "desert"], who: "חברים", days: "2 ימים", hours: "5-8 שעות" },
];

/* ---------- quote request to Itzik on WhatsApp (idea 7): a link the visitor presses, nothing is sent automatically ---------- */
import { isolateLtr } from "@/lib/quoteBidi";

export const QUOTE_PHONE = "972542444505";

/** "₪100 × 6 = ₪600" when the line has a unit price and more than one unit. Other text stays, with "× N" appended. */
function pricedByQty(raw: string, qty: number, unit?: number | null): string {
  if (!raw || qty <= 1) return raw;
  const n = unit != null ? unit : (/^[₪\d,\s.]+$/.test(raw.trim()) ? parseAmount(raw) : null);
  if (n == null) return `${raw} × ${qty}`;
  return `${fmtShekel(n)} × ${qty} = ${fmtShekel(n * qty)}`;
}

export function quoteText(items: PackageItem[], o: { group?: string | null; tier?: string | null; people?: string | null; dates?: string | null; days?: string | null; hours?: string | null; url?: string; notes?: Record<string, string>; priceText?: (i: PackageItem) => string }): string {
  const lines = ["שלום איציק, אשמח לקבל הצעת מחיר לחבילה שהרכבתי באתר 🌴", ""];
  if (o.group) lines.push(`🧭 סוג הקבוצה: ${o.group}`);
  if (o.tier) lines.push(`🏷️ רמת החבילה: ${o.tier}`);
  if (o.people) lines.push(`👥 מספר אנשים: ${o.people}`);
  if (o.dates) lines.push(`📅 תאריכים: ${o.dates}`);
  if (o.days) lines.push(`📆 משך החבילה: ${o.days}`);
  if (o.hours) lines.push(`⏰ שעות ביום: ${o.hours}`);
  lines.push("", "הפריטים:");
  items.forEach((i, n) => {
    const q = Math.max(1, i.qty ?? 1);
    const raw = o.priceText ? o.priceText(i) : i.price ? i.price.replace(/\.00$/, "") : i.level || "";
    const price = pricedByQty(raw, q, o.priceText ? null : i.amount);
    lines.push(`${n + 1}. ${i.name}${price ? ` – ${price}` : ""}`);
    const note = o.notes?.[i.id]?.trim();
    if (note) lines.push(`   הערות פריט: ${note}`);
  });
  if (o.url) lines.push("", `קישור לחבילה: ${o.url}`);
  return isolateLtr(lines.join("\n"));
}
export const quoteUrl = (text: string) => `https://wa.me/${QUOTE_PHONE}?text=${encodeURIComponent(isolateLtr(text))}`;
