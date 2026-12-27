/**
 * Rule-based Moran, in the same spirit as packageWish: Hebrew keywords in,
 * a short answer out. Availability numbers come only from the public lookup.
 */
import { dateInTimeZone, JERUSALEM_TZ } from "@/lib/scubacloud/parseSummary";
import { CANNOT_CONFIRM, CANNOT_CONFIRM_EN, CLUB_PHONE } from "./copy";
import { priceLines } from "./facts";
import { siteAnswer, SITE_UNKNOWN, SITE_UNKNOWN_EN } from "./siteAnswer";
import { detailAnswer } from "./details";
import { EN_ACTIVITY_LABEL } from "./englishCopy";
import { expandEnglishQuery } from "./englishQuery";
import type { ChatLocale } from "./locale";
import { suites, centralParkStays, extraPrivateStays, diverStays } from "@/lib/lodgingSite";
import { answerCourseDates, courseDateQuestion } from "./courseCalendar";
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

function parseDate(text: string, now: Date, locale: ChatLocale = "he"): { date: string | null; dateInPast: boolean } {
  const today = dateInTimeZone(now, JERUSALEM_TZ);
  if (/היום/.test(text) || (locale === "en" && /\btoday\b/.test(text))) return { date: today, dateInPast: false };
  if (/מחרתיים/.test(text) || (locale === "en" && /\bday after tomorrow\b/.test(text))) return { date: addDays(today, 2), dateInPast: false };
  if (/מחר/.test(text) || (locale === "en" && /\btomorrow\b/.test(text))) return { date: addDays(today, 1), dateInPast: false };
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

function parseActivity(text: string, locale: ChatLocale = "he"): ActivityKey | null {
  if (hasWord(text, "היכרות") || hasWord(text, "הכרות")) return "intro";
  if (hasWord(text, "רענון")) return "refresher";
  if (hasWord(text, "מודרכת") || hasWord(text, "מודרכות") || hasWord(text, "מודרך") || hasWord(text, "מודרכים")) return "guided";
  if (locale === "en") {
    if (/\bintro(?:ductory)?\s+dives?\b|\bdiscover scuba\b|\btry dive\b/.test(text)) return "intro";
    if (/\brefresher\s+dives?\b|\brefresh(?:er)?\s+dive\b/.test(text)) return "refresher";
    if (/\bguided\s+dives?\b/.test(text)) return "guided";
  }
  return null;
}

export function parseIntent(raw: string, now: Date, locale: ChatLocale = "he"): Intent {
  const text = norm(raw);
  const activity = parseActivity(text, locale);
  const { date, dateInPast } = parseDate(text, now, locale);
  const wantsPrice = /כמה|מחיר|עולה|עלות/.test(text) || (locale === "en" && /\b(?:how much|price|cost|costs)\b/.test(text));
  const availWords = /יש|פנוי|מקום|זמינ|אפשר|נשאר|פתוח/.test(text) || (locale === "en" && /\b(?:is there|are there|available|availability|space|free|open)\b/.test(text));
  const wantsAvailability = Boolean(activity) && !dateInPast && (Boolean(date) || availWords) && !(wantsPrice && !availWords);
  return {
    activity,
    date,
    dateInPast,
    wantsAvailability: wantsAvailability || (Boolean(activity) && Boolean(date) && !wantsPrice && !dateInPast),
    wantsPrice,
    greeting: /^(היי|הי|שלום|אהלן|בוקר טוב|ערב טוב|מה נשמע)\b/.test(text) || (locale === "en" && /^(hi|hello|hey|good morning|good evening)\b/.test(text)),
    phone: /(?:\+972|0)[\d\-\s]{8,}/.test(text),
    where: /איפה|כתובת|מיקום|מגיעים/.test(text) || (locale === "en" && /\b(?:where|address|location|find you)\b/.test(text)),
    lodging: /לינה|ללון|מלון|צימר|סוויטה/.test(text) || (locale === "en" && /\b(?:lodging|accommodation|suite|hotel|stay)\b/.test(text)),
    attraction: /ג['׳]?יפ|אטרקצי|טיול|שייט|אופנוע/.test(text) || (locale === "en" && /\b(?:jeep|attraction|tour|cruise|jet ski)\b/.test(text)),
  };
}

/**
 * Ready-question banners: "מתי יש צלילת היכרות / צלילות מודרכות / צלילת רענון?".
 * Answered with the public availability for today, tomorrow and the day after.
 */
export function threeDayActivity(history: ChatTurn[], locale: ChatLocale = "he"): ActivityKey | null {
  const last = [...history].reverse().find(turn => turn.role === "user");
  if (!last) return null;
  const text = norm(last.content);
  const asksWhen = /^מתי\s/.test(text) || (locale === "en" && /^when\b/.test(text));
  if (!asksWhen) return null;
  const intent = parseIntent(text, new Date(), locale);
  if (!intent.activity || intent.date || intent.wantsPrice) return null;
  return intent.activity;
}

function prettyDate(iso: string, now: Date, locale: ChatLocale = "he"): string {
  const today = dateInTimeZone(now, JERUSALEM_TZ);
  const [, month, day] = iso.split("-");
  const short = locale === "en" ? `${Number(day)}.${Number(month)}` : ltr(`${Number(day)}.${Number(month)}`);
  if (iso === today) return locale === "en" ? `today (${short})` : `היום (${short})`;
  if (iso === addDays(today, 1)) return locale === "en" ? `tomorrow (${short})` : `מחר (${short})`;
  return short;
}

function formatTimes(times: OpenTime[], locale: ChatLocale = "he"): string {
  return times
    .map(slot => {
      const time = locale === "en" ? slot.time : ltr(slot.time);
      if (slot.free == null) return time;
      if (locale === "en") return slot.free === 1 ? `${time} (1 place left)` : `${time} (${slot.free} places left)`;
      if (slot.free === 1) return `${time} (נותר מקום אחד)`;
      return `${time} (נותרו ${slot.free} מקומות)`;
    })
    .join(", ");
}

function priceSentence(activity: ActivityKey, locale: ChatLocale = "he"): string {
  const lines = priceLines(activity, locale);
  if (!lines.length) return "";
  return ` ${lines.join(". ")}.`;
}

function activityLabel(activity: ActivityKey, locale: ChatLocale): string {
  return locale === "en" ? EN_ACTIVITY_LABEL[activity] : PUBLIC_ACTIVITIES[activity].label;
}

export function formatAvailability(result: AvailabilityResult, now: Date, locale: ChatLocale = "he"): string {
  if (!result.ok) return locale === "en" ? CANNOT_CONFIRM_EN : CANNOT_CONFIRM;
  const label = activityLabel(result.activity, locale);
  const when = prettyDate(result.date, now, locale);
  const prices = priceSentence(result.activity, locale);
  if (locale === "en") {
    if (result.allPassed) {
      return `The open times for the ${label} ${when} have already started, and there is no later time in the system. You can check another day, or call ${CLUB_PHONE}.${prices}`;
    }
    if (!result.times.length || result.soldOut) {
      return `There is currently no free place for the ${label} ${when} in the booking system. You can check another date, or call ${CLUB_PHONE}.${prices}`;
    }
    const places = result.times.length === 1 ? "There is space" : "There are places";
    return `${places} for the ${label} ${when}, at ${formatTimes(result.times, locale)}.${prices} Would you like me to check another time or date?`;
  }
  if (result.allPassed) {
    return `השעות הפנויות ל${label} ${when} כבר התחילו, ואין שעה מאוחרת יותר במערכת. אפשר לבדוק יום אחר, או להתקשר ל-${CLUB_PHONE}.${prices}`;
  }
  if (!result.times.length || result.soldOut) {
    return `ל${label} ${when} אין כרגע מקום פנוי במערכת ההזמנות. אפשר לבדוק תאריך אחר, או להתקשר ל-${CLUB_PHONE}.${prices}`;
  }
  const places = result.times.length === 1 ? "יש מקום" : "יש מקומות";
  return `${places} ל${label} ${when}, בשעה ${formatTimes(result.times)}.${prices} רוצים שאבדוק שעה או תאריך אחר?`;
}

export function asksAvailability(history: ChatTurn[], now: Date = new Date(), locale: ChatLocale = "he"): boolean {
  const intent = resolve(history, now, locale);
  return intent.wantsAvailability && Boolean(intent.activity && intent.date && !intent.dateInPast);
}

function resolve(history: ChatTurn[], now: Date, locale: ChatLocale = "he"): Intent & { text: string } {
  const users = history.filter(turn => turn.role === "user").slice(-4);
  const text = norm(users.at(-1)?.content ?? "");
  const current = parseIntent(text, now, locale);
  let activity = current.activity;
  let date = current.date;
  let dateInPast = current.dateInPast;
  const shortFollowUp = text.length > 0 && text.length <= 40 && !current.wantsPrice && !current.where && !current.lodging && !current.attraction;
  if (shortFollowUp) {
    for (let i = users.length - 2; i >= 0; i -= 1) {
      const prev = parseIntent(users[i].content, now, locale);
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

function threeDayLine(result: AvailabilityResult, locale: ChatLocale = "he"): string {
  if (locale === "en") {
    if (!result.ok) return "I could not confirm availability right now";
    if (result.allPassed) return "The open times have already started";
    if (!result.times.length || result.soldOut) return "There is currently no free place";
    return formatTimes(result.times, locale);
  }
  if (!result.ok) return "לא הצלחתי לאשר זמינות כרגע";
  if (result.allPassed) return "השעות הפנויות כבר התחילו";
  if (!result.times.length || result.soldOut) return "אין כרגע מקום פנוי";
  return formatTimes(result.times);
}

export async function answerThreeDays(
  activity: ActivityKey,
  lookup: AvailabilityLookup,
  now: Date = new Date(),
  locale: ChatLocale = "he",
): Promise<string> {
  const today = dateInTimeZone(now, JERUSALEM_TZ);
  const dates = [today, addDays(today, 1), addDays(today, 2)];
  const names = locale === "en" ? ["Today", "Tomorrow", "The day after tomorrow"] : ["היום", "מחר", "מחרתיים"];
  const results = await Promise.all(
    dates.map(async date => {
      try {
        return await lookup(activity, date, now);
      } catch {
        return { ok: false } as AvailabilityResult;
      }
    }),
  );
  if (results.every(result => !result.ok)) return locale === "en" ? CANNOT_CONFIRM_EN : CANNOT_CONFIRM;
  const label = activityLabel(activity, locale);
  const lines = results.map((result, i) => {
    const [, month, day] = dates[i].split("-");
    const short = locale === "en" ? `${Number(day)}.${Number(month)}` : ltr(`${Number(day)}.${Number(month)}`);
    return `${names[i]} (${short}): ${threeDayLine(result, locale)}`;
  });
  if (locale === "en") return `${label[0].toUpperCase()}${label.slice(1)}, the next three days:\n${lines.join("\n")}`;
  return `${label}, שלושת הימים הקרובים:\n${lines.join("\n")}`;
}

function lodgingOverview(locale: ChatLocale = "he"): string {
  const stays = [...suites(), ...centralParkStays(), ...extraPrivateStays(), ...diverStays()];
  const lines = stays.map(s => "• " + s.name.replace(/\s+/g, " ").trim() + (s.guests ? " (" + s.guests + ")" : "") + (s.priceLines.length ? ": " + s.priceLines.map((p: { label: string; value: string }) => p.label + " ⁦" + p.value + "⁩").join(", ") : ""));
  if (locale === "en") {
    return "The lodging page on the site lists these stay options:\n" + lines.join("\n") + "\nDetails and booking: https://www.0542444505.com/lodging";
  }
  return "בעמוד הלינה באתר יש את אפשרויות הלינה האלה:\n" + lines.join("\n") + "\nפרטים והזמנה: https://www.0542444505.com/lodging";
}

export async function answerWelcome(
  history: ChatTurn[],
  lookup: AvailabilityLookup,
  now: Date = new Date(),
  locale: ChatLocale = "he",
): Promise<string> {
  const threeDays = threeDayActivity(history, locale);
  if (threeDays) return answerThreeDays(threeDays, lookup, now, locale);
  // Course and specialty dates come from the club course calendar on deepsiam.co.il.
  const courseQuestion = courseDateQuestion(history, locale);
  if (courseQuestion) return answerCourseDates(courseQuestion, now, locale);
  const intent = resolve(history, now, locale);
  const lookupText = locale === "en" ? expandEnglishQuery(intent.text) : intent.text;
  if ((/^(?:כן|לא)(?:\s|$)/.test(intent.text) || (locale === "en" && /^(?:yes|no)\b/.test(intent.text))) && intent.text.length <= 30) {
    return locale === "en"
      ? "How can I help? You can ask me about dives, courses, equipment, attractions and lodging in Eilat."
      : "במה אוכל לעזור? אפשר לשאול אותי על צלילות, קורסים, ציוד, אטרקציות ולינה באילת.";
  }
  if (!intent.text) {
    return locale === "en"
      ? "Write what I can help with: an introductory dive, a guided dive or a refresher dive."
      : "כתבו לי במה אוכל לעזור: צלילת היכרות, צלילה מודרכת או צלילת רענון.";
  }
  const earlyDetail = detailAnswer(lookupText, locale);
  if (earlyDetail && !intent.date && !(intent.wantsAvailability && /יש מקום|פנוי|זמינ|available|space/.test(intent.text))) return earlyDetail.text;
  if (intent.dateInPast && intent.activity) {
    return locale === "en" ? "That date has already passed. Which day should I check for space?" : "התאריך הזה כבר עבר. לאיזה יום לבדוק מקום?";
  }
  if (!intent.activity && intent.date && (/יש|פנוי|מקום|זמינ/.test(intent.text) || (locale === "en" && /\b(?:available|space|free)\b/.test(intent.text)))) {
    return locale === "en"
      ? "Which activity should I check for space: an introductory dive, a guided dive or a refresher dive?"
      : "לאיזו פעילות לבדוק מקום: צלילת היכרות, צלילה מודרכת או צלילת רענון?";
  }
  if (intent.wantsAvailability && intent.activity && !intent.date) {
    return locale === "en"
      ? `I can check space for the ${activityLabel(intent.activity, locale)}. Which date?`
      : `אשמח לבדוק מקום ל${PUBLIC_ACTIVITIES[intent.activity].label}. לאיזה תאריך?`;
  }
  if (intent.wantsAvailability && intent.activity && intent.date) {
    try {
      return formatAvailability(await lookup(intent.activity, intent.date, now), now, locale);
    } catch {
      return locale === "en" ? CANNOT_CONFIRM_EN : CANNOT_CONFIRM;
    }
  }
  if (intent.wantsPrice && intent.activity) {
    const lines = priceLines(intent.activity, locale);
    if (!lines.length) {
      return locale === "en"
        ? `I do not have an updated price for the ${activityLabel(intent.activity, locale)}. You can call ${CLUB_PHONE}.`
        : `אין לי מחיר מעודכן ל${PUBLIC_ACTIVITIES[intent.activity].label}. אפשר להתקשר ל-${CLUB_PHONE}.`;
    }
    return locale === "en"
      ? `${lines.join(". ")}. These are the regular catalog prices on the site. Would you like me to check if there is space?`
      : `${lines.join(". ")}. המחירים הם המחירים הרגילים מהקטלוג באתר. רוצים שאבדוק אם יש מקום?`;
  }
  // Detail questions are answered from the site content,
  // even when they contain a word like "אפשר".
  if (intent.where) {
    return locale === "en"
      ? `The club is on Coral Beach, Turquoise Alley 2, Eilat. To coordinate: ${CLUB_PHONE}.`
      : `המועדון נמצא בחוף אלמוג, סמטת טורקיז 2, אילת. לתיאום: ${CLUB_PHONE}.`;
  }
  // Free-form questions: look the answer up in the 054 site content before the generic replies.
  // Detail questions (number of dives, duration, prerequisites, what's included) quote the matching site page.
  const detail = detailAnswer(lookupText, locale);
  const fromSite = detail?.text ?? siteAnswer(lookupText, locale);

  if (intent.lodging && (!fromSite || /^זה מה שמצאתי באתר/.test(fromSite) || /^This is what I found on the site/.test(fromSite) || /054-2444505/.test(fromSite))) {
    return lodgingOverview(locale);
  }
  if (intent.lodging) {
    return fromSite ?? (locale === "en"
      ? `Lodging in Eilat is listed on the lodging page: suites for couples and families, and diver lodging. For availability of a specific unit it is better to call ${CLUB_PHONE}, so I do not guess.`
      : `לינה באילת מופיעה בעמוד הלינה באתר: סוויטות לזוגות ולמשפחות, ולינה לצוללים. לזמינות של יחידה מסוימת עדיף להתקשר ל-${CLUB_PHONE}, כדי שלא אנחש.`);
  }
  if (intent.attraction) {
    return fromSite ?? (locale === "en"
      ? "Attractions such as jeep tours, cruises and water sports are in the attractions catalog on the site. I check course and specialty dates in the course calendar on deepsiam.co.il, and I check live availability for introductory dives, guided dives and refresher dives."
      : `אטרקציות כמו טיולי ג'יפים, שייט וספורט ימי נמצאות בקטלוג האטרקציות באתר. מועדים של קורסים והתמחויות אני בודק ביומן הקורסים באתר deepsiam.co.il, וזמינות בזמן אמת אני בודק לצלילת היכרות, צלילה מודרכת וצלילת רענון.`);
  }
  if (intent.phone) {
    return locale === "en"
      ? `Thank you. The details stay only in this conversation and it is not saved, so it is also worth calling ${CLUB_PHONE} so we can coordinate.`
      : `תודה. הפרטים נשארים רק בשיחה הזו והיא לא נשמרת, אז כדאי גם להתקשר ל-${CLUB_PHONE} כדי שנתאם.`;
  }
  if (intent.greeting || /עזרה|מה אפשר|מי את/.test(intent.text) || (locale === "en" && /\b(?:help|what can|who are you)\b/.test(intent.text))) {
    return locale === "en"
      ? `I'm Itzik. You can ask me whether there is space for an introductory dive, a guided dive or a refresher, and also about prices. The club phone is ${CLUB_PHONE}.`
      : `אני איציק. אפשר לשאול אותי אם יש מקום לצלילת היכרות, צלילה מודרכת או רענון, וגם על מחירים. הטלפון של המועדון: ${CLUB_PHONE}.`;
  }
  if (fromSite) return fromSite;
  if (intent.activity) {
    return locale === "en"
      ? `For the ${activityLabel(intent.activity, locale)} I can check space by date, or tell you the catalog price. What would you like?`
      : `ל${PUBLIC_ACTIVITIES[intent.activity].label} אני יכול לבדוק מקום לפי תאריך, או לספר את המחיר מהקטלוג. מה מתאים?`;
  }
  return locale === "en" ? SITE_UNKNOWN_EN : SITE_UNKNOWN;
}
