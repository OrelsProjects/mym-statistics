/**
 * Course calendar of the Deep Siam club: https://deepsiam.co.il/he/calendar/ ("יומן קורסים").
 * The page embeds a public Google Calendar, whose public iCalendar feed is read here (GET only).
 *
 * The calendar is the club's working calendar and also holds private entries (names, tasks,
 * notes). Only titles that are exactly a known course or specialty are used, and descriptions,
 * attendees and locations are never read, so nothing private leaves this module.
 */
import { dateInTimeZone, JERUSALEM_TZ } from "@/lib/scubacloud/parseSummary";
import { CLUB_PHONE } from "./copy";
import type { ChatTurn } from "./reply";
import { EN_COURSE_LABEL } from "./englishCopy";
import type { ChatLocale } from "./locale";

export const COURSE_CALENDAR_PAGE = "https://deepsiam.co.il/he/calendar/";
const ICS_URL = "https://calendar.google.com/calendar/ical/deepsiamisrael%40gmail.com/public/basic.ics";
const CACHE_MS = 10 * 60 * 1000;
const HORIZON_DAYS = 240;

export type CourseOccurrence = {
  course: string;
  start: string;
  /** Inclusive last day. */
  end: string;
  full: boolean;
  english: boolean;
};

type Course = { key: string; label: string; titles: string[]; ask: RegExp };

/** Calendar titles (after cleaning) mapped to the course they stand for. */
const COURSES: Course[] = [
  { key: "deep", label: "התמחות עומק", titles: ["התמחות עומק", "צולל עומק", "עומק"], ask: /עומק/ },
  { key: "nav", label: "התמחות ניווט", titles: ["התמחות ניווט", "ניווט", "קורס ניווט"], ask: /ניווט/ },
  { key: "buoyancy", label: "התמחות איזון", titles: ["התמחות איזון", "המתחות איזון", "איזון", "איזון מושלם"], ask: /איזון/ },
  { key: "wreck", label: "התמחות ספינות טרופות", titles: ["התמחות ספינות טרופות", "התמחות ספינות טבועות", "ספינות טרופות", "ספינות"], ask: /ספינות|טרופות|טבועות/ },
  { key: "night", label: "התמחות לילה", titles: ["התמחות לילה", "התמחות לילה וראות מוגבלת", "לילה", "צולל לילה"], ask: /(?<!צ)לילה/ },
  { key: "rescue", label: "קורס צולל הצלה ועזרה ראשונה", titles: ["התמחות הצלה", "התמחוית הצלה", "התמחות הצלה ועזרה ראשונה", "קורס הצלה", "קורס צולל הצלה", "קןרס צולל הצלה", "צולל הצלה", "קורס הצלה ועזרה ראשונה", "הצלה", "הצלה וע\"ר"], ask: /הצלה/ },
  { key: "scooter", label: "התמחות סקוטרים", titles: ["התמחות סקוטרים", "קורס סקוטרים"], ask: /סקוטר/ },
  { key: "sidemount", label: "התמחות סיידמאונט", titles: ["התמחות סיידמאונט", "קורס סיידמאונט"], ask: /סייד/ },
  { key: "search", label: "התמחות סריקה וחילוץ", titles: ["התמחות סריקה והצפה", "התמחות סריקה וחילוץ"], ask: /סריקה|חילוץ/ },
  { key: "drysuit", label: "קורס חליפה יבשה", titles: ["התמחות חליפה יבשה", "קורס חליפה יבשה"], ask: /חליפה יבשה/ },
  { key: "nitrox", label: "קורס נייטרוקס", titles: ["קורס נייטרוקס", "קורס צולל נייטרוקס"], ask: /נייטרוקס|ניטרוקס/ },
  { key: "dm", label: "קורס דייבמאסטר", titles: ["קורס דייבמאסטר", "דייבמאסטר", "דייב מאסטר", "dive master"], ask: /דייב\s*מאסטר|divemaster|dive master/ },
  { key: "ai", label: "קורס עוזר מדריך", titles: ["קורס עוזר מדריך", "עוזר מדריך", "קורס מדריך-עוזר"], ask: /עוזר מדריך|מדריך[-\s]עוזר/ },
  { key: "ow12", label: "קורס כוכב 1+2", titles: ["כוכב 1+2", "קורס צלילה כוכב 1+2"], ask: /כוכב\s*(1\s*\+\s*2|אחד ושניים)|קורס צלילה(?!.*(היכרות))/ },
  { key: "ow1", label: "קורס כוכב 1", titles: ["כוכב 1", "קורס צלילה כוכב 1"], ask: /כוכב\s*(1|ראשון)(?!\s*\+)/ },
  { key: "ow2", label: "קורס כוכב שני", titles: ["כוכב שני", "קורס צלילה כוכב שני", "כוכב שני (כיפור)"], ask: /כוכב\s*(2|שני)(?!\s*\+)/ },
  { key: "idc", label: "קורס מדריכים", titles: ["קורס מדריכים"], ask: /קורס מדריכים|מדריכים/ },
  { key: "ccr", label: "קורס מערכת סגורה", titles: ["קורס מערכת סגורה"], ask: /מערכת סגורה/ },
  { key: "tech", label: "קורס טכני", titles: ["קורס טכני", "קורס טכני בסיסי", "קורס טכני בסיסי IANTD", "intro to tech"], ask: /קורס טכני|צלילה טכנית|intro to tech/ },
];

