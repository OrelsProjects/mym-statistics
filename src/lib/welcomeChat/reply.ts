/**
 * Rule-based Moran, in the same spirit as packageWish: Hebrew keywords in,
 * a short answer out. Availability numbers come only from the public lookup.
 */
import { dateInTimeZone, JERUSALEM_TZ } from "@/lib/scubacloud/parseSummary";
import { CANNOT_CONFIRM, CLUB_PHONE } from "./copy";
import { priceLines } from "./facts";
import { siteAnswer, SITE_UNKNOWN } from "./siteAnswer";
import { detailAnswer } from "./details";
import { suites, centralParkStays, extraPrivateStays, diverStays } from "@/lib/lodgingSite";
import { answerCourseDates, courseDateQuestion } from "./courseCalendar";
import { ownerFactAnswer } from "./ownerFacts";
import { lodgingBookingAnswer, lodgingDescriptionAnswer } from "./lodgingBooking";
import { star12PackageAnswer } from "./packages/star12Packages";
import { activityAnswer } from "./activityAnswers";
import { continueAfterRecentLastDive, lastDiveAnswer, resumeAfterRecentLastDive } from "./lastDive";
import { diveSiteAnswer } from "./diveSite";
import { asksIfBot } from "./ownerStyle";
import {
  PUBLIC_ACTIVITIES,
  type ActivityKey,
  type AvailabilityResult,
  type OpenTime,
} from "./publicAvailability";

export type ChatTurn = { role: "user" | "assistant"; content: string };

export type AvailabilityLookup = (activity: ActivityKey, date: string, now: Date) => Promise<AvailabilityResult>;

const L = "א-ת";

/** Keep a time, date or price in left-to-right order inside the Hebrew sentence. */
const ltr = (value: string) => `\u2066${value}\u2069`;
const WEEKDAYS = ["ראשון", "שני", "שלישי", "רביעי", "חמישי", "שישי", "שבת"] as const;

