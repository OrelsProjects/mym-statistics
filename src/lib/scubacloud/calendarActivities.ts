/**
 * Courses, intro, refresher and guided dives for the site calendar (/calendar),
 * read from SCUBACLOUD ניהול עסקי > הזמנות (\_CMS\DivingSchool\Reservations).
 *
 * Read-only: per day we only clear the tree node (all categories) and pick the
 * "סנן לפי תאריך" date, exactly like clicking in the list, plus LoadMore for
 * long days. That view state lives only in this server's own login session.
 * Nothing is saved, booked or changed. Never call saveFilters, setMode,
 * useHere, saveCapacity or any save/create/delete/modify action here.
 */
import { openCmsPage, postCmsFetchForm, resetCmsSession } from "./cmsClient";
import { withReservationsSession } from "./reservationsLock";

const VIEW = "_CMS\\DivingSchool\\Reservations";
const PAGE_PATH = "/he/CMS/DivingSchool/Reservations/";
const REFERER = `https://deepsiam.club${PAGE_PATH}`;
const TREE_ID = "DivingReservationDataTree";
const FILTERS_ID = "DivingReservationDataFilters";
const DATASET_ID = "DivingReservationDataDataSet";
const SITE = "deep_siam";
const MAX_PAGES = 40;
export const MAX_DAYS_PER_REQUEST = 14;
const CACHE_MS = 10 * 60 * 1000;

export type ScubaKind = "course" | "intro" | "refresher" | "guided";

export type ScubaCalendarEvent = {
  id: string;
  date: string; // YYYY-MM-DD
  startTime: string | null; // HH:MM
  kind: ScubaKind;
  title: string; // activity name as in SCUBACLOUD
  participants: number;
  names: string[];
  instructors: string[];
  orderIds: string[];
};

export type ScubaCalendarResponse = {
  configured: boolean;
  events: ScubaCalendarEvent[];
  from: string;
  to: string;
  fetchedAt: string;
};

export type ReservationLine = {
  id: string;
  activity: string;
  name: string;
  date: string; // dd.mm.yy
  time: string;
  status: string;
  instructor: string;
};

function cleanCell(html: string): string {
  return html
    .replace(/<svg[\s\S]*?<\/svg>/gi, " ")
    .replace(/<[^>]+>/g, " ")
    .replace(/&nbsp;/g, " ")
    .replace(/&quot;/g, '"')
    .replace(/&#0?39;/g, "'")
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">")
    .replace(/&amp;/g, "&")
    .replace(/\s+/g, " ")
    .trim();
}

type Columns = Record<keyof Omit<ReservationLine, never>, number>;

export function columnsFromHeader(html: string): Columns | null {
  const headerRow = html.match(/<tr[^>]*ds-columns-row[^>]*>([\s\S]*?)<\/tr>/i);
  if (!headerRow) return null;
  const labels = Array.from(headerRow[1].matchAll(/<th\b[^>]*>([\s\S]*?)<\/th>/gi)).map(
    (m: RegExpMatchArray) => cleanCell(m[1]),
  );
  const find = (label: string) => labels.findIndex(l => l === label);
  const cols: Columns = {
    id: find("מספר הזמנה"),
    activity: find("סוג הפעילות"),
    name: find("שם"),
    date: find("תאריך"),
    time: find("שעת הגעה"),
    status: find("מצב הזמנה"),
    instructor: find("מדריך"),
  };
  if (cols.id < 0 || cols.activity < 0 || cols.date < 0) return null;
  return cols;
}

export function parseLines(html: string, cols: Columns): ReservationLine[] {
  const lines: ReservationLine[] = [];
  for (const match of Array.from(html.matchAll(/<tr\b[^>]*data-item="(\d+)"[^>]*>([\s\S]*?)<\/tr>/gi))) {
    const cells = Array.from(match[2].matchAll(/<td\b[^>]*>([\s\S]*?)<\/td>/gi)).map((m: RegExpMatchArray) =>
      cleanCell(m[1]),
    );
    const at = (i: number) => (i >= 0 && i < cells.length ? cells[i] : "");
    if (cells.length <= cols.date) continue;
    lines.push({
      id: at(cols.id) || match[1],
      activity: at(cols.activity),
      name: at(cols.name),
      date: at(cols.date),
      time: at(cols.time),
      status: at(cols.status),
      instructor: at(cols.instructor),
    });
  }
  return lines;
}

/** Which calendar type an activity name belongs to (null = not shown). */
export function classifyActivity(name: string): ScubaKind | null {
  const n = name.trim();
  if (!n) return null;
  if (/היכרות|הכרות/.test(n)) return "intro";
  if (/רענון/.test(n)) return "refresher";
  if (/מודרכ/.test(n)) return "guided";
  if (/לינה|השכרה|השכרת|חנות|ציוד/.test(n)) return null;
  if (/קורס|חבילת|course|\bOW\b|\bAOW\b|\bAA\b|נייטרוקס|nitrox|דייבמאסטר|divemaster|rescue|הצלה|מדריך|התמחות|צולל|specialty/i.test(n))
    return "course";
  return null;
}

export const isCancelled = (status: string) => /מבוטל|CANCEL/i.test(status);

export function tableDate(iso: string): string {
  const [y, m, d] = iso.split("-");
  return `${d}.${m}.${y.slice(2)}`;
}

function normTime(t: string): string | null {
  const m = t.match(/\b(\d{1,2}):(\d{2})\b/);
  return m ? `${m[1].padStart(2, "0")}:${m[2]}` : null;
}

