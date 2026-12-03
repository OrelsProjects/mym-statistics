/** Asia/Jerusalem date helpers for the diary. Local days are "YYYY-MM-DD", local times "HH:mm". */
export const DIARY_TZ = "Asia/Jerusalem";

const pad = (n: number) => String(n).padStart(2, "0");

export const isDateStr = (s: unknown): s is string => typeof s === "string" && /^\d{4}-\d{2}-\d{2}$/.test(s) && !Number.isNaN(Date.parse(`${s}T00:00:00Z`)) && toStr(fromStr(s)) === s;
export const isTimeStr = (s: unknown): s is string => typeof s === "string" && /^([01]\d|2[0-3]):[0-5]\d$/.test(s);

/** "YYYY-MM-DD" -> UTC-midnight Date (pure calendar arithmetic, no zone involved). */
export const fromStr = (s: string) => {
  const [y, m, d] = s.split("-").map(Number);
  return new Date(Date.UTC(y, m - 1, d));
};
export const toStr = (d: Date) => `${d.getUTCFullYear()}-${pad(d.getUTCMonth() + 1)}-${pad(d.getUTCDate())}`;
export const addDays = (s: string, n: number) => {
  const d = fromStr(s);
  d.setUTCDate(d.getUTCDate() + n);
  return toStr(d);
};
/** 0 = Sunday ... 6 = Saturday */
export const weekdayOf = (s: string) => fromStr(s).getUTCDay();
export const startOfWeek = (s: string) => addDays(s, -weekdayOf(s));

function partsIn(date: Date) {
  const f = new Intl.DateTimeFormat("en-GB", { timeZone: DIARY_TZ, year: "numeric", month: "2-digit", day: "2-digit", hour: "2-digit", minute: "2-digit", hourCycle: "h23" });
  const p: Record<string, string> = {};
  for (const x of f.formatToParts(date)) p[x.type] = x.value;
  return p;
}

/** The Jerusalem calendar day and clock time of an instant. */
export function jerusalemParts(date: Date): { date: string; time: string } {
  const p = partsIn(date);
  return { date: `${p.year}-${p.month}-${p.day}`, time: `${p.hour === "24" ? "00" : p.hour}:${p.minute}` };
}
export const jerusalemToday = (now: Date = new Date()) => jerusalemParts(now).date;

/** The instant at which the Jerusalem wall clock reads `date` `time` (handles DST). */
export function jerusalemInstant(date: string, time: string): Date {
  const [y, m, d] = date.split("-").map(Number);
  const [hh, mm] = time.split(":").map(Number);
  const guess = Date.UTC(y, m - 1, d, hh, mm);
  // offset of the zone at (about) that instant, then correct once more for DST edges
  let inst = guess;
  for (let i = 0; i < 2; i++) {
    const p = partsIn(new Date(inst));
    const asUtc = Date.UTC(+p.year, +p.month - 1, +p.day, p.hour === "24" ? 0 : +p.hour, +p.minute);
    inst += guess - asUtc;
  }
  return new Date(inst);
}
