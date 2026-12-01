import { addDays, format, startOfMonth, startOfWeek, endOfMonth, endOfWeek } from "date-fns";
import { categoryColor } from "@/lib/utils/calendarEvent";

export type CalendarView = "day" | "week" | "month";

export interface CalendarEventDto {
  id: string;
  title: string;
  date: string;
  startTime: string | null;
  endTime: string | null;
  notes: string | null;
  category: string;
  color: string | null;
  participants: number | null;
  /** "scubacloud" = read-only, pulled live from SCUBACLOUD reservations. */
  source?: "manual" | "scubacloud";
  instructors?: string[];
  names?: string[];
}

export interface ScubaApiEvent {
  id: string;
  date: string;
  startTime: string | null;
  kind: "course" | "intro" | "refresher" | "guided";
  title: string;
  participants: number;
  names: string[];
  instructors: string[];
}

export const fromScuba = (e: ScubaApiEvent): CalendarEventDto => ({
  id: e.id,
  title: e.title,
  date: e.date,
  startTime: e.startTime,
  endTime: null,
  notes: null,
  category: e.kind,
  color: null,
  participants: e.participants,
  source: "scubacloud",
  instructors: e.instructors,
  names: e.names,
});

export const isScuba = (e: CalendarEventDto) => e.source === "scubacloud";

/** Split [from, to] into chunks of at most `size` days (YYYY-MM-DD keys). */
export function chunkRange(from: Date, to: Date, size = 7): Array<{ from: string; to: string }> {
  const out: Array<{ from: string; to: string }> = [];
  let start = from;
  while (toKey(start) <= toKey(to)) {
    let end = addDays(start, size - 1);
    if (toKey(end) > toKey(to)) end = to;
    out.push({ from: toKey(start), to: toKey(end) });
    start = addDays(end, 1);
  }
  return out;
}

export const HE_WEEKDAYS_SHORT = ["א׳", "ב׳", "ג׳", "ד׳", "ה׳", "ו׳", "ש׳"];
export const HE_WEEKDAYS_LONG = ["ראשון", "שני", "שלישי", "רביעי", "חמישי", "שישי", "שבת"];
export const HE_MONTHS = [
  "ינואר", "פברואר", "מרץ", "אפריל", "מאי", "יוני",
  "יולי", "אוגוסט", "ספטמבר", "אוקטובר", "נובמבר", "דצמבר",
];

export const toKey = (d: Date) => format(d, "yyyy-MM-dd");
export const fromKey = (k: string) => {
  const [y, m, d] = k.split("-").map(Number);
  return new Date(y, m - 1, d);
};

export const eventColor = (e: Pick<CalendarEventDto, "color" | "category">) =>
  e.color || categoryColor(e.category);

export const timeToMinutes = (t: string) => {
  const [h, m] = t.split(":").map(Number);
  return h * 60 + m;
};

export const minutesToTime = (m: number) => {
  const c = Math.max(0, Math.min(23 * 60 + 59, m));
  return `${String(Math.floor(c / 60)).padStart(2, "0")}:${String(c % 60).padStart(2, "0")}`;
};

/** Visible date range [from, to] for a view anchored at `anchor`. */
export function visibleRange(view: CalendarView, anchor: Date): { from: Date; to: Date; days: Date[] } {
  let from: Date;
  let to: Date;
  if (view === "day") {
    from = anchor;
    to = anchor;
  } else if (view === "week") {
    from = startOfWeek(anchor, { weekStartsOn: 0 });
    to = endOfWeek(anchor, { weekStartsOn: 0 });
  } else {
    from = startOfWeek(startOfMonth(anchor), { weekStartsOn: 0 });
    to = endOfWeek(endOfMonth(anchor), { weekStartsOn: 0 });
  }
  const days: Date[] = [];
  for (let d = from; toKey(d) <= toKey(to); d = addDays(d, 1)) days.push(d);
  return { from, to, days };
}

export interface PositionedEvent {
  event: CalendarEventDto;
  start: number;
  end: number;
  lane: number;
  lanes: number;
}

/** Lay out timed events of one day into side-by-side lanes when they overlap. */
export function layoutDay(events: CalendarEventDto[]): PositionedEvent[] {
  const timed = events
    .filter(e => e.startTime)
    .map(e => {
      const start = timeToMinutes(e.startTime!);
      const end = e.endTime ? timeToMinutes(e.endTime) : start + 60;
      return { event: e, start, end: Math.max(end, start + 20), lane: 0, lanes: 1 };
    })
    .sort((a, b) => a.start - b.start || b.end - a.end);

  const result: PositionedEvent[] = [];
  let cluster: PositionedEvent[] = [];
  let clusterEnd = -1;
  const flush = () => {
    const lanesEnd: number[] = [];
    for (const p of cluster) {
      let lane = lanesEnd.findIndex(end => end <= p.start);
      if (lane === -1) {
        lane = lanesEnd.length;
        lanesEnd.push(p.end);
      } else lanesEnd[lane] = p.end;
      p.lane = lane;
    }
    cluster.forEach(p => (p.lanes = lanesEnd.length));
    result.push(...cluster);
    cluster = [];
  };
  for (const p of timed) {
    if (cluster.length && p.start >= clusterEnd) flush();
    cluster.push(p);
    clusterEnd = Math.max(clusterEnd, p.end);
  }
  if (cluster.length) flush();
  return result;
}

export function rangeTitle(view: CalendarView, anchor: Date): string {
  if (view === "month") return `${HE_MONTHS[anchor.getMonth()]} ${anchor.getFullYear()}`;
  if (view === "day")
    return `יום ${HE_WEEKDAYS_LONG[anchor.getDay()]}, ${anchor.getDate()} ב${HE_MONTHS[anchor.getMonth()]}`;
  const { from, to } = visibleRange("week", anchor);
  if (from.getMonth() === to.getMonth())
    return `${from.getDate()}–${to.getDate()} ${HE_MONTHS[from.getMonth()]} ${from.getFullYear()}`;
  return `${from.getDate()} ${HE_MONTHS[from.getMonth()]} – ${to.getDate()} ${HE_MONTHS[to.getMonth()]}`;
}
