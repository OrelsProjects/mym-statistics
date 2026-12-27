/**
 * English and Russian welcome-chat answers for /en/deepsiam and /ru/deepsiam.
 * Hebrew replies stay on the existing rule engine. This module never returns Hebrew.
 */
import { PRODUCTS, discountPriceOf, fmtDiscountPrice } from "@/app/(content)/deepsiam/catalog";
import { enCopy } from "@/app/(content)/deepsiam/en/copy";
import { ruCopy } from "@/app/(content)/deepsiam/ru/copy";
import { dateInTimeZone, JERUSALEM_TZ } from "@/lib/scubacloud/parseSummary";
import { chatCopy, hasHebrew, type ChatLocale } from "./locale";
import { PRICE_IDS } from "./facts";
import {
  lookupPublicAvailability,
  type ActivityKey,
  type AvailabilityResult,
  type OpenTime,
} from "./publicAvailability";
import type { ChatTurn } from "./reply";
import { COURSES_FOR_BOOKING, upcomingCourses, type CourseOccurrence } from "./courseCalendar";

const PHONE = "054-2444505";
const BY_ID = new Map(PRODUCTS.map(p => [p.id, p]));

type Loc = Exclude<ChatLocale, "he">;

const ACTIVITY_LABEL: Record<Loc, Record<ActivityKey, string>> = {
  en: { intro: "introductory dive", guided: "guided dive", refresher: "refresher dive" },
  ru: { intro: "пробное погружение", guided: "погружение с гидом", refresher: "освежающее погружение" },
};

const COURSE_LABEL: Record<Loc, Record<string, string>> = {
  en: {
    deep: "Deep specialty", nav: "Navigation specialty", buoyancy: "Buoyancy specialty", wreck: "Wreck specialty",
    night: "Night specialty", rescue: "Rescue Diver course", scooter: "Scooter specialty", sidemount: "Sidemount specialty",
    search: "Search and Recovery specialty", drysuit: "Dry Suit course", nitrox: "Nitrox course", dm: "Divemaster course",
    ai: "Assistant Instructor course", ow12: "1+2 Open Water course", ow1: "1-star Open Water course", ow2: "2-star course",
    idc: "Instructor course", ccr: "Closed-circuit course", tech: "Technical diving course",
  },
  ru: {
    deep: "специализация Deep", nav: "специализация Navigation", buoyancy: "специализация Buoyancy", wreck: "специализация Wreck",
    night: "специализация Night", rescue: "курс Rescue Diver", scooter: "специализация Scooter", sidemount: "специализация Sidemount",
    search: "специализация Search and Recovery", drysuit: "курс Dry Suit", nitrox: "курс Nitrox", dm: "курс Divemaster",
    ai: "курс Assistant Instructor", ow12: "курс Open Water 1+2", ow1: "курс Open Water 1 звезда", ow2: "курс 2 звезды",
    idc: "курс инструктора", ccr: "курс закрытого цикла", tech: "курс технического дайвинга",
  },
};

const COURSE_ASK: Record<string, RegExp> = {
  deep: /deep|עומק|глубин/i,
  nav: /navigat|ניווט|навигац/i,
  buoyancy: /buoyan|איזון|плавучест/i,
  wreck: /wreck|טרופ|טבוע|затонув/i,
  night: /night|לילה|ночн/i,
  rescue: /rescue|הצלה|спасен/i,
  scooter: /scooter|סקוטר|скутер/i,
  sidemount: /sidemount|סייד|сайдмаунт/i,
  search: /search and recovery|סריקה|поиск/i,
  drysuit: /dry.?suit|חליפה יבשה|сух(ой|ого) костюм/i,
  nitrox: /nitrox|נייטרוקס|найтрокс/i,
  dm: /divemaster|dive master|דייבמאסטר|дайвмастер/i,
  ai: /assistant instructor|עוזר מדריך|ассистент инструктор/i,
  ow12: /1\s*\+\s*2|open water 1\+2/i,
  ow1: /open water|1-star|כוכב 1|открыт(ой|ая) вод/i,
  ow2: /2-star|advanced|כוכב 2|продвинут/i,
  idc: /instructor course|קורס מדריכים|курс инструктор/i,
  ccr: /ccr|rebreather|מערכת סגורה|ребризер/i,
  tech: /technical|טכני|техническ/i,
};

