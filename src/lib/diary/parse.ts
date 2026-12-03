import type { DiaryDraft, DiaryType } from "./types";
import { TYPE_LABEL } from "./types";
import { addDays, jerusalemInstant, jerusalemParts, jerusalemToday, startOfWeek, toStr, weekdayOf } from "./tz";

/**
 * Rule-based Hebrew parser for the "מורן, תרשמי לי ..." field. No external AI.
 * Understands relative days (היום/מחר/מחרתיים/בעוד N ימים), weekday names, dates (12/12, 12.12.2026, 12 בדצמבר),
 * times (14:00, בשעה 14, ב-9 בערב, בשלוש וחצי), a reminder offset (ותזכירי שעה לפני / 30 דקות לפני / יום לפני
 * or an absolute "ותזכירי ב-13:00") and the type by keywords (צלילה / ג'יפ / פגישה / תזכורת).
 * All dates are Asia/Jerusalem local days.
 */

const L = "א-ת";
const NOT_AFTER = `(?![${L}])`;
const NOT_BEFORE = `(?<![${L}])`;

const MONTHS: Record<string, number> = {
  ינואר: 1, פברואר: 2, מרץ: 3, מרס: 3, אפריל: 4, מאי: 5, יוני: 6, יולי: 7, אוגוסט: 8, ספטמבר: 9, אוקטובר: 10, נובמבר: 11, דצמבר: 12,
};
const MONTH_RE = Object.keys(MONTHS).join("|");
const WEEKDAYS: Record<string, number> = { ראשון: 0, שני: 1, שלישי: 2, רביעי: 3, חמישי: 4, שישי: 5, שבת: 6 };
const WEEKDAY_RE = Object.keys(WEEKDAYS).join("|");
const HOUR_WORDS: Record<string, number> = {
  אחת: 1, שתיים: 2, שתים: 2, שלוש: 3, ארבע: 4, חמש: 5, שש: 6, שבע: 7, שמונה: 8, תשע: 9, עשר: 10, "אחת עשרה": 11, "שתים עשרה": 12,
};
const HOUR_WORD_RE = Object.keys(HOUR_WORDS).sort((a, b) => b.length - a.length).join("|").replace(/ /g, "\\s+");

const pad = (n: number) => String(n).padStart(2, "0");
const validDate = (y: number, m: number, d: number) => {
  if (m < 1 || m > 12 || d < 1 || d > 31) return false;
  const dt = new Date(Date.UTC(y, m - 1, d));
  return dt.getUTCMonth() === m - 1 && dt.getUTCDate() === d;
};

