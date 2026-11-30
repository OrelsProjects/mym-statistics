import type { TodayActivitiesData } from "./deskActivities";
import { JERUSALEM_TZ } from "./parseSummary";

/** "YYYY-MM-DD HH:mm:ss" for [now] in Israel time (comparable with slot.start). */
export function israelNowStamp(now: Date = new Date()): string {
  const parts = new Intl.DateTimeFormat("en-CA", {
    timeZone: JERUSALEM_TZ,
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
    second: "2-digit",
    hourCycle: "h23",
  }).formatToParts(now);
  const get = (type: string) => parts.find(p => p.type === type)?.value ?? "00";
  return `${get("year")}-${get("month")}-${get("day")} ${get("hour")}:${get("minute")}:${get("second")}`;
}

/**
 * Drops time slots that already started (Israel time), so at 11:00 the 08:45,
 * 09:45 and 10:45 slots are hidden. `passedSlots` tells the banner that the
 * day had slots that are all over ("אין עוד שעות היום").
 * Slots whose start can't be read are kept.
 */
export function withoutPastSlots(
  data: TodayActivitiesData,
  now: Date = new Date(),
): TodayActivitiesData {
  const stamp = israelNowStamp(now);
  return {
    ...data,
    activities: data.activities.map(activity => {
      const slots = activity.slots.filter(slot => {
        const start = (slot.start || "").trim();
        if (!/^\d{4}-\d{2}-\d{2} \d{2}:\d{2}/.test(start)) return true;
        return start.length >= 19 ? start >= stamp : `${start}:00` >= stamp;
      });
      return {
        ...activity,
        slots,
        totalFree: slots.reduce((sum, slot) => sum + slot.free, 0),
        passedSlots: activity.slots.length - slots.length,
      };
    }),
  };
}