function addDays(iso: string, days: number): string {
  const [year, month, day] = iso.split("-").map(Number);
  return new Date(Date.UTC(year, month - 1, day + days)).toISOString().slice(0, 10);
}

function weekdayIndex(now: Date): number {
  const name = new Intl.DateTimeFormat("en-US", { timeZone: JERUSALEM_TZ, weekday: "short" }).format(now);
  return ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"].indexOf(name);
}

function parseDate(text: string, now: Date, locale: Loc): { date: string | null; dateInPast: boolean } {
  const today = dateInTimeZone(now, JERUSALEM_TZ);
  const t = text.toLowerCase();
  if (locale === "en") {
    if (/\btoday\b/.test(t)) return { date: today, dateInPast: false };
    if (/\bday after tomorrow\b/.test(t)) return { date: addDays(today, 2), dateInPast: false };
    if (/\btomorrow\b/.test(t)) return { date: addDays(today, 1), dateInPast: false };
  } else {
    if (/сегодня/.test(t)) return { date: today, dateInPast: false };
    if (/послезавтра/.test(t)) return { date: addDays(today, 2), dateInPast: false };
    if (/завтра/.test(t)) return { date: addDays(today, 1), dateInPast: false };
  }
  const weekdays = locale === "en"
    ? ["sunday", "monday", "tuesday", "wednesday", "thursday", "friday", "saturday"]
    : ["воскресенье", "понедельник", "вторник", "среда", "четверг", "пятница", "суббота"];
  const weekday = weekdays.findIndex(name => t.includes(name));
  if (weekday >= 0) {
    const current = weekdayIndex(now);
    const ahead = (weekday - current + 7) % 7;
    return { date: addDays(today, ahead), dateInPast: false };
  }
  const numeric = t.match(/(?<!\d)(\d{1,2})[./-](\d{1,2})(?:[./-](\d{2,4}))?(?!\d)/);
  if (!numeric) return { date: null, dateInPast: false };
  const day = Number(numeric[1]);
  const month = Number(numeric[2]);
  let year = numeric[3] ? Number(numeric[3]) : Number(today.slice(0, 4));
  if (year < 100) year += 2000;
  if (month < 1 || month > 12 || day < 1 || day > 31) return { date: null, dateInPast: false };
  const iso = `${year}-${String(month).padStart(2, "0")}-${String(day).padStart(2, "0")}`;
  return { date: iso, dateInPast: iso < today };
}

function parseActivity(text: string): ActivityKey | null {
  const t = text.toLowerCase();
  if (/intro|discover scuba|try dive|first dive|пробн|ознакомительн|первый раз|впервые/.test(t)) return "intro";
  if (/refresh|refresher|освежающ|рефреш|давно не ныря/.test(t)) return "refresher";
  if (/guided|with (a |an )?instructor|с гидом|с инструктор|сопровожд/.test(t)) return "guided";
  return null;
}

function money(price: string): string {
  return price.replace(/\.00$/, "");
}

function priceLines(activity: ActivityKey, locale: Loc): string[] {
  return PRICE_IDS[activity].map(id => {
    const product = BY_ID.get(id);
    if (!product?.price) return null;
    const copy = locale === "en" ? enCopy(product.path) : ruCopy(product.path);
    const name = copy?.name || copy?.h1 || product.name;
    const discount = discountPriceOf(product.price, product.id);
    const extra = discount != null
      ? locale === "en"
        ? ` (discount eligible ${fmtDiscountPrice(discount)})`
        : ` (доступна скидка ${fmtDiscountPrice(discount)})`
      : "";
    return `${name}: ${money(product.price)}${extra}`;
  }).filter((line): line is string => Boolean(line));
}

function formatTimes(times: OpenTime[], locale: Loc): string {
  return times.map(slot => {
    if (slot.free == null) return slot.time;
    if (locale === "en") return slot.free === 1 ? `${slot.time} (1 place left)` : `${slot.time} (${slot.free} places left)`;
    return slot.free === 1 ? `${slot.time} (осталось 1 место)` : `${slot.time} (осталось мест: ${slot.free})`;
  }).join(", ");
}

function prettyDate(iso: string, now: Date, locale: Loc): string {
  const today = dateInTimeZone(now, JERUSALEM_TZ);
  const short = `${Number(iso.slice(8))}.${Number(iso.slice(5, 7))}`;
  if (iso === today) return locale === "en" ? `today (${short})` : `сегодня (${short})`;
  if (iso === addDays(today, 1)) return locale === "en" ? `tomorrow (${short})` : `завтра (${short})`;
  return short;
}

