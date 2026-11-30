/**
 * Read-only leftover capacity for today's intro, guided and refresher dives
 * from the SCUBACLOUD Diving School desk (תוכנית עבודה).
 *
 * Allowed traffic: getState, getTimeline and getEventData. Never call setMode,
 * useHere, saveFilters, or any create/edit/delete/booking action. Only events
 * that start on the current Israel-time date are returned.
 */
import { dateInTimeZone, JERUSALEM_TZ } from "./parseSummary";
import {
  isCmsLoginConfigured,
  openCmsPage,
  postCmsHomeAction,
} from "./cmsClient";

const DESK_VIEW = "\\_CMS\\DivingSchool\\Desk";
const DESK_REFERER = "https://deepsiam.club/he/CMS/DivingSchool/";
const DESK_CATEGORY = "פעילויות דלפק";

export const DESK_ACTIVITY_TYPES = [
  { key: "intro", name: "צלילות היכרות", codes: ["INT"] },
  { key: "guided", name: "צלילות מודרכות", codes: ["GD"] },
  { key: "refresher", name: "צלילות רענון", codes: ["REF"] },
] as const;

export type DeskActivityKey = (typeof DESK_ACTIVITY_TYPES)[number]["key"];

export type ActivitySlot = {
  time: string;
  start: string;
  end: string;
  capacity: number;
  booked: number;
  free: number;
};

export type TodayActivity = {
  key: DeskActivityKey;
  name: string;
  sourceCode: string;
  slots: ActivitySlot[];
  totalFree: number;
  /** Slots of today that already started and were hidden (see upcomingSlots.ts). */
  passedSlots?: number;
};

export type TodayActivitiesData = {
  date: string;
  deskDate: string | null;
  sourceDateMatchesToday: boolean;
  /** Where the numbers came from (deskPlanEditCapacity = יומן פעילות > ערוך קיבולת). */
  source?: "deskPlanEditCapacity" | "divingSchoolDesk";
  activities: TodayActivity[];
};

export type TodayActivitiesResponse =
  | { configured: false; data: null; fetchedAt: string; date: string }
  | { configured: true; data: TodayActivitiesData; fetchedAt: string };

function asRecord(value: unknown): Record<string, unknown> | null {
  return value && typeof value === "object" ? (value as Record<string, unknown>) : null;
}

function asString(value: unknown): string | null {
  return typeof value === "string" && value.trim() ? value.trim() : null;
}

function asNumber(value: unknown): number | null {
  if (typeof value === "number" && Number.isFinite(value)) return value;
  if (typeof value === "string" && value.trim() && Number.isFinite(Number(value))) {
    return Number(value);
  }
  return null;
}

export function datePartFromDeskDateTime(value: string): string | null {
  const match = value.trim().match(/^(\d{4}-\d{2}-\d{2})/);
  return match ? match[1] : null;
}

export function timePartFromDeskDateTime(value: string): string | null {
  const match = value.trim().match(/\b(\d{2}:\d{2})(?::\d{2})?\b/);
  return match ? match[1] : null;
}

export function mapDeskActivityCode(code: string): (typeof DESK_ACTIVITY_TYPES)[number] | null {
  const normalized = code.trim().toUpperCase();
  return DESK_ACTIVITY_TYPES.find(type => type.codes.some(code => code === normalized)) ?? null;
}

type RawSlot = {
  id: number;
  name: string;
  start: string;
  end: string;
  capacity: number;
  entryPoint: boolean;
  hash: string;
  type: string;
  parentId: string;
  category: string;
};

