import { jerusalemParts } from "@/lib/diary/tz";
import type { DiveDay } from "@/lib/deepsiam/calendarDives";
import type { PublicCourseEvent } from "@/lib/welcomeChat/courseCalendar";
import { CAT_NAME, type CourseMeta } from "./courseMeta";

export const OW_START_CUTOFF = "10:00";
const MORNING_COURSES = new Set(["ow1", "ow12"]);

export type CalendarClock = { date: string; time: string };

export type VisibleEvent = {
  k: string;
  s: string;
  e: string;
  times?: string[];
  startTime?: string;
};

export function calendarClock(now: Date = new Date()): CalendarClock {
  return jerusalemParts(now);
}

/** A slot stays visible through its start minute, and drops once that minute has passed. */
export function slotStillUpcoming(date: string, time: string, clock: CalendarClock): boolean {
  if (date > clock.date) return true;
  if (date < clock.date) return false;
  return time >= clock.time;
}

export function upcomingDiveTimes(day: DiveDay, clock: CalendarClock): string[] {
  const times = Array.from(new Set(day.times)).sort();
  if (day.date !== clock.date) return day.date < clock.date ? [] : times;
  return times.filter(time => slotStillUpcoming(day.date, time, clock));
}

export function upcomingDiveSlots(day: DiveDay, clock: CalendarClock): Array<{ time: string; free: number | null }> {
  const times = upcomingDiveTimes(day, clock);
  const byTime = new Map((day.slots ?? []).map(slot => [slot.time, slot.free]));
  return times.map(time => ({ time, free: byTime.has(time) ? byTime.get(time)! : null }));
}

/** כוכב 1 and כוכב 1+2 leave today's start list at 10:00 Israel time. Later days of the same course stay visible. */
export function courseStartVisible(event: { k: string; s: string; startTime?: string }, clock: CalendarClock): boolean {
  if (event.s < clock.date) return false;
  if (event.s > clock.date) return true;
  if (MORNING_COURSES.has(event.k) && clock.time >= OW_START_CUTOFF) return false;
  if (event.startTime && !slotStillUpcoming(event.s, event.startTime, clock)) return false;
  return true;
}

/**
 * Courses that have not finished yet.
 * A course that started before today stays available so later days can mark it as continuing.
 */
export function visibleCourseEvents(events: PublicCourseEvent[], clock: CalendarClock): PublicCourseEvent[] {
  return events.filter(event => event.e > clock.date);
}

export function visibleDiveDays(days: DiveDay[], clock: CalendarClock): DiveDay[] {
  return days.flatMap(day => {
    if (day.date < clock.date) return [];
    const times = upcomingDiveTimes(day, clock);
    const slots = upcomingDiveSlots(day, clock);
    return times.length ? [{ ...day, times, slots }] : [];
  });
}

/** Hide an activity that starts today and has a specific start time already in the past. */
export function timedActivityVisible(date: string, startTime: string | undefined, clock: CalendarClock): boolean {
  if (!startTime) return date >= clock.date;
  return slotStillUpcoming(date, startTime, clock);
}

export function dayIsPast(dayIso: string, clock: CalendarClock): boolean {
  return dayIso < clock.date;
}

/** Category pill is omitted when it would repeat the item title. */
export function drawerShowsCategory(meta: CourseMeta): boolean {
  return CAT_NAME[meta.c] !== meta.t;
}