function formatAvailability(result: AvailabilityResult, now: Date, locale: Loc): string {
  const copy = chatCopy(locale);
  if (!result.ok) return copy.cannotConfirm;
  const label = ACTIVITY_LABEL[locale][result.activity];
  const when = prettyDate(result.date, now, locale);
  const prices = priceLines(result.activity, locale);
  const priceText = prices.length ? ` ${prices.join(". ")}.` : "";
  if (result.allPassed) {
    return locale === "en"
      ? `The open times for a ${label} ${when} have already started, and there is no later slot in the system. You can check another day, or call ${PHONE}.${priceText}`
      : `Свободные слоты на ${label} ${when} уже начались, более позднего времени в системе нет. Можно проверить другой день или позвонить ${PHONE}.${priceText}`;
  }
  if (!result.times.length || result.soldOut) {
    return locale === "en"
      ? `There is currently no free place for a ${label} ${when} in the booking system. You can check another date, or call ${PHONE}.${priceText}`
      : `Сейчас нет свободных мест на ${label} ${when} в системе бронирования. Можно проверить другую дату или позвонить ${PHONE}.${priceText}`;
  }
  return locale === "en"
    ? `There is space for a ${label} ${when}, at ${formatTimes(result.times, locale)}.${priceText} Would you like me to check another time or date?`
    : `Есть места на ${label} ${when}, в ${formatTimes(result.times, locale)}.${priceText} Проверить другое время или дату?`;
}

function threeDayQuestion(text: string, locale: Loc): ActivityKey | null {
  const t = text.toLowerCase().trim();
  const asksWhen = locale === "en" ? /^(when|what time|which day)/.test(t) || /\bwhen\b/.test(t) : /когда|во сколько/.test(t);
  if (!asksWhen) return null;
  return parseActivity(t);
}

async function answerThreeDays(activity: ActivityKey, now: Date, locale: Loc): Promise<string> {
  const today = dateInTimeZone(now, JERUSALEM_TZ);
  const dates = [today, addDays(today, 1), addDays(today, 2)];
  const names = locale === "en" ? ["Today", "Tomorrow", "The day after tomorrow"] : ["Сегодня", "Завтра", "Послезавтра"];
  const results = await Promise.all(dates.map(async date => {
    try {
      return await lookupPublicAvailability(activity, date, now);
    } catch {
      return { ok: false } as AvailabilityResult;
    }
  }));
  if (results.every(result => !result.ok)) return chatCopy(locale).cannotConfirm;
  const lines = results.map((result, i) => {
    const short = `${Number(dates[i].slice(8))}.${Number(dates[i].slice(5, 7))}`;
    let line: string;
    if (!result.ok) line = locale === "en" ? "could not confirm availability" : "не удалось подтвердить наличие мест";
    else if (result.allPassed) line = locale === "en" ? "the open times have already started" : "свободные слоты уже начались";
    else if (!result.times.length || result.soldOut) line = locale === "en" ? "no free place right now" : "свободных мест сейчас нет";
    else line = formatTimes(result.times, locale);
    return `${names[i]} (${short}): ${line}`;
  });
  const label = ACTIVITY_LABEL[locale][activity];
  return locale === "en"
    ? `${label[0].toUpperCase()}${label.slice(1)}, next three days:\n${lines.join("\n")}`
    : `${label[0].toUpperCase()}${label.slice(1)}, ближайшие три дня:\n${lines.join("\n")}`;
}

function catalogAnswer(text: string, locale: Loc): string | null {
  const t = text.toLowerCase();
  const copyOf = locale === "en" ? enCopy : ruCopy;
  let best: { score: number; path: string } | null = null;
  for (const product of PRODUCTS) {
    const copy = copyOf(product.path);
    if (!copy) continue;
    const hay = `${copy.name} ${copy.h1} ${copy.short ?? ""} ${copy.seoTitle}`.toLowerCase();
    const words = t.split(/[^a-zа-яё0-9+]+/i).filter(w => w.length >= 4);
    const score = words.reduce((n, w) => n + (hay.includes(w) ? 1 : 0), 0);
    if (score >= 2 && (!best || score > best.score)) best = { score, path: product.path };
  }
  if (!best) return null;
  const copy = copyOf(best.path)!;
  const product = PRODUCTS.find(p => p.path === best!.path);
  const price = product?.price ? (locale === "en" ? ` Price: ${product.price}.` : ` Цена: ${product.price}.`) : "";
  const body = copy.short || copy.metaDescription;
  return locale === "en"
    ? `${copy.h1}: ${body}${price} For dates, call ${PHONE}.`
    : `${copy.h1}: ${body}${price} По датам звоните ${PHONE}.`;
}