export function collectDeskEntrySlots(
  timeline: unknown,
  today: string,
): RawSlot[] {
  const root = asRecord(timeline);
  if (!root) return [];
  const slots: RawSlot[] = [];
  for (const category of Object.values(root)) {
    const cat = asRecord(category);
    if (!cat) continue;
    const categoryName = asString(cat.name) || "";
    const eventsByDate = asRecord(cat.events);
    if (!eventsByDate) continue;
    for (const list of Object.values(eventsByDate)) {
      const arr = Array.isArray(list) ? list : [list];
      for (const item of arr) {
        const ev = asRecord(item);
        if (!ev) continue;
        const start = asString(ev.start);
        const end = asString(ev.end);
        const name = asString(ev.name);
        const id = asNumber(ev.Id ?? ev.id);
        if (!start || !end || !name || id === null) continue;
        if (datePartFromDeskDateTime(start) !== today) continue;
        const entryPoint = ev.entry_point === true || ev.entry_point === 1 || ev.entry_point === "1";
        if (!entryPoint) continue;
        if (categoryName && categoryName !== DESK_CATEGORY) continue;
        slots.push({
          id,
          name,
          start,
          end,
          capacity: asNumber(ev.capacity) ?? 0,
          entryPoint,
          hash: asString(ev.hash) || "",
          type: ev.type == null ? "0" : String(ev.type),
          parentId: ev.parent_id == null && ev.parentId == null ? "" : String(ev.parent_id ?? ev.parentId),
          category: categoryName,
        });
      }
    }
  }
  return slots;
}

export function buildTodayActivities(
  slots: Array<Omit<RawSlot, "hash" | "type" | "parentId" | "entryPoint"> & { booked: number }>,
  today: string,
): TodayActivity[] {
  return DESK_ACTIVITY_TYPES.map(type => {
    const matched = slots
      .filter(slot => mapDeskActivityCode(slot.name)?.key === type.key)
      .slice()
      .sort((a, b) => a.start.localeCompare(b.start))
      .map(slot => {
        const booked = Math.max(0, slot.booked);
        const free = Math.max(slot.capacity - booked, 0);
        return {
          time: timePartFromDeskDateTime(slot.start) || slot.start,
          start: slot.start,
          end: slot.end,
          capacity: slot.capacity,
          booked,
          free,
        };
      });
    return {
      key: type.key,
      name: type.name,
      sourceCode: type.codes[0],
      slots: matched,
      totalFree: matched.reduce((sum, slot) => sum + slot.free, 0),
    };
  });
}

function deskDateFromState(payload: Record<string, unknown>): string | null {
  const response = asRecord(payload.Response) || payload;
  const desk = asRecord(response.desk);
  const raw = desk ? asString(desk._CurrentDate) : null;
  return raw ? datePartFromDeskDateTime(raw) : null;
}

export async function fetchTodayDeskActivities(
  now: Date = new Date(),
): Promise<TodayActivitiesData> {
  if (!isCmsLoginConfigured()) {
    throw new Error("SCUBACLOUD login is not configured");
  }
  const today = dateInTimeZone(now, JERUSALEM_TZ);
  await openCmsPage("/he/CMS/DivingSchool/");
  const objectKey = Math.random().toString(36).substring(2, 12);
  const state = await postCmsHomeAction({
    view: DESK_VIEW,
    action: "getState",
    payload: { Key: objectKey },
    objectKey,
    referer: DESK_REFERER,
  });
  const deskDate = deskDateFromState(state);
  const desk = (state.Response && typeof state.Response === "object"
    ? (state.Response as Record<string, unknown>).desk
    : null);
  const site =
    desk && typeof desk === "object" && typeof (desk as Record<string, unknown>)._site === "string"
      ? String((desk as Record<string, unknown>)._site)
      : "deep_siam";
  const timelinePayload = await postCmsHomeAction({
    view: DESK_VIEW,
    action: "getTimeline",
    payload: { Key: objectKey, Site: site },
    objectKey,
    referer: DESK_REFERER,
  });
  const response = asRecord(timelinePayload.Response) || timelinePayload;
  const rawSlots = collectDeskEntrySlots(response.timeline, today);

  const withBooked = await Promise.all(
    rawSlots.map(async slot => {
      if (!slot.hash) {
        return { ...slot, booked: 0 };
      }
      const eventPayload = await postCmsHomeAction({
        view: DESK_VIEW,
        action: "getEventData",
        payload: {
          EventId: String(slot.id),
          Hash: slot.hash,
          Type: slot.type,
          ParentId: slot.parentId,
          Start: slot.start,
          End: slot.end,
        },
        objectKey,
        referer: DESK_REFERER,
      });
      const eventResponse = asRecord(eventPayload.Response) || eventPayload;
      return { ...slot, booked: asNumber(eventResponse.booked) ?? 0 };
    }),
  );

  return {
    date: today,
    deskDate,
    sourceDateMatchesToday: deskDate === today,
    source: "divingSchoolDesk",
    activities: buildTodayActivities(withBooked, today),
  };
}
