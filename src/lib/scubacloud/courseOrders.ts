/**
 * Course bookings per upcoming Sunday in the next 14 Israel days, read from SCUBACLOUD
 * ניהול עסקי > הזמנות (\_CMS\DivingSchool\Reservations).
 *
 * Read-only: the list is narrowed with the same view selectors the CMS page
 * uses (tree node "קורסים" = TYPE_COURSE, and the "סנן לפי תאריך" date filter
 * on the requested arrival date). That view state lives only in this
 * server's own login session; nothing is saved and no reservation changes.
 */
import { openCmsPage, postCmsFetchForm, resetCmsSession } from "./cmsClient";
import { JERUSALEM_TZ, dateInTimeZone } from "./parseSummary";
import { withReservationsSession } from "./reservationsLock";

const VIEW = "_CMS\\DivingSchool\\Reservations";
const PAGE_PATH = "/he/CMS/DivingSchool/Reservations/";
const TREE_ID = "DivingReservationDataTree";
const FILTERS_ID = "DivingReservationDataFilters";
const DATASET_ID = "DivingReservationDataDataSet";
const SITE = "deep_siam";
const COURSE_NODE = "TYPE_COURSE";
const MAX_PAGES = 40;
const CACHE_MS = 5 * 60 * 1000;

export type SundayCourseOrders = {
  date: string; // YYYY-MM-DD
  count: number; // active (not cancelled) course bookings
  cancelled: number;
  courses: Array<{ name: string; count: number }>;
};

export type SundayCourseOrdersData = {
  today: string;
  sundays: SundayCourseOrders[];
};

export type SundayCourseOrdersResponse = {
  configured: boolean;
  data: SundayCourseOrdersData | null;
  fetchedAt: string;
};

export type ReservationRow = {
  id: string;
  activity: string;
  date: string;
  status: string;
};

function toHex(value: string): string {
  return Buffer.from(value, "utf8").toString("hex");
}

function cleanCell(html: string): string {
  return html
    .replace(/<svg[\s\S]*?<\/svg>/gi, " ")
    .replace(/<[^>]+>/g, " ")
    .replace(/&nbsp;/g, " ")
    .replace(/&quot;/g, '"')
    .replace(/&#0?39;/g, "'")
    .replace(/&amp;/g, "&")
    .replace(/\s+/g, " ")
    .trim();
}

export type ColumnIndex = { id: number; activity: number; date: number; status: number };

export function columnIndexFromHeader(html: string): ColumnIndex | null {
  const headerRow = html.match(/<tr[^>]*ds-columns-row[^>]*>([\s\S]*?)<\/tr>/i);
  if (!headerRow) return null;
  const heads = Array.from(headerRow[1].matchAll(/<th\b([^>]*)>([\s\S]*?)<\/th>/gi)).map((m: RegExpMatchArray) => ({
    column: m[1].match(/data-column="([^"]*)"/)?.[1] || "",
    label: cleanCell(m[2]),
  }));
  const find = (label: string) => heads.findIndex(h => h.label === label);
  const index = {
    id: find("מספר הזמנה"),
    activity: find("סוג הפעילות"),
    date: find("תאריך"),
    status: find("מצב הזמנה"),
  };
  if (Object.values(index).some(i => i < 0)) return null;
  return index;
}

export function parseReservationRows(html: string, index: ColumnIndex): ReservationRow[] {
  const rows: ReservationRow[] = [];
  for (const match of Array.from(html.matchAll(/<tr\b[^>]*data-item="(\d+)"[^>]*>([\s\S]*?)<\/tr>/gi))) {
    const cells = Array.from(match[2].matchAll(/<td\b[^>]*>([\s\S]*?)<\/td>/gi)).map((m: RegExpMatchArray) =>
      cleanCell(m[1]),
    );
    if (cells.length <= Math.max(index.id, index.activity, index.date, index.status)) continue;
    rows.push({
      id: cells[index.id] || match[1],
      activity: cells[index.activity],
      date: cells[index.date],
      status: cells[index.status],
    });
  }
  return rows;
}

export function isCancelled(status: string): boolean {
  return /מבוטל|CANCEL/i.test(status);
}

/** dd.mm.yy as shown in the table, for YYYY-MM-DD. */
export function tableDate(iso: string): string {
  const [y, m, d] = iso.split("-");
  return `${d}.${m}.${y.slice(2)}`;
}

export function summarizeSunday(date: string, rows: ReservationRow[]): SundayCourseOrders {
  const seen = new Set<string>();
  const unique = rows.filter(row => {
    if (seen.has(row.id)) return false;
    seen.add(row.id);
    return row.date === tableDate(date);
  });
  const active = unique.filter(row => !isCancelled(row.status));
  const byCourse = new Map<string, number>();
  for (const row of active) byCourse.set(row.activity, (byCourse.get(row.activity) || 0) + 1);
  return {
    date,
    count: active.length,
    cancelled: unique.length - active.length,
    courses: Array.from(byCourse.entries())
      .map(([name, count]) => ({ name, count }))
      .sort((a, b) => b.count - a.count || a.name.localeCompare(b.name, "he")),
  };
}