function courseQuestion(text: string, locale: Loc): { courses: string[]; overview: boolean } | null {
  const t = text.toLowerCase();
  const asksWhen = locale === "en" ? /when|date|schedule|calendar|next/.test(t) : /когда|дата|расписан|календар|ближайш/.test(t);
  if (!asksWhen) return null;
  const courses = Object.entries(COURSE_ASK).filter(([, re]) => re.test(t)).map(([key]) => key);
  const overview = locale === "en"
    ? /course calendar|which courses|upcoming courses|upcoming specialt/.test(t)
    : /календар(ь|е) курс|какие курсы|ближайшие курсы|ближайшие специализац/.test(t);
  if (overview) return { courses: [], overview: true };
  if (courses.length) return { courses, overview: false };
  if ((locale === "en" ? /course|specialt/.test(t) : /курс|специализац/.test(t)) && !parseActivity(t)) {
    return { courses: [], overview: true };
  }
  return null;
}

function rangeText(o: CourseOccurrence, locale: Loc): string {
  const start = `${Number(o.start.slice(8))}.${Number(o.start.slice(5, 7))}.${o.start.slice(0, 4)}`;
  const end = `${Number(o.end.slice(8))}.${Number(o.end.slice(5, 7))}.${o.end.slice(0, 4)}`;
  let s = o.start === o.end ? start : `${start} – ${end}`;
  if (o.full) s += locale === "en" ? " (marked full)" : " (в календаре отмечен как полный)";
  if (o.english) s += locale === "en" ? " (in English)" : " (на английском)";
  return s;
}

async function answerCourses(q: { courses: string[]; overview: boolean }, now: Date, locale: Loc): Promise<string> {
  const all = await upcomingCourses(now);
  if (!all) {
    return locale === "en"
      ? `I could not read the course calendar on deepsiam.co.il just now, and I will not guess dates. Please call ${PHONE}.`
      : `Сейчас не удалось прочитать календарь курсов на deepsiam.co.il, и я не буду гадать даты. Позвоните ${PHONE}.`;
  }
  if (q.overview) {
    const next = new Map<string, CourseOccurrence>();
    for (const o of all) if (!next.has(o.course)) next.set(o.course, o);
    if (!next.size) {
      return locale === "en"
        ? `The course calendar currently shows no upcoming dates. For details: ${PHONE}.`
        : `В календаре курсов сейчас нет ближайших дат. Подробности: ${PHONE}.`;
    }
    const lines = Array.from(next.values()).sort((a, b) => a.start.localeCompare(b.start))
      .map(o => `• ${COURSE_LABEL[locale][o.course] ?? o.course}: ${rangeText(o, locale)}`);
    return locale === "en"
      ? `Upcoming dates from the Deep Siam course calendar:\n${lines.join("\n")}\nDetails and booking: ${PHONE}.`
      : `Ближайшие даты по календарю курсов Deep Siam:\n${lines.join("\n")}\nПодробности и запись: ${PHONE}.`;
  }
  const parts: string[] = [];
  for (const key of q.courses) {
    const label = COURSE_LABEL[locale][key] ?? key;
    const list = all.filter(o => o.course === key).slice(0, 3);
    if (!list.length) {
      parts.push(locale === "en"
        ? `The course calendar currently shows no upcoming date for the ${label}. For the next date, call ${PHONE}.`
        : `В календаре курсов сейчас нет ближайшей даты для «${label}». О следующей дате можно узнать по телефону ${PHONE}.`);
      continue;
    }
    parts.push(locale === "en"
      ? `Upcoming dates for the ${label}:\n${list.map(o => `• ${rangeText(o, locale)}`).join("\n")}`
      : `Ближайшие даты: ${label}:\n${list.map(o => `• ${rangeText(o, locale)}`).join("\n")}`);
  }
  return parts.join("\n") + `\n${locale === "en" ? "Details and booking" : "Подробности и запись"}: ${PHONE}.`;
}