const TITLE_INDEX = new Map<string, Course>();
for (const c of COURSES) for (const t of c.titles) TITLE_INDEX.set(t, c);

function cleanTitle(raw: string): { title: string; full: boolean; english: boolean } {
  let t = raw.replace(/\\,/g, ",").replace(/\\n/gi, " ").replace(/\\;/g, ";").replace(/\s+/g, " ").trim().toLowerCase();
  const full = /מלא|לא נותרו מקומות/.test(t);
  const english = /אנגלית/.test(t);
  t = t
    .replace(/\((?:[^)]*)\)/g, " ")
    .replace(/\s*-\s*(?:יש מקום אחד|ההתמחות מלאה|הקורס מלא).*$/, "")
    .replace(/\s+/g, " ")
    .trim();
  return { title: t, full, english };
}

export function courseOfTitle(raw: string): { course: Course; full: boolean; english: boolean } | null {
  if (/^\s*\(T\)/i.test(raw)) return null;
  const c = cleanTitle(raw);
  const course = TITLE_INDEX.get(c.title);
  return course ? { course, full: c.full, english: c.english } : null;
}

/* ---------------- iCalendar parsing ---------------- */

export const COURSES_FOR_BOOKING: Course[] = COURSES;

type Prop = { name: string; params: Record<string, string>; value: string };
type Event = { props: Prop[] };

function unfold(text: string): string[] {
  return text.replace(/\r\n/g, "\n").replace(/\n[ \t]/g, "").split("\n");
}