function normalize(input: string): string {
  return input
    .replace(/[׳’‘`´]/g, "'")
    .replace(/[״“”]/g, '"')
    .replace(/[־–—]/g, "-")
    .replace(/\s+/g, " ")
    .trim();
}

/** cut the first match of `re` out of `s`; returns the match (or null) and the remaining text */
function cut(s: string, re: RegExp): { m: RegExpExecArray | null; rest: string } {
  const m = re.exec(s);
  if (!m) return { m: null, rest: s };
  return { m, rest: (s.slice(0, m.index) + " " + s.slice(m.index + m[0].length)).replace(/\s+/g, " ").trim() };
}

type Period = "morning" | "noon" | "afternoon" | "evening" | "night" | null;
const PERIOD_RE = `(?:\\s+(בבוקר|בצהריים|בצהרים|אחה"צ|אחר\\s+הצהריים|אחרי\\s+הצהריים|בערב|בלילה))?`;
function periodOf(word?: string): Period {
  if (!word) return null;
  if (word === "בבוקר") return "morning";
  if (word.startsWith("בצהר")) return "noon";
  if (word === 'אחה"צ' || word.startsWith("אחר") || word.startsWith("אחרי")) return "afternoon";
  if (word === "בערב") return "evening";
  return "night";
}
function applyPeriod(h: number, p: Period): number {
  if (p === "afternoon" || p === "evening") return h >= 1 && h < 12 ? h + 12 : h;
  if (p === "noon") return h >= 1 && h <= 4 ? h + 12 : h;
  if (p === "night") return h >= 6 && h < 12 ? h + 12 : h === 12 ? 0 : h;
  return h;
}
const PERIOD_DEFAULT: Record<Exclude<Period, null>, { time: string; label: string }> = {
  morning: { time: "09:00", label: "בבוקר" },
  noon: { time: "13:00", label: "בצהריים" },
  afternoon: { time: "16:00", label: "אחר הצהריים" },
  evening: { time: "19:00", label: "בערב" },
  night: { time: "22:00", label: "בלילה" },
};

/** minutes for an offset phrase like "שעה", "30 דקות", "חצי שעה", "יום" */
function offsetMinutes(phrase: string, num?: string, unit?: string): number {
  if (num && unit) {
    const n = Number(num);
    if (unit.startsWith("דק")) return n;
    if (unit.startsWith("שע")) return n * 60;
    return n * 1440;
  }
  const p = phrase.replace(/\s+/g, " ");
  if (p === "חצי שעה") return 30;
  if (p === "רבע שעה") return 15;
  if (p === "שלושת רבעי שעה") return 45;
  if (p === "שעתיים") return 120;
  if (p === "שעה") return 60;
  if (p === "יומיים") return 2880;
  return 1440;
}

export function parseDiaryText(raw: string, now: Date = new Date()): DiaryDraft {
  const notes: string[] = [];
  const today = jerusalemToday(now);
  let s = normalize(raw);

  // --- strip the address to Moran and the "write it down" verb ---
  s = s.replace(/^(?:היי|הי|שלום)\s+/, "").replace(/^מורן\s*[,:\-]?\s*/, "").replace(/^בבקשה\s+/, "");
  s = s.replace(
    new RegExp(`^ו?(?:ת(?:רשמי|רשום|כתבי|כתוב|וסיפי|וסיף|כניסי|קבעי|שמרי|פתחי|צרי|זמיני)|רשמי|רשום|כתבי|הוסיפי|הכניסי|קבעי|שמרי|פתחי|צרי|זמיני)(?:\\s+לי)?(?:\\s+ביומן|\\s+ליומן)?${NOT_AFTER}\\s*`),
    "",
  );
  s = s.replace(/^בבקשה\s+/, "");
  let remindVerbLead = false;
  const lead = /^ו?תזכיר(?:י)?(?:\s+לי)?(?![א-ת])\s*/.exec(s);
  if (lead) {
    remindVerbLead = true;
    s = s.slice(lead[0].length);
  }

  // --- reminder offset: "ותזכירי שעה לפני", "30 דקות לפני", "חצי שעה לפני" ---
  let remindMinutes: number | null = null;
  let remindAbsTime: string | null = null;
  let remindAbsDayBefore = false;
  {
    const re = new RegExp(
      `(?:^|\\s)(?:ו?תזכיר(?:י)?(?:\\s+לי)?|(?:ו|עם\\s+)?תזכורת)?\\s*(חצי\\s+שעה|רבע\\s+שעה|שלושת\\s+רבעי\\s+שעה|שעתיים|שעה|יומיים|יום|(\\d{1,3})\\s*(דקות|דקה|דק'|שעות|שעה|ימים|יום))\\s+(?:לפני|מראש)${NOT_AFTER}(?:\\s+ה(?:פגישה|אירוע|צלילה|טיול|התחלה))?`,
    );
    const { m, rest } = cut(s, re);
    if (m) {
      remindMinutes = offsetMinutes(m[1], m[2], m[3]);
      s = rest;
    }
  }
  // absolute: "ותזכירי לי ב-13:00" (only when something precedes it, i.e. it is an add-on clause)
  if (remindMinutes === null) {
    const re = /(?:^|\s)(?:ו?תזכיר(?:י)?(?:\s+לי)?|(?:ו|עם\s+)?תזכורת)\s+(?:ביום\s+לפני\s+)?(?:(?:ב-?|בשעה\s+)?(\d{1,2}):(\d{2}))(?![\d:])/;
    const m = re.exec(s);
    if (m && m.index > 0) {
      const { rest } = cut(s, re);
      const h = Number(m[1]);
      const mi = Number(m[2]);
      if (h < 24 && mi < 60) {
        remindAbsTime = `${pad(h)}:${pad(mi)}`;
        remindAbsDayBefore = /ביום\s+לפני/.test(m[0]);
        s = rest;
      }
    }
  }
  // bare add-on "ותזכירי לי" / "ועם תזכורת" after other content: remind at the event time
  if (remindMinutes === null && !remindAbsTime) {
    const re = /(?:^|\s)(?:ו?תזכיר(?:י)?(?:\s+לי)?|(?:ו|עם\s+)תזכורת)(?![א-ת])\s*$/;
    const m = re.exec(s);
    if (m && m.index > 0) {
      remindMinutes = 0;
      s = s.slice(0, m.index).trim();
    }
  }

  // --- date ---
  let date: string | null = null;
  const year = Number(today.slice(0, 4));
  const futureYear = (m: number, d: number, y?: number) => {
    if (y) return y < 100 ? 2000 + y : y;
    return toStr(new Date(Date.UTC(year, m - 1, d))) < today ? year + 1 : year;
  };
  {
    // 12/12, 12.12, 12.12.2026
    let r = cut(s, /(?<![\d/.:])(?:ב-?)?(\d{1,2})[/.](\d{1,2})(?:[/.](\d{2,4}))?(?![\d:])/);
    if (r.m) {
      const d = Number(r.m[1]);
      const mo = Number(r.m[2]);
      const y = futureYear(mo, d, r.m[3] ? Number(r.m[3]) : undefined);
      if (validDate(y, mo, d)) {
        date = `${y}-${pad(mo)}-${pad(d)}`;
        s = r.rest;
      }
    }
    // 12 בדצמבר / ב-12 לדצמבר / 12 דצמבר [2026]
    if (!date) {
      r = cut(s, new RegExp(`(?:ב-?|ה-?)?(\\d{1,2})\\s*(?:ב|ל)?-?(${MONTH_RE})(?:\\s+(\\d{4}))?${NOT_AFTER}`));
      if (r.m) {
        const d = Number(r.m[1]);
        const mo = MONTHS[r.m[2]];
        const y = futureYear(mo, d, r.m[3] ? Number(r.m[3]) : undefined);
        if (validDate(y, mo, d)) {
          date = `${y}-${pad(mo)}-${pad(d)}`;
          s = r.rest;
        }
      }
    }
    if (!date) {
      // מחרתיים before מחר
      r = cut(s, new RegExp(`${NOT_BEFORE}מחרתיים${NOT_AFTER}`));
      if (r.m) { date = addDays(today, 2); s = r.rest; }
    }
    if (!date) {
      r = cut(s, new RegExp(`${NOT_BEFORE}מחר${NOT_AFTER}`));
      if (r.m) { date = addDays(today, 1); s = r.rest; }
    }
    if (!date) {
      r = cut(s, new RegExp(`${NOT_BEFORE}אתמול${NOT_AFTER}`));
      if (r.m) { date = addDays(today, -1); s = r.rest; }
    }
    if (!date) {
      r = cut(s, new RegExp(`${NOT_BEFORE}(?:היום|הערב|הלילה|הבוקר)${NOT_AFTER}`));
      if (r.m) {
        date = today;
        s = r.rest;
        if (r.m[0] === "הערב") s = `${s} בערב`;
        if (r.m[0] === "הלילה") s = `${s} בלילה`;
        if (r.m[0] === "הבוקר") s = `${s} בבוקר`;
      }
    }
    if (!date) {
      // בעוד שבוע / שבועיים / 3 ימים / 2 שבועות / חודש
      r = cut(s, new RegExp(`${NOT_BEFORE}בעוד\\s+(?:(\\d{1,3})\\s*)?(יומיים|ימים|יום|שבועיים|שבועות|שבוע|חודשיים|חודשים|חודש)${NOT_AFTER}`));
      if (r.m) {
        const n = r.m[1] ? Number(r.m[1]) : 1;
        const u = r.m[2];
        let days = n;
        if (u === "יומיים") days = 2;
        else if (u === "שבוע" || u === "שבועות") days = 7 * n;
        else if (u === "שבועיים") days = 14;
        else if (u === "חודש" || u === "חודשים") days = 30 * n;
        else if (u === "חודשיים") days = 60;
        date = addDays(today, days);
        s = r.rest;
      }
    }
    if (!date) {
      // (ב)יום ראשון [הבא|הקרוב] / בראשון / "בשבוע הבא"
      const nextWeek = /(?:ב)?שבוע\s+הבא/.test(s);
      r = cut(s, new RegExp(`(?:${NOT_BEFORE}(?:ב?יום\\s+)|${NOT_BEFORE}ב)(${WEEKDAY_RE})(?:\\s+(?:הבא|הקרוב|הזה))?${NOT_AFTER}`));
      if (!r.m) r = cut(s, new RegExp(`${NOT_BEFORE}(?:יום\\s+)(${WEEKDAY_RE})${NOT_AFTER}`));
      if (r.m) {
        const wd = WEEKDAYS[r.m[1]];
        if (nextWeek) {
          date = addDays(startOfWeek(today), 7 + wd);
          s = r.rest.replace(/(?:ב)?שבוע\s+הבא/, " ").replace(/\s+/g, " ").trim();
        } else {
          const diff = (wd - weekdayOf(today) + 7) % 7 || 7;
          date = addDays(today, diff);
          s = r.rest;
        }
      }
    }
  }

  // --- time ---
  let time: string | null = null;
  {
    let r = cut(s, new RegExp(`(?:(?:ב-?|בשעה\\s+(?:ב-?)?|לשעה\\s+)\\s*)?(?<![\\d:])(\\d{1,2}):(\\d{2})(?![\\d:])${PERIOD_RE}`));
    if (r.m) {
      const h = applyPeriod(Number(r.m[1]), periodOf(r.m[3]));
      const mi = Number(r.m[2]);
      if (h < 24 && mi < 60) { time = `${pad(h)}:${pad(mi)}`; s = r.rest; }
    }
    if (!time) {
      r = cut(s, new RegExp(`(?:בשעה\\s+(?:ב-?)?|ב-?\\s?)(\\d{1,2})(?![\\d:/.])${PERIOD_RE}${NOT_AFTER}`));
      if (r.m) {
        const h = applyPeriod(Number(r.m[1]), periodOf(r.m[2]));
        if (h < 24) { time = `${pad(h)}:00`; s = r.rest; }
      }
    }
    if (!time) {
      r = cut(
        s,
        new RegExp(
          `(?:^|\\s)(?:בשעה\\s+)?ב(${HOUR_WORD_RE})(?:\\s+(וחצי|ורבע|ועשרה|ועשרים|בלי\\s+רבע))?${PERIOD_RE}${NOT_AFTER}(?!\\s+(?:אנשים|משתתפים|ימים|שעות|דקות|רכבים|ג'יפים|צוללים|פעמים))`,
        ),
      );
      if (r.m) {
        const base = HOUR_WORDS[r.m[1].replace(/\s+/g, " ")];
        const h = applyPeriod(base, periodOf(r.m[3]));
        const frac = r.m[2]?.replace(/\s+/g, " ");
        let mi = 0;
        if (frac === "וחצי") mi = 30;
        else if (frac === "ורבע") mi = 15;
        else if (frac === "ועשרה") mi = 10;
        else if (frac === "ועשרים") mi = 20;
        let hh = h;
        if (frac === "בלי רבע") { hh = h - 1; mi = 45; }
        if (hh >= 0 && hh < 24) { time = `${pad(hh)}:${pad(mi)}`; s = r.rest; }
      }
    }
    if (!time) {
      // only a part of day: "בערב" -> 19:00 (a guess, flagged on the card)
      r = cut(s, new RegExp(`${NOT_BEFORE}(בבוקר|בצהריים|בצהרים|אחה"צ|אחר\\s+הצהריים|בערב|בלילה)${NOT_AFTER}`));
      if (r.m) {
        const p = periodOf(r.m[1]) as Exclude<Period, null>;
        time = PERIOD_DEFAULT[p].time;
        notes.push(`השעה משוערת (${PERIOD_DEFAULT[p].label})`);
        s = r.rest;
      }
    }
  }

  // --- type: the earliest keyword wins; an explicit "תזכורת" or a leading "תזכירי" means reminder ---
  const KEYS: [DiaryType, RegExp][] = [
    ["dive", new RegExp(`${NOT_BEFORE}(?:צלילה|צלילת|צלילות|צולל|צוללים|דייב|דייבים|OWD|AOWD|ללא\\s+צלילה)${NOT_AFTER}|${NOT_BEFORE}(?:קורס\\s+צלילה)`)],
    ["jeep", new RegExp(`${NOT_BEFORE}(?:ג'יפים|ג'יפ|גיפים|גיפ|ג'יפון|ג'יפונים|סאפרי|טימנע)${NOT_AFTER}`)],
    ["meeting", new RegExp(`${NOT_BEFORE}(?:פגישה|פגישת|פגישות|ישיבה|ישיבת|שיחה|שיחת|זום|ראיון)${NOT_AFTER}`)],
  ];
  let type: DiaryType = "reminder";
  const explicitReminder = new RegExp(`${NOT_BEFORE}תזכורת${NOT_AFTER}`).test(s);
  if (!explicitReminder && !remindVerbLead) {
    let best = Infinity;
    for (const [t, re] of KEYS) {
      const m = re.exec(s);
      if (m && m.index < best) { best = m.index; type = t; }
    }
  }
  if (explicitReminder) {
    // "תרשמי לי תזכורת להתקשר ..." -> the word itself is just the type; drop it from the title
    s = s.replace(new RegExp(`${NOT_BEFORE}תזכורת${NOT_AFTER}\\s*`), "").trim();
  }

  // --- title ---
  let title = s
    .replace(/(?:^|\s)(?:ביום|בשעה|ב-|ה-|ל-|ו)(?=\s|$)/g, " ")
    .replace(/^(?:את|ליומן|ביומן)\s+/, "")
    .replace(/\s+/g, " ")
    .replace(/\s+([,.;:])/g, "$1")
    .replace(/^[\s,.:;\-–]+|[\s,.:;\-–]+$/g, "")
    .trim();
  title = title.replace(/\s+ו$/, "").replace(/^ל\s+/, "").trim();
  if (!title) title = TYPE_LABEL[type];
  if (title.length > 160) title = title.slice(0, 160);

  // --- defaults and the reminder instant ---
  if (!date) {
    date = today;
    notes.push("לא צוין תאריך, נקבע להיום");
  }
  if (!time && type !== "reminder" && remindMinutes === null) notes.push("לא צוינה שעה");

  let remindDate: string | null = null;
  let remindTime: string | null = null;
  if (remindMinutes !== null) {
    const baseTime = time ?? "09:00";
    const inst = new Date(jerusalemInstant(date, baseTime).getTime() - remindMinutes * 60_000);
    const p = jerusalemParts(inst);
    remindDate = p.date;
    remindTime = p.time;
    if (!time) notes.push("אין שעה לאירוע, התזכורת חושבת מ-09:00");
  } else if (remindAbsTime) {
    remindDate = remindAbsDayBefore ? addDays(date, -1) : date;
    remindTime = remindAbsTime;
  }

  return { title, date, time, type, remindDate, remindTime, notes };
}
