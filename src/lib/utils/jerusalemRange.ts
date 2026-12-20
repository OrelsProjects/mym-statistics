/**
 * Inclusive Asia/Jerusalem calendar-day bounds for statistics queries.
 * `from` / `to` are YYYY-MM-DD dates in Israel, not the server's local zone
 * (Vercel runs in UTC).
 */
import { addDays, isDateStr, jerusalemInstant, jerusalemParts } from "@/lib/diary/tz";

export function jerusalemDayRange(
  from: string,
  to: string,
): { fromDate: Date; toDate: Date } | null {
  if (!isDateStr(from) || !isDateStr(to) || from > to) return null;
  const fromDate = jerusalemInstant(from, "00:00");
  const toDate = new Date(jerusalemInstant(addDays(to, 1), "00:00").getTime() - 1);
  return { fromDate, toDate };
}

/** YYYY-MM-DD of an instant on the Israel calendar. */
export function jerusalemDateKey(date: Date): string {
  return jerusalemParts(date).date;
}

/** Previous period of the same inclusive length, still as Israel calendar dates. */
export function previousJerusalemPeriod(from: string, to: string): { prevFrom: string; prevTo: string } | null {
  if (!isDateStr(from) || !isDateStr(to) || from > to) return null;
  const start = Date.parse(`${from}T00:00:00Z`);
  const end = Date.parse(`${to}T00:00:00Z`);
  const days = Math.round((end - start) / 86_400_000) + 1;
  const prevTo = addDays(from, -1);
  const prevFrom = addDays(prevTo, -(days - 1));
  return { prevFrom, prevTo };
}