function bookingUrl(path: string): string | null {
  const product = PRODUCTS.find(p => p.path === path);
  if (!product?.source) return null;
  const url = product.source.includes("?") ? `${product.source}&execute=addToCart` : `${product.source}?execute=addToCart`;
  return url.replace("https://deepsiam.co.il/he/", "https://deepsiam.co.il/en/");
}

export async function answerLocalizedWelcome(
  history: ChatTurn[],
  locale: Loc,
  now: Date = new Date(),
): Promise<string> {
  const last = [...history].reverse().find(t => t.role === "user")?.content.trim() ?? "";
  const copy = chatCopy(locale);
  if (!last) {
    return locale === "en"
      ? "Tell me how I can help: an introductory dive, a guided dive, or a refresher."
      : "Напишите, чем помочь: пробное погружение, погружение с гидом или освежающее погружение.";
  }
  const three = threeDayQuestion(last, locale);
  if (three) return answerThreeDays(three, now, locale);

  const courses = courseQuestion(last, locale);
  if (courses) return answerCourses(courses, now, locale);

  const activity = parseActivity(last);
  const { date, dateInPast } = parseDate(last, now, locale);
  const wantsPrice = locale === "en" ? /how much|price|cost/.test(last.toLowerCase()) : /сколько|цена|стоимость|почём|почем/.test(last.toLowerCase());
  const wantsAvail = locale === "en"
    ? /available|availability|space|place|free|book|is there/.test(last.toLowerCase())
    : /есть ли|свободн|мест|запис|можно ли/.test(last.toLowerCase());
  const greeting = locale === "en"
    ? /^(hi|hello|hey|good morning|good evening)\b/i.test(last)
    : /^(привет|здравствуй|добрый день|добрый вечер|доброе утро)\b/i.test(last);
  const where = locale === "en" ? /where|address|location|find you/.test(last.toLowerCase()) : /где|адрес|как добраться|найти/.test(last.toLowerCase());
  const lodging = locale === "en" ? /lodging|stay|apartment|suite|hotel|accommodation/.test(last.toLowerCase()) : /проживан|квартир|сьют|отел|ночлег|жиль/.test(last.toLowerCase());
  const insurance = locale === "en" ? /insur/.test(last.toLowerCase()) : /страхов/.test(last.toLowerCase());

  if (dateInPast && activity) {
    return locale === "en" ? "That date has already passed. Which day should I check?" : "Эта дата уже прошла. На какой день проверить места?";
  }
  if (activity && wantsAvail && !date) {
    return locale === "en"
      ? `I can check space for a ${ACTIVITY_LABEL[locale][activity]}. Which date?`
      : `Могу проверить места на ${ACTIVITY_LABEL[locale][activity]}. На какую дату?`;
  }
  if (activity && date && (wantsAvail || !wantsPrice)) {
    try {
      return formatAvailability(await lookupPublicAvailability(activity, date, now), now, locale);
    } catch {
      return copy.cannotConfirm;
    }
  }
  if (activity && wantsPrice) {
    const lines = priceLines(activity, locale);
    if (!lines.length) {
      return locale === "en"
        ? `I do not have an updated price for a ${ACTIVITY_LABEL[locale][activity]}. Please call ${PHONE}.`
        : `У меня нет актуальной цены на ${ACTIVITY_LABEL[locale][activity]}. Позвоните ${PHONE}.`;
    }
    return locale === "en"
      ? `${lines.join(". ")}. These are the regular catalog prices. Would you like me to check availability?`
      : `${lines.join(". ")}. Это обычные цены из каталога. Проверить наличие мест?`;
  }
  if (where) {
    return locale === "en"
      ? `The club is on Coral Beach, Turquoise Alley 2, Eilat. To arrange a visit: ${PHONE}.`
      : `Клуб находится на Коралловом пляже, переулок Turquoise 2, Эйлат. Для записи: ${PHONE}.`;
  }
  if (insurance) {
    return locale === "en"
      ? `Deep Siam sells diving insurance: 2-day cover, 5-day cover, 425-day international annual cover, and upgrades from a short policy. Details: https://www.0542444505.com/en/deepsiam/insurance or ${PHONE}.`
      : `Deep Siam оформляет страховку для дайвинга: на 2 дня, на 5 дней, международную годовую на 425 дней и продление короткого полиса. Подробности: https://www.0542444505.com/ru/deepsiam/insurance или ${PHONE}.`;
  }
  if (lodging) {
    return locale === "en"
      ? `Dive-and-stay options are listed at https://www.0542444505.com/en/deepsiam/promotions and https://www.0542444505.com/lodging. For a specific unit, call ${PHONE}.`
      : `Варианты проживания с дайвингом: https://www.0542444505.com/ru/deepsiam/promotions и https://www.0542444505.com/lodging. По конкретной квартире звоните ${PHONE}.`;
  }
  if (greeting || (locale === "en" ? /help|what can|who are you/.test(last.toLowerCase()) : /помощ|что можно|кто ты|кто вы/.test(last.toLowerCase()))) {
    return locale === "en"
      ? `I'm Itzik. You can ask whether there is space for an introductory dive, a guided dive, or a refresher, and about prices. Club phone: ${PHONE}.`
      : `Я Ицик. Можно спросить, есть ли места на пробное погружение, погружение с гидом или освежающее погружение, а также про цены. Телефон клуба: ${PHONE}.`;
  }
  const fromCatalog = catalogAnswer(last, locale);
  if (fromCatalog) return fromCatalog;
  if (activity) {
    return locale === "en"
      ? `For a ${ACTIVITY_LABEL[locale][activity]} I can check space by date, or tell you the catalog price. What would you like?`
      : `По ${ACTIVITY_LABEL[locale][activity]} могу проверить места на дату или назвать цену из каталога. Что удобнее?`;
  }
  return locale === "en"
    ? `I could not find that in the site information, and I will not guess. You can ask about dives, courses, equipment, insurance, or lodging in Eilat, or call ${PHONE}.`
    : `Этого я не нашёл в материалах сайта и не буду гадать. Можно спросить про погружения, курсы, снаряжение, страховку или проживание в Эйлате, либо позвонить ${PHONE}.`;
}