function parseProp(line: string): Prop | null {
  const colon = (() => {
    let q = false;
    for (let i = 0; i < line.length; i += 1) {
      if (line[i] === '"') q = !q;
      if (line[i] === ":" && !q) return i;
    }
    return -1;
  })();
  if (colon < 0) return null;
  const left = line.slice(0, colon).split(";");
  const params: Record<string, string> = {};
  for (const p of left.slice(1)) {
    const eq = p.indexOf("=");
    if (eq > 0) params[p.slice(0, eq).toUpperCase()] = p.slice(eq + 1).replace(/"/g, "");
  }
  return { name: left[0].toUpperCase(), params, value: line.slice(colon + 1) };
}

function parseEvents(ics: string): Event[] {
  const events: Event[] = [];
  let current: Event | null = null;
  let depth = 0; // inside VALARM etc.
  for (const line of unfold(ics)) {
    if (/^BEGIN:VEVENT\s*$/.test(line)) {
      current = { props: [] };
      continue;
    }
    if (/^END:VEVENT\s*$/.test(line)) {
      if (current) events.push(current);
      current = null;
      continue;
    }
    if (!current) continue;
    if (/^BEGIN:/.test(line)) {
      depth += 1;
      continue;
    }
    if (/^END:/.test(line)) {
      depth = Math.max(0, depth - 1);
      continue;
    }
    if (depth) continue;
    const p = parseProp(line);
    if (p) current.props.push(p);
  }
  return events;
}

const prop = (e: Event, name: string) => e.props.find(p => p.name === name);

/** Calendar date (YYYY-MM-DD) of a DTSTART/DTEND/EXDATE/RECURRENCE-ID value, in Israel time. */
function dateOf(p: Prop, value = p.value): string {
  const v = value.trim();
  if (/^\d{8}$/.test(v)) return v.slice(0, 4) + "-" + v.slice(4, 6) + "-" + v.slice(6, 8);
  const m = v.match(/^(\d{4})(\d{2})(\d{2})T(\d{2})(\d{2})(\d{2})(Z?)$/);
  if (!m) return "";
  if (m[7] === "Z") {
    return dateInTimeZone(new Date(Date.UTC(+m[1], +m[2] - 1, +m[3], +m[4], +m[5], +m[6])), JERUSALEM_TZ);
  }
  return m[1] + "-" + m[2] + "-" + m[3];
}

const isDateOnly = (p: Prop) => p.params.VALUE === "DATE" || /^\d{8}$/.test(p.value.trim());

const DAY = 86_400_000;
const toUtc = (iso: string) => {
  const [y, m, d] = iso.split("-").map(Number);
  return Date.UTC(y, m - 1, d);
};
const fromUtc = (ms: number) => new Date(ms).toISOString().slice(0, 10);
const addDays = (iso: string, n: number) => fromUtc(toUtc(iso) + n * DAY);
const weekday = (iso: string) => new Date(toUtc(iso)).getUTCDay();
const DAYS: Record<string, number> = { SU: 0, MO: 1, TU: 2, WE: 3, TH: 4, FR: 5, SA: 6 };

type Rule = { freq: string; interval: number; until: string | null; count: number | null; byday: string[] };

function parseRule(value: string): Rule {
  const parts = Object.fromEntries(value.split(";").map(p => p.split("=") as [string, string]));
  let until: string | null = null;
  if (parts.UNTIL) {
    const u = parts.UNTIL;
    until = u.slice(0, 4) + "-" + u.slice(4, 6) + "-" + u.slice(6, 8);
    if (u.endsWith("Z") && u.length > 8) {
      until = dateInTimeZone(new Date(Date.UTC(+u.slice(0, 4), +u.slice(4, 6) - 1, +u.slice(6, 8), +u.slice(9, 11), +u.slice(11, 13))), JERUSALEM_TZ);
    }
  }
  return {
    freq: (parts.FREQ || "").toUpperCase(),
    interval: Math.max(1, Number(parts.INTERVAL || 1)),
    until,
    count: parts.COUNT ? Number(parts.COUNT) : null,
    byday: parts.BYDAY ? parts.BYDAY.split(",") : [],
  };
}

/** Start dates (YYYY-MM-DD) generated by a recurrence rule, up to windowEnd. */
function expand(start: string, rule: Rule, windowEnd: string): string[] {
  const out: string[] = [];
  const limit = rule.until && rule.until < windowEnd ? rule.until : windowEnd;
  const push = (d: string) => {
    if (d >= start && d <= limit) out.push(d);
    return rule.count != null && out.length >= rule.count;
  };
  if (rule.freq === "DAILY") {
    for (let d = start; d <= limit; d = addDays(d, rule.interval)) if (push(d)) break;
  } else if (rule.freq === "WEEKLY") {
    const days = (rule.byday.length ? rule.byday.map(b => DAYS[b.slice(-2)]) : [weekday(start)]).filter(n => n != null);
    // Weeks start on Sunday (WKST=SU in this calendar, and the default is Monday only for non-Sunday weeks; interval steps are whole weeks).
    const weekStart = addDays(start, -weekday(start));
    let done = false;
    for (let w = weekStart; !done && w <= limit; w = addDays(w, 7 * rule.interval)) {
      for (const wd of [...days].sort((a, b) => a - b)) {
        const d = addDays(w, wd);
        if (d > limit) break;
        if (push(d)) {
          done = true;
          break;
        }
      }
    }
  } else if (rule.freq === "MONTHLY") {
    const [sy, sm] = start.split("-").map(Number);
    let done = false;
    for (let k = 0; !done && k < 600; k += rule.interval) {
      const y = sy + Math.floor((sm - 1 + k) / 12);
      const m = ((sm - 1 + k) % 12) + 1;
      const first = y + "-" + String(m).padStart(2, "0") + "-01";
      if (first > limit) break;
      const daysInMonth = new Date(Date.UTC(y, m, 0)).getUTCDate();
      const candidates: string[] = [];
      if (rule.byday.length) {
        for (const b of rule.byday) {
          const wd = DAYS[b.slice(-2)];
          const nth = Number(b.slice(0, -2) || 0);
          const matches: string[] = [];
          for (let d = 1; d <= daysInMonth; d += 1) {
            const iso = y + "-" + String(m).padStart(2, "0") + "-" + String(d).padStart(2, "0");
            if (weekday(iso) === wd) matches.push(iso);
          }
          if (!nth) candidates.push(...matches);
          else if (nth > 0 && matches[nth - 1]) candidates.push(matches[nth - 1]);
          else if (nth < 0 && matches[matches.length + nth]) candidates.push(matches[matches.length + nth]);
        }
      } else {
        const dom = Number(start.slice(8));
        if (dom <= daysInMonth) candidates.push(y + "-" + String(m).padStart(2, "0") + "-" + String(dom).padStart(2, "0"));
      }
      for (const d of candidates.sort()) {
        if (d > limit) continue;
        if (push(d)) {
          done = true;
          break;
        }
      }
    }
  }
  // The first occurrence is DTSTART itself, even if it does not match BYDAY.
  if (!out.includes(start) && start <= limit) out.unshift(start);

  if (rule.freq === "YEARLY") {
    for (let y = Number(start.slice(0, 4)); ; y += rule.interval) {
      const d = y + start.slice(4);
      if (d > limit) break;
      if (push(d)) break;
    }
  }
  return out;
}

/** All course occurrences in the feed, including recurring ones, without private entries. */
export function parseCourseCalendar(ics: string, from: string, to: string): CourseOccurrence[] {
  const events = parseEvents(ics);
  type Item = { uid: string; start: string; end: string; summary: string; rrule: string | null; exdates: Set<string>; rid: string | null; allDay: boolean; cancelled: boolean };
  const items: Item[] = [];
  for (const e of events) {
    const ds = prop(e, "DTSTART");
    if (!ds) continue;
    const start = dateOf(ds);
    if (!start) continue;
    const de = prop(e, "DTEND");
    let end = start;
    if (de) {
      const deDate = dateOf(de);
      if (deDate) {
        // All-day DTEND is exclusive.
        end = isDateOnly(de) ? addDays(deDate, -1) : deDate;
        if (end < start) end = start;
      }
    }
    const exdates = new Set<string>();
    for (const p of e.props.filter(p => p.name === "EXDATE")) {
      for (const v of p.value.split(",")) {
        const d = dateOf(p, v);
        if (d) exdates.add(d);
      }
    }
    const ridProp = prop(e, "RECURRENCE-ID");
    items.push({
      uid: prop(e, "UID")?.value.trim() ?? "",
      start,
      end,
      summary: prop(e, "SUMMARY")?.value ?? "",
      rrule: prop(e, "RRULE")?.value ?? null,
      exdates,
      rid: ridProp ? dateOf(ridProp) : null,
      allDay: isDateOnly(ds),
      cancelled: (prop(e, "STATUS")?.value ?? "").trim().toUpperCase() === "CANCELLED",
    });
  }
  const overrides = new Map<string, Item>();
  for (const it of items) if (it.rid) overrides.set(it.uid + "|" + it.rid, it);

  const out: CourseOccurrence[] = [];
  const emit = (it: Item, start: string, end: string) => {
    if (it.cancelled) return;
    const c = courseOfTitle(it.summary);
    if (!c) return;
    if (end < from || start > to) return;
    out.push({ course: c.course.key, start, end, full: c.full, english: c.english });
  };
  for (const it of items) {
    if (it.rid) continue;
    if (!it.rrule) {
      emit(it, it.start, it.end);
      continue;
    }
    const length = Math.round((toUtc(it.end) - toUtc(it.start)) / DAY);
    const rule = parseRule(it.rrule);
    for (const d of expand(it.start, rule, to)) {
      if (it.exdates.has(d)) continue;
      const ov = overrides.get(it.uid + "|" + d);
      if (ov) continue; // emitted below
      emit(it, d, addDays(d, length));
    }
  }
  for (const ov of Array.from(overrides.values())) emit(ov, ov.start, ov.end);

  const seen = new Set<string>();
  return out
    .filter(o => {
      const k = o.course + "|" + o.start;
      if (seen.has(k)) return false;
      seen.add(k);
      return true;
    })
    .sort((a, b) => a.start.localeCompare(b.start));
}

/* ---------------- loading with a short cache ---------------- */

let cache: { at: number; ics: string } | null = null;
let inflight: Promise<string> | null = null;

async function loadIcs(): Promise<string> {
  if (cache && Date.now() - cache.at < CACHE_MS) return cache.ics;
  if (!inflight) {
    inflight = (async () => {
      const res = await fetch(ICS_URL, { cache: "no-store", signal: AbortSignal.timeout(10_000) });
      if (!res.ok) throw new Error("calendar " + res.status);
      const text = await res.text();
      if (!text.includes("BEGIN:VCALENDAR")) throw new Error("calendar format");
      cache = { at: Date.now(), ics: text };
      return text;
    })().finally(() => {
      inflight = null;
    });
  }
  try {
    return await inflight;
  } catch (err) {
    // Keep serving a recent copy if the refresh failed.
    if (cache && Date.now() - cache.at < 6 * 60 * 60 * 1000) return cache.ics;
    throw err;
  }
}

/** Upcoming course occurrences (still running or later), or null when the calendar can't be read. */
export async function upcomingCourses(now: Date = new Date()): Promise<CourseOccurrence[] | null> {
  const today = dateInTimeZone(now, JERUSALEM_TZ);
  try {
    const ics = await loadIcs();
    return parseCourseCalendar(ics, today, addDays(today, HORIZON_DAYS)).filter(o => o.end >= today);
  } catch {
    return null;
  }
}

/** Public calendar event: course key, start date, exclusive end date. No titles from the feed. */
export type PublicCourseEvent = { k: string; s: string; e: string };

const PUBLIC_HORIZON_DAYS = 220;

function monthStart(iso: string): string {
  return iso.slice(0, 7) + "-01";
}

/** Convert parsed occurrences to the public calendar shape (exclusive end dates). */
export function toPublicCourseEvents(occurrences: CourseOccurrence[]): PublicCourseEvent[] {
  return occurrences.map(o => ({ k: o.course, s: o.start, e: addDays(o.end, 1) }));
}

/**
 * Read-only public course dates for /deepsiam/calendar.
 * Reuses the same ICS fetch, title whitelist and (T) filter as the chat calendar.
 * Descriptions, attendees and locations are never read.
 */
export async function publicCourseCalendar(now: Date = new Date()): Promise<{
  today: string;
  ev: PublicCourseEvent[];
  synced: boolean;
}> {
  const today = dateInTimeZone(now, JERUSALEM_TZ);
  const from = monthStart(addDays(monthStart(today), -1));
  const to = addDays(today, PUBLIC_HORIZON_DAYS);
  try {
    const ics = await loadIcs();
    return { today, ev: toPublicCourseEvents(parseCourseCalendar(ics, from, to)), synced: true };
  } catch {
    return { today, ev: [], synced: false };
  }
}

/* ---------------- questions and answers ---------------- */

const norm = (text: string) => text.toLowerCase().replace(/['"\u0060׳״’‘”“]/g, "").replace(/\s+/g, " ").trim();

export type CourseQuestion = { courses: string[]; overview: boolean };

/** A question about when a course or specialty takes place, answered from the course calendar. */
const EN_COURSE_ASK: Record<string, RegExp> = {
  deep: /\bdeep(?: diver)?(?: specialty)?\b/,
  nav: /\bnavigation(?: specialty)?\b/,
  buoyancy: /\bbuoyancy(?: specialty)?\b/,
  wreck: /\bwreck(?: specialty)?\b/,
  night: /\bnight(?: diving)?(?: specialty)?\b/,
  rescue: /\brescue(?: diver)?\b/,
  scooter: /\bscooter(?: specialty)?\b/,
  sidemount: /\bsidemount\b/,
  search: /\bsearch and recovery\b/,
  drysuit: /\bdry suit\b|\bdrysuit\b/,
  nitrox: /\bnitrox\b/,
  dm: /\bdivemaster\b|\bdive master\b/,
  ai: /\bassistant instructor\b/,
  ow12: /\b1\s*\+\s*2\b/,
  ow1: /\b1-star\b|\bopen water\b/,
  ow2: /\b2-star\b|\badvanced open water\b/,
  idc: /\binstructor course\b/,
  ccr: /\bclosed circuit\b|\bccr\b/,
  tech: /\btechnical diving\b|\bintro to tech\b/,
};

function coursesAsked(text: string, locale: ChatLocale): string[] {
  const hebrew = COURSES.filter(c => c.ask.test(text)).map(c => c.key);
  if (locale !== "en") return hebrew;
  const english = COURSES.filter(c => EN_COURSE_ASK[c.key]?.test(text)).map(c => c.key);
  return Array.from(new Set([...hebrew, ...english]));
}

export function courseDateQuestion(history: ChatTurn[], locale: ChatLocale = "he"): CourseQuestion | null {
  const users = history.filter(t => t.role === "user");
  const text = norm(users.at(-1)?.content ?? "");
  if (!text) return null;
  const priceOnly = (/כמה|מחיר|עולה|עלות/.test(text) || (locale === "en" && /\b(?:how much|price|cost)\b/.test(text)))
    && !(/מתי|תאריכ|מועד/.test(text) || (locale === "en" && /\b(?:when|date|dates|schedule)\b/.test(text)));
  if (priceOnly) return null;
  const asksWhen = /מתי|תאריכ|מועד|נפתח|הקרוב|הבאה?|לוח זמנים|יומן/.test(text)
    || (locale === "en" && /\b(?:when|dates?|schedule|calendar|next|upcoming)\b/.test(text));
  const courses = coursesAsked(text, locale);
  const overview = /יומן הקורסים|לוח הקורסים|איזה קורסים|אילו קורסים|איזה התמחויות|אילו התמחויות|קורסים קרובים|התמחויות קרובות/.test(text)
    || (locale === "en" && /\b(?:course calendar|which courses|upcoming courses|upcoming specialties)\b/.test(text));
  if (overview && (asksWhen || /איזה|אילו/.test(text) || (locale === "en" && /\b(?:which|what)\b/.test(text)))) return { courses: [], overview: true };
  if (courses.length && asksWhen) return { courses, overview: false };
  if (!courses.length && asksWhen && (/התמחו(ת|יות)|קורס(ים)?\b|קורסים/.test(text) || (locale === "en" && /\b(?:specialt(?:y|ies)|courses?)\b/.test(text))) && !/היכרות|מודרכ|רענון|intro|guided|refresher/.test(text)) {
    return { courses: [], overview: true };
  }
  // Short follow-up such as "ומתי הבא?" after a course question.
  if (!courses.length && text.length <= 30 && (/מתי|הבא|אחרי|עוד מועד/.test(text) || (locale === "en" && /\b(?:when|next|another date)\b/.test(text))) && users.length >= 2) {
    const prev = norm(users.at(-2)?.content ?? "");
    const prevCourses = coursesAsked(prev, locale);
    if (prevCourses.length) return { courses: prevCourses, overview: false };
  }
  return null;
}

const ltr = (value: string) => "\u2066" + value + "\u2069";
const WEEKDAYS = ["ראשון", "שני", "שלישי", "רביעי", "חמישי", "שישי", "שבת"];
const dm = (iso: string) => ltr(Number(iso.slice(8)) + "." + Number(iso.slice(5, 7)));
const dmy = (iso: string) => ltr(Number(iso.slice(8)) + "." + Number(iso.slice(5, 7)) + "." + iso.slice(0, 4));

const EN_WEEKDAYS = ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"];

function rangeText(o: CourseOccurrence, today: string, locale: ChatLocale = "he"): string {
  const year = o.start.slice(0, 4) !== today.slice(0, 4) || o.end.slice(0, 4) !== today.slice(0, 4);
  const f = year ? dmy : dm;
  if (locale === "en") {
    const start = f(o.start).replace(/[\u2066\u2069]/g, "");
    const end = f(o.end).replace(/[\u2066\u2069]/g, "");
    let s = o.start === o.end
      ? EN_WEEKDAYS[weekday(o.start)] + " " + start
      : EN_WEEKDAYS[weekday(o.start)] + " " + start + " to " + EN_WEEKDAYS[weekday(o.end)] + " " + end;
    if (o.start <= today && o.end >= today) s += " (taking place now)";
    if (o.full) s += " (marked full on the calendar)";
    if (o.english) s += " (in English)";
    return s;
  }
  const wd = "יום " + WEEKDAYS[weekday(o.start)];
  let s = o.start === o.end ? wd + " " + f(o.start) : wd + " " + f(o.start) + " עד " + "יום " + WEEKDAYS[weekday(o.end)] + " " + f(o.end);
  if (o.start <= today && o.end >= today) s += " (מתקיים עכשיו)";
  if (o.full) s += " (מסומן ביומן כמלא)";
  if (o.english) s += " (באנגלית)";
  return s;
}

const labelOf = (key: string, locale: ChatLocale = "he") =>
  locale === "en" ? (EN_COURSE_LABEL[key] ?? COURSES.find(c => c.key === key)?.label ?? key) : (COURSES.find(c => c.key === key)?.label ?? key);

export const CALENDAR_UNREADABLE =
  "לא הצלחתי לקרוא כרגע את יומן הקורסים באתר deepsiam.co.il, ואני לא רוצה לנחש תאריכים. אפשר להתקשר ל-" + CLUB_PHONE + " ולשאול על המועדים.";

export const CALENDAR_UNREADABLE_EN =
  "I could not read the course calendar on deepsiam.co.il right now, and I do not want to guess dates. You can call " + CLUB_PHONE + " and ask about the dates.";

export function formatCourseAnswer(q: CourseQuestion, all: CourseOccurrence[] | null, now: Date = new Date(), locale: ChatLocale = "he"): string {
  if (!all) return locale === "en" ? CALENDAR_UNREADABLE_EN : CALENDAR_UNREADABLE;
  const today = dateInTimeZone(now, JERUSALEM_TZ);
  if (q.overview) {
    const next = new Map<string, CourseOccurrence>();
    for (const o of all) if (!next.has(o.course)) next.set(o.course, o);
    if (!next.size) {
      return locale === "en"
        ? "The course calendar on the site does not currently list upcoming course dates. For details: " + CLUB_PHONE + "."
        : "ביומן הקורסים באתר לא מופיעים כרגע מועדים קרובים לקורסים. לפרטים: " + CLUB_PHONE + ".";
    }
    const lines = Array.from(next.values()).sort((a, b) => a.start.localeCompare(b.start)).map(o => "• " + labelOf(o.course, locale) + ": " + rangeText(o, today, locale));
    return locale === "en"
      ? "Upcoming dates according to the course calendar on deepsiam.co.il:\n" + lines.join("\n") + "\nFor details and registration: " + CLUB_PHONE + "."
      : "המועדים הקרובים לפי יומן הקורסים באתר deepsiam.co.il:\n" + lines.join("\n") + "\nלפרטים ולהרשמה: " + CLUB_PHONE + ".";
  }
  const parts: string[] = [];
  for (const key of q.courses) {
    const label = labelOf(key, locale);
    const list = all.filter(o => o.course === key).slice(0, 3);
    if (!list.length) {
      parts.push(locale === "en"
        ? "The course calendar on the site does not currently list an upcoming date for " + label + ". For the next date you can call " + CLUB_PHONE + "."
        : "ביומן הקורסים באתר לא מופיע כרגע מועד קרוב ל" + label + ". לפרטים על המועד הבא אפשר להתקשר ל-" + CLUB_PHONE + ".");
      continue;
    }
    const head = locale === "en"
      ? (list.length === 1 ? "The next date for " + label : "The upcoming dates for " + label)
      : (list.length === 1 ? "המועד הקרוב של " + label : "המועדים הקרובים של " + label);
    parts.push(head + (locale === "en" ? " according to the course calendar on deepsiam.co.il:\n" : " לפי יומן הקורסים באתר deepsiam.co.il:\n") + list.map(o => "• " + rangeText(o, today, locale)).join("\n"));
  }
  const none = q.courses.every(key => !all.some(o => o.course === key));
  return parts.join("\n") + (none ? "" : locale === "en" ? "\nFor details and registration: " + CLUB_PHONE + "." : "\nלפרטים ולהרשמה: " + CLUB_PHONE + ".");
}

export async function answerCourseDates(q: CourseQuestion, now: Date = new Date(), locale: ChatLocale = "he"): Promise<string> {
  return formatCourseAnswer(q, await upcomingCourses(now), now, locale);
}

/** Compact upcoming schedule for the AI prompt. */
export async function courseCalendarContext(now: Date = new Date(), locale: ChatLocale = "he"): Promise<string> {
  const all = await upcomingCourses(now);
  if (!all) {
    return locale === "en"
      ? "The course calendar is unavailable right now. Do not give course or specialty dates, and say that you could not read the calendar right now."
      : "יומן הקורסים לא זמין כרגע. אל תמסור תאריכים של קורסים והתמחויות, ואמור שלא הצלחת לקרוא את היומן כרגע.";
  }
  const today = dateInTimeZone(now, JERUSALEM_TZ);
  const byCourse = new Map<string, CourseOccurrence[]>();
  for (const o of all) {
    const list = byCourse.get(o.course) ?? [];
    if (list.length < 3) list.push(o);
    byCourse.set(o.course, list);
  }
  if (!byCourse.size) return locale === "en" ? "The course calendar currently has no upcoming dates." : "ביומן הקורסים אין כרגע מועדים קרובים.";
  return Array.from(byCourse.entries())
    .map(([key, list]) => labelOf(key, locale) + ": " + list.map(o => rangeText(o, today, locale).replace(/[\u2066\u2069]/g, "")).join("; "))
    .join("\n")
    + (locale === "en" ? "\n(Today: " + today + ")" : "\n(היום: " + today + ")");
}