const norm = (text: string) =>
  text.toLowerCase().replace(/['"`׳״’‘”“]/g, "").replace(/[־–—]/g, "-").replace(/\s+/g, " ").trim();

function hasWord(text: string, body: string): boolean {
  return new RegExp(`(?<![${L}])[והבלכמש]{0,3}(?:${body})(?![${L}])`).test(text);
}

export type Intent = {
  activity: ActivityKey | null;
  date: string | null;
  dateInPast: boolean;
  wantsAvailability: boolean;
  wantsPrice: boolean;
  greeting: boolean;
  phone: boolean;
  where: boolean;
  lodging: boolean;
  attraction: boolean;
};

function addDays(iso: string, days: number): string {
  const [year, month, day] = iso.split("-").map(Number);
  const utc = new Date(Date.UTC(year, month - 1, day + days));
  return utc.toISOString().slice(0, 10);
}

function weekdayIndex(now: Date): number {
  const name = new Intl.DateTimeFormat("en-US", { timeZone: JERUSALEM_TZ, weekday: "short" }).format(now);
  return ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"].indexOf(name);
}

function parseDate(text: string, now: Date): { date: string | null; dateInPast: boolean } {
  const today = dateInTimeZone(now, JERUSALEM_TZ);
  if (/היום/.test(text)) return { date: today, dateInPast: false };
  if (/מחרתיים/.test(text)) return { date: addDays(today, 2), dateInPast: false };
  if (/מחר/.test(text)) return { date: addDays(today, 1), dateInPast: false };
  const weekday = WEEKDAYS.findIndex(name => hasWord(text, name) && /יום/.test(text));
  if (weekday >= 0) {
    const current = weekdayIndex(now);
    const ahead = (weekday - current + 7) % 7;
    return { date: addDays(today, ahead), dateInPast: false };
  }
  const numeric = text.match(/(?<!\d)(\d{1,2})[./-](\d{1,2})(?:[./-](\d{2,4}))?(?!\d)/);
  if (!numeric) return { date: null, dateInPast: false };
  const day = Number(numeric[1]);
  const month = Number(numeric[2]);
  let year = numeric[3] ? Number(numeric[3]) : Number(today.slice(0, 4));
  if (year < 100) year += 2000;
  if (month < 1 || month > 12 || day < 1 || day > 31) return { date: null, dateInPast: false };
  const iso = `${year}-${String(month).padStart(2, "0")}-${String(day).padStart(2, "0")}`;
  const check = new Date(`${iso}T00:00:00Z`);
  if (check.getUTCFullYear() !== year || check.getUTCMonth() + 1 !== month || check.getUTCDate() !== day) {
    return { date: null, dateInPast: false };
  }
  if (!numeric[3] && iso < today) {
    return { date: `${year + 1}-${iso.slice(5)}`, dateInPast: false };
  }
  return { date: iso, dateInPast: iso < today };
}

function parseActivity(text: string): ActivityKey | null {
  if (hasWord(text, "היכרות") || hasWord(text, "הכרות")) return "intro";
  if (hasWord(text, "רענון")) return "refresher";
  if (hasWord(text, "מודרכת") || hasWord(text, "מודרכות") || hasWord(text, "מודרך") || hasWord(text, "מודרכים")) return "guided";
  return null;
}

export function parseIntent(raw: string, now: Date): Intent {
  const text = norm(raw);
  const activity = parseActivity(text);
  const { date, dateInPast } = parseDate(text, now);
  const wantsPrice = /כמה|מחיר|עולה|עלות/.test(text);
  const availWords = /יש|פנוי|מקום|זמינ|אפשר|נשאר|פתוח/.test(text);
  const factOnly = /מראש|לקבוע|לתאם|להביא|להגיע|דלפק|תעודת הסמכה|ביטוח צלילה/.test(text) && !/יש מקום|פנוי|זמינ/.test(text) && !date;
  const wantsAvailability = Boolean(activity) && !dateInPast && (Boolean(date) || availWords) && !(wantsPrice && !availWords) && !factOnly;
  return {
    activity,
    date,
    dateInPast,
    wantsAvailability: wantsAvailability || (Boolean(activity) && Boolean(date) && !wantsPrice && !dateInPast),
    wantsPrice,
    greeting: /^(היי|הי|שלום|אהלן|בוקר טוב|ערב טוב|מה נשמע)\b/.test(text),
    phone: /(?:\+972|0)[\d\-\s]{8,}/.test(text),
    where: /איפה|כתובת|מיקום|מגיעים/.test(text),
    lodging: /לינה|ללון|מלון|צימר|סוויטה/.test(text),
    attraction: /ג['׳]?יפ|אטרקצי|טיול|שייט|אופנוע/.test(text),
  };
}

/**
 * Ready-question banners: "מתי יש צלילת היכרות / צלילות מודרכות / צלילת רענון?".
 * Answered with the public availability for today, tomorrow and the day after.
 */
export function threeDayActivity(history: ChatTurn[]): ActivityKey | null {
  const last = [...history].reverse().find(turn => turn.role === "user");
  if (!last) return null;
  const text = norm(last.content);
  if (!/^מתי\s/.test(text)) return null;
  const intent = parseIntent(text, new Date());
  if (!intent.activity || intent.date || intent.wantsPrice) return null;
  return intent.activity;
}

function prettyDate(iso: string, now: Date): string {
  const today = dateInTimeZone(now, JERUSALEM_TZ);
  const [, month, day] = iso.split("-");
  const short = ltr(`${Number(day)}.${Number(month)}`);
  if (iso === today) return `היום (${short})`;
  if (iso === addDays(today, 1)) return `מחר (${short})`;
  return short;
}

function formatTimes(times: OpenTime[]): string {
  return times
    .map(slot => {
      const time = ltr(slot.time);
      if (slot.free == null) return time;
      if (slot.free === 1) return `${time} (נותר מקום אחד)`;
      return `${time} (נותרו ${slot.free} מקומות)`;
    })
    .join(", ");
}

function priceSentence(activity: ActivityKey): string {
  const lines = priceLines(activity);
  if (!lines.length) return "";
  return ` ${lines.join(". ")}.`;
}

export function formatAvailability(result: AvailabilityResult, now: Date): string {
  if (!result.ok) return CANNOT_CONFIRM;
  const label = PUBLIC_ACTIVITIES[result.activity].label;
  const when = prettyDate(result.date, now);
  const prices = priceSentence(result.activity);
  if (result.allPassed) {
    return `השעות הפנויות ל${label} ${when} כבר התחילו. לאיזה יום אחר לבדוק מקום?${prices}`;
  }
  if (!result.times.length || result.soldOut) {
    return `ל${label} ${when} אין כרגע מקום פנוי. לאיזה יום אחר לבדוק?${prices}`;
  }
  const places = result.times.length === 1 ? "יש מקום" : "יש מקומות";
  return `${places} ל${label} ${when}, בשעה ${formatTimes(result.times)}.${prices}`;
}

export function asksAvailability(history: ChatTurn[], now: Date = new Date()): boolean {
  const intent = resolve(history, now);
  return intent.wantsAvailability && Boolean(intent.activity && intent.date && !intent.dateInPast);
}

function resolve(history: ChatTurn[], now: Date): Intent & { text: string } {
  const users = history.filter(turn => turn.role === "user").slice(-4);
  const text = norm(users.at(-1)?.content ?? "");
  const current = parseIntent(text, now);
  let activity = current.activity;
  let date = current.date;
  let dateInPast = current.dateInPast;
  const shortFollowUp = text.length > 0 && text.length <= 40 && !current.wantsPrice && !current.where && !current.lodging && !current.attraction;
  if (shortFollowUp) {
    for (let i = users.length - 2; i >= 0; i -= 1) {
      const prev = parseIntent(users[i].content, now);
      if (!activity && prev.activity) activity = prev.activity;
      if (!date && prev.date) {
        date = prev.date;
        dateInPast = prev.dateInPast;
      }
    }
  }
  const wantsAvailability =
    current.wantsAvailability ||
    (shortFollowUp && Boolean(activity) && Boolean(date) && !dateInPast);
  return { ...current, text, activity, date, dateInPast, wantsAvailability };
}

function threeDayLine(result: AvailabilityResult): string {
  if (!result.ok) return "לא הצלחתי לאשר זמינות כרגע";
  if (result.allPassed) return "השעות הפנויות כבר התחילו";
  if (!result.times.length || result.soldOut) return "אין כרגע מקום פנוי";
  return formatTimes(result.times);
}

export async function answerThreeDays(
  activity: ActivityKey,
  lookup: AvailabilityLookup,
  now: Date = new Date(),
): Promise<string> {
  const today = dateInTimeZone(now, JERUSALEM_TZ);
  const dates = [today, addDays(today, 1), addDays(today, 2)];
  const names = ["היום", "מחר", "מחרתיים"];
  const results = await Promise.all(
    dates.map(async date => {
      try {
        return await lookup(activity, date, now);
      } catch {
        return { ok: false } as AvailabilityResult;
      }
    }),
  );
  if (results.every(result => !result.ok)) return CANNOT_CONFIRM;
  const label = PUBLIC_ACTIVITIES[activity].label;
  const lines = results.map((result, i) => {
    const [, month, day] = dates[i].split("-");
    return `${names[i]} (${ltr(`${Number(day)}.${Number(month)}`)}): ${threeDayLine(result)}`;
  });
  return `${label}, שלושת הימים הקרובים:\n${lines.join("\n")}`;
}

function lodgingOverview(): string {
  const stays = [...suites(), ...centralParkStays(), ...extraPrivateStays(), ...diverStays()];
  const lines = stays.map(s => "• " + s.name.replace(/\s+/g, " ").trim() + (s.guests ? " (" + s.guests + ")" : "") + (s.priceLines.length ? ": " + s.priceLines.map((p: { label: string; value: string }) => p.label + " ⁦" + p.value + "⁩").join(", ") : ""));
  return "בעמוד הלינה באתר יש את אפשרויות הלינה האלה:\n" + lines.join("\n") + "\nלפרטים ולהזמנה בקישור: https://www.0542444505.com/lodging";
}

export async function answerWelcome(
  history: ChatTurn[],
  lookup: AvailabilityLookup,
  now: Date = new Date(),
): Promise<string> {
  const lastUser = [...history].reverse().find(turn => turn.role === "user")?.content ?? "";
  if (asksIfBot(lastUser)) {
    const bot = ownerFactAnswer(lastUser);
    if (bot) return bot;
  }
  const diveSite = diveSiteAnswer(history, now);
  if (diveSite) return diveSite;
  const lastDive = lastDiveAnswer(history, now);
  if (lastDive) return lastDive;
  const continued = continueAfterRecentLastDive(history, now);
  if (continued) return continued;
  history = resumeAfterRecentLastDive(history, now);
  const resumedUser = [...history].reverse().find(turn => turn.role === "user")?.content ?? lastUser;
  const threeDays = threeDayActivity(history);
  if (threeDays) return answerThreeDays(threeDays, lookup, now);
  const packages = star12PackageAnswer(resumedUser);
  if (packages) return packages;
  const owner = ownerFactAnswer(resumedUser);
  if (owner) return owner;
  const activity = activityAnswer(resumedUser);
  if (activity) return activity;
  const lodgingBook = lodgingBookingAnswer(resumedUser);
  if (lodgingBook) return lodgingBook;
  const lodgingDesc = lodgingDescriptionAnswer(resumedUser);
  if (lodgingDesc) return lodgingDesc;
  // Course and specialty dates come from the club course calendar on deepsiam.co.il.
  const courseQuestion = courseDateQuestion(history);
  if (courseQuestion) return answerCourseDates(courseQuestion, now);
  const intent = resolve(history, now);
  if (/^(?:כן|לא)(?:\s|$)/.test(intent.text) && intent.text.length <= 30) {
    return "אפשר לשאול על צלילות, קורסים, ציוד, אטרקציות ולינה.";
  }
  if (!intent.text) return "אפשר לשאול על צלילת היכרות, צלילה מודרכת או צלילת רענון.";
  const earlyDetail = detailAnswer(intent.text);
  if (earlyDetail && !intent.date && !(intent.wantsAvailability && /יש מקום|פנוי|זמינ/.test(intent.text))) return earlyDetail.text;
  if (intent.dateInPast && intent.activity) {
    return "התאריך הזה כבר עבר. לאיזה יום לבדוק מקום?";
  }
  if (!intent.activity && intent.date && /יש|פנוי|מקום|זמינ/.test(intent.text)) {
    return "לאיזו פעילות לבדוק מקום: צלילת היכרות, צלילה מודרכת או צלילת רענון?";
  }
  if (intent.wantsAvailability && intent.activity && !intent.date) {
    return `יש. לאיזה יום לבדוק מקום ל${PUBLIC_ACTIVITIES[intent.activity].label}?`;
  }
  if (intent.wantsAvailability && intent.activity && intent.date) {
    try {
      return formatAvailability(await lookup(intent.activity, intent.date, now), now);
    } catch {
      return CANNOT_CONFIRM;
    }
  }
  if (intent.wantsPrice && intent.activity) {
    const lines = priceLines(intent.activity);
    if (!lines.length) return `אין לי מחיר מעודכן ל${PUBLIC_ACTIVITIES[intent.activity].label}. אפשר להתקשר ל-${CLUB_PHONE}.`;
    return `${lines.join(". ")}. המחירים מהקטלוג באתר. לאיזה יום לבדוק מקום?`;
  }
  // Detail questions are answered from the site content,
  // even when they contain a word like "אפשר".
  if (intent.where) {
    return `המועדון בחוף אלמוג, סמטת טורקיז 2, אילת. הטלפון ${CLUB_PHONE}.`;
  }
  // Free-form questions: look the answer up in the 054 site content before the generic replies.
  // Detail questions (number of dives, duration, prerequisites, what's included) quote the matching site page.
  const detail = detailAnswer(intent.text);
  const fromSite = detail?.text ?? siteAnswer(intent.text);

  if (intent.lodging && (!fromSite || /^זה מה שמצאתי באתר/.test(fromSite) || /054-2444505/.test(fromSite))) {
    return lodgingOverview();
  }
  if (intent.lodging) {
    return fromSite ?? `לינה באילת בעמוד הלינה: סוויטות לזוגות ולמשפחות, ולינה לצוללים. לזמינות של יחידה מסוימת אפשר לבדוק בקישור ההזמנה או להתקשר ל-${CLUB_PHONE}.`;
  }
  if (intent.attraction) {
    return fromSite ?? `טיולי ג'יפים, שייט וספורט ימי נמצאים בקטלוג האטרקציות באתר. מועדי קורסים והתמחויות ביומן הקורסים באתר deepsiam.co.il, וזמינות בזמן אמת לצלילת היכרות, צלילה מודרכת וצלילת רענון.`;
  }
  if (intent.phone) {
    return `הפרטים נשארים רק בשיחה הזו והיא לא נשמרת. אפשר גם להתקשר ל-${CLUB_PHONE}.`;
  }
  if (intent.greeting || /עזרה|מה אפשר|מי את/.test(intent.text)) {
    return `אני איציק. אפשר לשאול אם יש מקום לצלילת היכרות, צלילה מודרכת או רענון, וגם על מחירים. הטלפון ${CLUB_PHONE}.`;
  }
  if (fromSite) return fromSite;
  if (intent.activity) {
    return `ל${PUBLIC_ACTIVITIES[intent.activity].label} אפשר לבדוק מקום לפי תאריך, או את המחיר מהקטלוג. מה מתאים לכם?`;
  }
  return SITE_UNKNOWN;
}