/** Group one day's reservation lines into calendar events (one per activity + time). */
export function groupDay(date: string, lines: ReservationLine[]): ScubaCalendarEvent[] {
  const wanted = tableDate(date);
  const seen = new Set<string>();
  const groups = new Map<string, ScubaCalendarEvent>();
  for (const line of lines) {
    if (seen.has(line.id)) continue;
    seen.add(line.id);
    if (line.date !== wanted || isCancelled(line.status)) continue;
    const kind = classifyActivity(line.activity);
    if (!kind) continue;
    const startTime = normTime(line.time);
    const key = `${date}|${startTime ?? ""}|${line.activity}`;
    let g = groups.get(key);
    if (!g) {
      g = {
        id: `sc-${Buffer.from(key, "utf8").toString("hex").slice(0, 48)}`,
        date,
        startTime,
        kind,
        title: line.activity,
        participants: 0,
        names: [],
        instructors: [],
        orderIds: [],
      };
      groups.set(key, g);
    }
    g.participants += 1;
    g.orderIds.push(line.id);
    if (line.name && !g.names.includes(line.name)) g.names.push(line.name);
    const instructor = line.instructor && !/לא נקבע/.test(line.instructor) ? line.instructor : "";
    if (instructor && !g.instructors.includes(instructor)) g.instructors.push(instructor);
  }
  return Array.from(groups.values()).sort(
    (a, b) => (a.startTime ?? "").localeCompare(b.startTime ?? "") || a.title.localeCompare(b.title, "he"),
  );
}

function elementsOf(payload: Record<string, unknown>): Record<string, string> {
  const elements = payload.refreshElements;
  if (!elements || typeof elements !== "object") {
    throw new Error("SCUBACLOUD reservations response had no list (session)");
  }
  return elements as Record<string, string>;
}

async function loadDay(date: string): Promise<ScubaCalendarEvent[]> {
  const payload = await postCmsFetchForm(
    {
      Action: "SelectDate",
      View: VIEW,
      Display: "Home",
      Name: "order_dates",
      CheckboxId: "1",
      SelectedDate: date,
      ElementId: FILTERS_ID,
      CustomVars: "",
    },
    REFERER,
  );
  const elements = elementsOf(payload);
  const tableHtml = elements[`${DATASET_ID}RefreshForm`] || "";
  const totalMatch = (elements[`DSTotalRecords_${DATASET_ID}`] || "").match(/<span>(\d+)<\/span>/);
  const total = totalMatch ? Number(totalMatch[1]) : 0;
  const cols = columnsFromHeader(tableHtml);
  if (!cols) {
    if (total === 0) return [];
    throw new Error("SCUBACLOUD reservations columns were not found");
  }
  const lines = parseLines(tableHtml, cols);
  let pages = 0;
  while (lines.length < total && pages < MAX_PAGES) {
    pages += 1;
    const more = await postCmsFetchForm(
      {
        Action: "LoadMore",
        View: VIEW,
        Display: "Home",
        LastClass: lines.length % 2 ? "dark_row" : "light_row",
        ElementId: DATASET_ID,
        CustomVars: "",
      },
      REFERER,
    );
    const body =
      more.loadMore && typeof more.loadMore === "object"
        ? String((more.loadMore as Record<string, unknown>).Body || "")
        : "";
    const next = parseLines(body, cols);
    if (!next.length) break;
    lines.push(...next);
  }
  return groupDay(date, lines);
}

async function loadDays(dates: string[]): Promise<Map<string, ScubaCalendarEvent[]>> {
  await openCmsPage(PAGE_PATH);
  // All categories (empty node), so one date pick returns every activity type.
  elementsOf(
    await postCmsFetchForm(
      { Action: "SelectNode", View: VIEW, Display: "Home", Site: SITE, Node: "", ElementId: TREE_ID, CustomVars: "" },
      REFERER,
    ),
  );
  const out = new Map<string, ScubaCalendarEvent[]>();
  for (const date of dates) out.set(date, await loadDay(date));
  return out;
}

const dayCache = new Map<string, { at: number; events: ScubaCalendarEvent[] }>();

export function datesBetween(from: string, to: string, max = MAX_DAYS_PER_REQUEST): string[] {
  const [fy, fm, fd] = from.split("-").map(Number);
  const [ty, tm, td] = to.split("-").map(Number);
  const start = Date.UTC(fy, fm - 1, fd);
  const end = Date.UTC(ty, tm - 1, td);
  const out: string[] = [];
  for (let t = start; t <= end && out.length < max; t += 86_400_000) {
    out.push(new Date(t).toISOString().slice(0, 10));
  }
  return out;
}

export async function fetchScubaCalendar(from: string, to: string): Promise<ScubaCalendarEvent[]> {
  const dates = datesBetween(from, to);
  const fresh = (d: string) => {
    const c = dayCache.get(d);
    return c && Date.now() - c.at < CACHE_MS;
  };
  if (dates.some(d => !fresh(d))) {
    await withReservationsSession(async () => {
      const missing = dates.filter(d => !fresh(d));
      if (!missing.length) return;
      let loaded: Map<string, ScubaCalendarEvent[]>;
      try {
        loaded = await loadDays(missing);
      } catch (error) {
        const message = error instanceof Error ? error.message : "";
        if (!/session|login|status 40[13]/i.test(message)) throw error;
        resetCmsSession();
        loaded = await loadDays(missing);
      }
      const at = Date.now();
      loaded.forEach((events, d) => dayCache.set(d, { at, events }));
    });
  }
  return dates.flatMap(d => dayCache.get(d)?.events ?? []);
}