export function localizeCheckoutLinks(reply: string): string {
  return reply.replace(/https:\/\/deepsiam\.co\.il\/he\//g, "https://deepsiam.co.il/en/");
}

export function ensureLocalizedReply(reply: string, locale: Loc): string {
  const cleaned = localizeCheckoutLinks(reply);
  if (!hasHebrew(cleaned)) return cleaned;
  return chatCopy(locale).fallback;
}

export function localizedBookQuestion(locale: Loc): string {
  return locale === "en" ? "Would you like to book?" : "Хотите забронировать?";
}

export function withLocalizedBookingOffer(reply: string, history: ChatTurn[], locale: Loc): string {
  const question = localizedBookQuestion(locale);
  if (!reply || reply.includes(question) || /https?:\/\//.test(reply)) return reply;
  const last = [...history].reverse().find(t => t.role === "user")?.content ?? "";
  const activity = parseActivity(last);
  if (!activity) return reply;
  return `${reply}\n${question}`;
}

export function localizedBookingFollowUp(history: ChatTurn[], locale: Loc): string | null {
  const last = history.at(-1);
  const prev = history.at(-2);
  if (!last || last.role !== "user" || !prev || prev.role !== "assistant") return null;
  if (!prev.content.includes(localizedBookQuestion(locale))) return null;
  const yes = locale === "en" ? /^(yes|ok|okay|sure|please|book)\b/i : /^(да|конечно|давайте|бронир|запиш)/i;
  if (!yes.test(last.content.trim())) return null;
  const earlier = [...history].reverse().find(t => t.role === "user" && t !== last)?.content ?? last.content;
  const activity = parseActivity(earlier) ?? parseActivity(prev.content);
  const path = activity === "intro"
    ? "/deepsiam/scuba-diving/diving-with-instructor/Introductory/short-intro"
    : activity === "guided"
      ? "/deepsiam/scuba-diving/diving-with-instructor/guided/guided-dive"
      : activity === "refresher"
        ? "/deepsiam/scuba-diving/diving-with-instructor/refresh-dives/refresh-dive"
        : null;
  const url = path ? bookingUrl(path) : null;
  if (!url) {
    return locale === "en"
      ? `Happy to help. Please call ${PHONE} to book.`
      : `С удовольствием. Чтобы записаться, позвоните ${PHONE}.`;
  }
  return locale === "en"
    ? `Happy to help. You can book here:\n${url}`
    : `С удовольствием. Записаться можно здесь:\n${url}`;
}

// Keep COURSES_FOR_BOOKING referenced so course keys stay aligned with the Hebrew calendar map.
void COURSES_FOR_BOOKING;
