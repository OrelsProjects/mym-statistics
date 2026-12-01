export const CALENDAR_CATEGORIES = [
  { key: "intro", label: "צלילת היכרות", color: "#FF2D55" },
  { key: "guided", label: "צלילה מודרכת", color: "#00C2FF" },
  { key: "refresher", label: "צלילת רענון", color: "#FFB300" },
  { key: "course", label: "קורס", color: "#7C3AED" },
  { key: "sea", label: "ספורט ימי", color: "#00D97E" },
  { key: "group", label: "קבוצה", color: "#FF8A00" },
  { key: "other", label: "אחר", color: "#2563FF" },
] as const;

export type CalendarCategoryKey = (typeof CALENDAR_CATEGORIES)[number]["key"];

export interface CalendarEventInput {
  title: string;
  date: string;
  startTime: string | null;
  endTime: string | null;
  notes: string | null;
  category: string;
  color: string | null;
  participants: number | null;
}

const DATE_RE = /^\d{4}-(0[1-9]|1[0-2])-(0[1-9]|[12]\d|3[01])$/;
const TIME_RE = /^([01]\d|2[0-3]):[0-5]\d$/;
const COLOR_RE = /^#[0-9a-fA-F]{6}$/;

export function isValidDateString(s: unknown): s is string {
  if (typeof s !== "string" || !DATE_RE.test(s)) return false;
  const [y, m, d] = s.split("-").map(Number);
  const dt = new Date(Date.UTC(y, m - 1, d));
  return dt.getUTCMonth() === m - 1 && dt.getUTCDate() === d;
}

export function categoryColor(key: string): string {
  return (
    CALENDAR_CATEGORIES.find(c => c.key === key)?.color ??
    CALENDAR_CATEGORIES[CALENDAR_CATEGORIES.length - 1].color
  );
}

export type ParseResult =
  | { ok: true; value: CalendarEventInput }
  | { ok: false; error: string };

/** Validate and normalize a calendar event body from the client. */
export function parseCalendarEventInput(body: any): ParseResult {
  if (!body || typeof body !== "object") return { ok: false, error: "חסרים נתונים" };
  const title = typeof body.title === "string" ? body.title.trim() : "";
  if (!title) return { ok: false, error: "חסרה כותרת" };
  if (title.length > 200) return { ok: false, error: "הכותרת ארוכה מדי" };
  if (!isValidDateString(body.date)) return { ok: false, error: "תאריך לא תקין" };

  const startTime = body.startTime ? String(body.startTime) : null;
  const endTime = body.endTime ? String(body.endTime) : null;
  if (startTime && !TIME_RE.test(startTime)) return { ok: false, error: "שעת התחלה לא תקינה" };
  if (endTime && !TIME_RE.test(endTime)) return { ok: false, error: "שעת סיום לא תקינה" };
  if (endTime && !startTime) return { ok: false, error: "חסרה שעת התחלה" };
  if (startTime && endTime && endTime <= startTime)
    return { ok: false, error: "שעת הסיום חייבת להיות אחרי שעת ההתחלה" };

  const notesRaw = typeof body.notes === "string" ? body.notes.trim() : "";
  if (notesRaw.length > 4000) return { ok: false, error: "ההערות ארוכות מדי" };

  const category = CALENDAR_CATEGORIES.some(c => c.key === body.category)
    ? (body.category as string)
    : "other";
  const color = typeof body.color === "string" && COLOR_RE.test(body.color) ? body.color : null;

  let participants: number | null = null;
  if (body.participants !== null && body.participants !== undefined && body.participants !== "") {
    const n = Number(body.participants);
    if (!Number.isInteger(n) || n < 0 || n > 100000)
      return { ok: false, error: "מספר משתתפים לא תקין" };
    participants = n;
  }

  return {
    ok: true,
    value: { title, date: body.date, startTime, endTime, notes: notesRaw || null, category, color, participants },
  };
}