/** Next `count` Sundays from `today` (YYYY-MM-DD, Israel), including today if it is Sunday. */
export function nextSundays(today: string, count = 5): string[] {
  const [y, m, d] = today.split("-").map(Number);
  const base = new Date(Date.UTC(y, m - 1, d));
  const offset = (7 - base.getUTCDay()) % 7;
  return Array.from({ length: count }, (_, i) => {
    const day = new Date(base.getTime() + (offset + i * 7) * 86_400_000);
    return day.toISOString().slice(0, 10);
  });
}

/**
 * Sundays from `today` through `today + daysAhead` (inclusive), Israel calendar dates.
 * Default window is 14 days ahead.
 */
export function sundaysWithinDaysAhead(today: string, daysAhead = 14): string[] {
  const [y, m, d] = today.split("-").map(Number);
  const base = new Date(Date.UTC(y, m - 1, d));
  const endMs = base.getTime() + daysAhead * 86_400_000;
  const offset = (7 - base.getUTCDay()) % 7;
  const sundays: string[] = [];
  for (let i = 0; ; i += 1) {
    const day = new Date(base.getTime() + (offset + i * 7) * 86_400_000);
    if (day.getTime() > endMs) break;
    sundays.push(day.toISOString().slice(0, 10));
  }
  return sundays;
}

function referer(): string {
  return `https://deepsiam.club${PAGE_PATH}`;
}

function refreshElements(payload: Record<string, unknown>): Record<string, string> {
  const elements = payload.refreshElements;
  if (!elements || typeof elements !== "object") {
    throw new Error("SCUBACLOUD reservations response had no list (session)");
  }
  return elements as Record<string, string>;
}

async function loadSunday(date: string): Promise<SundayCourseOrders> {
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
    referer(),
  );
  const elements = refreshElements(payload);
  const tableHtml = elements[`${DATASET_ID}RefreshForm`] || "";
  const totalMatch = (elements[`DSTotalRecords_${DATASET_ID}`] || "").match(/<span>(\d+)<\/span>/);
  const total = totalMatch ? Number(totalMatch[1]) : 0;
  const index = columnIndexFromHeader(tableHtml);
  if (!index) {
    if (total === 0) return { date, count: 0, cancelled: 0, courses: [] };
    throw new Error("SCUBACLOUD reservations columns were not found");
  }
  const rows = parseReservationRows(tableHtml, index);
  let pages = 0;
  while (rows.length < total && pages < MAX_PAGES) {
    pages += 1;
    const more = await postCmsFetchForm(
      {
        Action: "LoadMore",
        View: VIEW,
        Display: "Home",
        LastClass: rows.length % 2 ? "dark_row" : "light_row",
        ElementId: DATASET_ID,
        CustomVars: "",
      },
      referer(),
    );
    const body =
      more.loadMore && typeof more.loadMore === "object"
        ? String((more.loadMore as Record<string, unknown>).Body || "")
        : "";
    const next = parseReservationRows(body, index);
    if (!next.length) break;
    rows.push(...next);
  }
  return summarizeSunday(date, rows);
}

async function loadAll(today: string): Promise<SundayCourseOrdersData> {
  await openCmsPage(PAGE_PATH);
  const node = await postCmsFetchForm(
    {
      Action: "SelectNode",
      View: VIEW,
      Display: "Home",
      Site: SITE,
      Node: toHex(COURSE_NODE),
      ElementId: TREE_ID,
      CustomVars: "",
    },
    referer(),
  );
  refreshElements(node);
  const sundays: SundayCourseOrders[] = [];
  // Sequential on purpose: the list filter is per login session.
  for (const date of sundaysWithinDaysAhead(today, 14)) {
    sundays.push(await loadSunday(date));
  }
  return { today, sundays };
}

let cache: { key: string; at: number; data: SundayCourseOrdersData } | null = null;

export async function fetchSundayCourseOrders(now: Date = new Date()): Promise<SundayCourseOrdersData> {
  const today = dateInTimeZone(now, JERUSALEM_TZ);
  if (cache && cache.key === today && Date.now() - cache.at < CACHE_MS) return cache.data;
  return withReservationsSession(async () => {
    if (cache && cache.key === today && Date.now() - cache.at < CACHE_MS) return cache.data;
    let data: SundayCourseOrdersData;
    try {
      data = await loadAll(today);
    } catch (error) {
      const message = error instanceof Error ? error.message : "";
      if (!/session|login|status 40[13]/i.test(message)) throw error;
      resetCmsSession();
      data = await loadAll(today);
    }
    cache = { key: today, at: Date.now(), data };
    return data;
  });
}
