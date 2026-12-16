/**
 * Read-only free places for today's intro, guided and refresher dives, taken
 * from SCUBACLOUD יומן פעילות (DeskPlan) > ערוך קיבולת (EditCapacity).
 *
 * EditCapacity is an edit form. We only request the same modal render the
 * browser requests when the modal opens and read its table
 * (שעה / קיבולת / משוריין / מקומות פנויים). We never submit the form, never
 * send saveCapacity, and never call any save/set/update/create/delete action.
 */
import { dateInTimeZone, JERUSALEM_TZ } from "./parseSummary";
import { fetchCmsModalHtml, isCmsLoginConfigured, openCmsPage } from "./cmsClient";
import {
  DESK_ACTIVITY_TYPES,
  type ActivitySlot,
  type DeskActivityKey,
  type TodayActivitiesData,
  type TodayActivity,
} from "./deskActivities";

const DESK_PLAN_VIEW = "\\_CMS\\DivingSchool\\DeskPlan";
const DESK_PLAN_PATH = "/he/CMS/DivingSchool/DeskPlan/";
const DESK_PLAN_REFERER = `https://deepsiam.club${DESK_PLAN_PATH}`;
const EDIT_CAPACITY_MODAL = "_CMSDivingSchoolDeskPlanEditCapacity";
const DATA_MANAGER_ID = "DivingDeskPlanData";

export const CAPACITY_TYPES: Record<DeskActivityKey, string> = {
  intro: "TYPE_INTRO",
  guided: "TYPE_ACTIVITY",
  refresher: "TYPE_REFRESH",
};

export type CapacityRow = {
  time: string;
  capacity: number;
  reserved: number;
  free: number;
};

function decode(text: string): string {
  return text
    .replace(/&nbsp;/g, " ")
    .replace(/&amp;/g, "&")
    .replace(/&quot;/g, '"')
    .replace(/&#0?39;/g, "'")
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">")
    .trim();
}

function toInt(value: string | undefined | null): number | null {
  if (value == null) return null;
  const cleaned = decode(value).replace(/[^\d-]/g, "");
  if (!cleaned || cleaned === "-") return null;
  const n = Number(cleaned);
  return Number.isFinite(n) ? n : null;
}

export function parseCapacityTargetDate(html: string): string | null {
  const match = html.match(/name="TargetDate"\s+value="(\d{4}-\d{2}-\d{2})"/);
  return match ? match[1] : null;
}

/** Parses the EditCapacity table rows: time, capacity input, reserved, free. */
export function parseCapacityRows(html: string): CapacityRow[] {
  const rows: CapacityRow[] = [];
  const rowRe = /<tr\b[^>]*>([\s\S]*?)<\/tr>/gi;
  let match: RegExpExecArray | null;
  while ((match = rowRe.exec(html))) {
    const row = match[1];
    if (/<th\b/i.test(row)) continue;
    const cells = Array.from(row.matchAll(/<td\b[^>]*>([\s\S]*?)<\/td>/gi), m => m[1]);
    if (cells.length < 4) continue;
    const timeMatch = decode(cells[0].replace(/<[^>]+>/g, "")).match(/\b(\d{1,2}):(\d{2})\b/);
    if (!timeMatch) continue;
    const time = `${timeMatch[1].padStart(2, "0")}:${timeMatch[2]}`;
    const inputValue = cells[1].match(/\bvalue="([^"]*)"/i);
    const capacity = toInt(inputValue ? inputValue[1] : cells[1].replace(/<[^>]+>/g, "")) ?? 0;
    const reserved = toInt(cells[2].replace(/<[^>]+>/g, "")) ?? 0;
    const freeRaw = toInt(cells[3].replace(/<[^>]+>/g, ""));
    const free = freeRaw ?? capacity - reserved;
    rows.push({ time, capacity, reserved, free });
  }
  return rows;
}

export function buildCapacityActivity(
  key: DeskActivityKey,
  rows: CapacityRow[],
  date: string,
): TodayActivity {
  const type = DESK_ACTIVITY_TYPES.find(t => t.key === key)!;
  const slots: ActivitySlot[] = rows
    .slice()
    .sort((a, b) => a.time.localeCompare(b.time))
    .map(row => ({
      time: row.time,
      start: `${date} ${row.time}:00`,
      end: "",
      capacity: row.capacity,
      booked: Math.max(0, row.reserved),
      free: Math.max(0, row.free),
    }));
  return {
    key: type.key,
    name: type.name,
    sourceCode: CAPACITY_TYPES[key],
    slots,
    totalFree: slots.reduce((sum, slot) => sum + slot.free, 0),
  };
}

/**
 * Free places for one day (YYYY-MM-DD, Israel time).
 *
 * Today keeps the original behaviour: the EditCapacity modal as the desk shows it.
 * Another day: the same read-only modal render, with TargetDate set to that day in the
 * request only. The desk's own selected date is never changed. Rows are used only when
 * the modal's own TargetDate equals the requested day, so a day the desk cannot show
 * never displays another day's numbers.
 */
export async function fetchCapacityActivitiesForDate(
  requestedDate?: string | null,
  now: Date = new Date(),
): Promise<TodayActivitiesData> {
  if (!isCmsLoginConfigured()) {
    throw new Error("SCUBACLOUD login is not configured");
  }
  const today = dateInTimeZone(now, JERUSALEM_TZ);
  const target = requestedDate && /^\d{4}-\d{2}-\d{2}$/.test(requestedDate) ? requestedDate : today;
  const isToday = target === today;
  await openCmsPage(DESK_PLAN_PATH);
  const results: Array<{ key: DeskActivityKey; date: string | null; rows: CapacityRow[] }> = [];
  for (const type of DESK_ACTIVITY_TYPES) {
    const fields: Record<string, string> = { dataManagerId: DATA_MANAGER_ID, Type: CAPACITY_TYPES[type.key] };
    if (!isToday) fields.TargetDate = target;
    const html = await fetchCmsModalHtml({
      view: DESK_PLAN_VIEW,
      display: "EditCapacity",
      modalId: EDIT_CAPACITY_MODAL,
      fields,
      referer: DESK_PLAN_REFERER,
    });
    results.push({ key: type.key, date: parseCapacityTargetDate(html), rows: parseCapacityRows(html) });
  }
  const sourceDate = results.find(r => r.date)?.date ?? null;
  const matches = sourceDate === target;
  return {
    date: target,
    deskDate: sourceDate,
    sourceDateMatchesToday: matches,
    source: "deskPlanEditCapacity",
    activities: results.map(r => buildCapacityActivity(r.key, matches ? r.rows : [], target)),
  };
}

export async function fetchTodayCapacityActivities(
  now: Date = new Date(),
): Promise<TodayActivitiesData> {
  return fetchCapacityActivitiesForDate(null, now);
}
