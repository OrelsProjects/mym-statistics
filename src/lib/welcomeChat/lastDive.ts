/**
 * Last-dive check for guided dives and certified courses.
 * Beginner tracks (כוכב 1, כוכב 1+2, צלילת היכרות) are exempt.
 * Product URLs come from the public Deep Siam catalog on the 054 site.
 */
import { PRODUCTS } from "@/app/(content)/deepsiam/catalog";
import { dateInTimeZone, JERUSALEM_TZ } from "@/lib/scubacloud/parseSummary";
import { asksIfBot } from "./ownerStyle";

type ChatTurn = { role: "user" | "assistant"; content: string };

const SITE = "https://www.0542444505.com";
const L = "א-ת";

const norm = (text: string) =>
  text.toLowerCase().replace(/['"`׳״’‘”“]/g, "").replace(/[־–—]/g, "-").replace(/\s+/g, " ").trim();

function catalogUrl(id: string): string {
  const product = PRODUCTS.find(p => p.id === id);
  if (!product?.path) throw new Error("missing refresher product " + id);
  return SITE + product.path;
}

/** Public 054 product pages for the three recreational refresher tracks. */
export const REFRESHER_URLS = {
  basic: catalogUrl("801"),
  private: catalogUrl("802"),
  extended: catalogUrl("803"),
  category: SITE + "/deepsiam/scuba-diving/diving-with-instructor/refresh-dives",
} as const;

export const LAST_DIVE_QUESTION = "מתי הייתה הצלילה האחרונה?";

const HE_NUM: Record<string, number> = {
  חצי: 0.5,
  אחד: 1,
  אחת: 1,
  שני: 2,
  שתי: 2,
  שנתיים: 2,
  שלוש: 3,
  שלושה: 3,
  ארבע: 4,
  ארבעה: 4,
  חמש: 5,
  חמישה: 5,
  שש: 6,
  שישה: 6,
  שבע: 7,
  שבעה: 7,
  שמונה: 8,
  תשע: 9,
  תעה: 9,
  עשר: 10,
  עשרה: 10,
};

const BEGINNER_12 = /כוכב\s*(?:1\s*\+\s*2|1\+2|אחד ושתי(?:י)?ם|אחד ושניים)/;
const BEGINNER_1 = /כוכב\s*(?:1|אחד|ראשון)(?!\s*\+)/;
const INTRO = /היכרות|הכרות/;
const GUIDED = /מודרכ/;
const STAR_2_PLUS = /כוכב\s*(?:2|3|4|שני|שלישי|רביעי)|(?:שני|שלושה|2|3)\s*כוכבים/;
const SPECIALTY =
  /התמחו|דייב\s*מאסטר|קורס מתקדם|עוזר מדריך|קורס מדריכים|נייטרוקס|ניטרוקס|קורס ניווט|התמחות ניווט|קורס עומק|קורס הצלה|צולל הצלה|סקוטר|סיידמאונט|חליפה יבשה|מערכת סגורה|קורס טכני|סריקה וחילוץ|קורס צלילת לילה|התמחות לילה/;
const COURSE_WORD = /קורס|התמחו/;
const WHERE_WE_DIVE =
  /לאן צולל|איפה צולל|באיזה אתר|איזה אתר|אתר הצלילה|which dive site|where do (?:we|you) dive|where we dive/i;
const LAST_DIVE_TALK = /צללתי|צללנו|צלילה האחרונה|הצלילה האחרונה|לא צללתי|לא צללנו|בלי צלילה|מאז הצלילה/;
const OTHER_TOPIC = /לינה|ללון|מלון|צימר|סוויטה|ג['׳]?יפ|אטרקצי|שייט|אופנוע|שנורקל|תצפית כוכבים|ציוד צלילה|ביטוח/;

function hasWord(text: string, body: string): boolean {
  return new RegExp(`(?<![${L}])[והבלכמש]{0,3}(?:${body})(?![${L}])`).test(text);
}

/** כוכב 1, כוכב 1+2 and intro dives never trigger the last-dive question. */
export function isExemptDiveInquiry(raw: string): boolean {
  const text = norm(raw);
  if (INTRO.test(text) && !GUIDED.test(text) && !STAR_2_PLUS.test(text) && !SPECIALTY.test(text)) return true;
  if (BEGINNER_12.test(text) && !STAR_2_PLUS.test(text) && !GUIDED.test(text)) return true;
  if (BEGINNER_1.test(text) && !BEGINNER_12.test(text) && !STAR_2_PLUS.test(text) && !GUIDED.test(text) && !SPECIALTY.test(text)) {
    return true;
  }
  return false;
}

/** Guided dive or a certified course / specialty that is not a beginner track. */
export function isCertifiedDiveInquiry(raw: string): boolean {
  const text = norm(raw);
  if (!text || isExemptDiveInquiry(text)) return false;
  if (/רענון/.test(text) && !GUIDED.test(text) && !STAR_2_PLUS.test(text) && !SPECIALTY.test(text) && !COURSE_WORD.test(text)) {
    return false;
  }
  if (GUIDED.test(text)) return true;
  if (WHERE_WE_DIVE.test(text)) return true;
  if (STAR_2_PLUS.test(text)) return true;
  if (SPECIALTY.test(text)) return true;
  if (/advanced|specialty|divemaster|rescue diver/i.test(text)) return true;
  if (COURSE_WORD.test(text) && /מתקדם|advanced|specialty|rescue|nitrox|divemaster/i.test(text)) return true;
  return false;
}

function parseNumberToken(token: string): number | null {
  if (/^\d+(?:[.,]\d+)?$/.test(token)) return Number(token.replace(",", "."));
  return HE_NUM[token] ?? null;
}

function monthsFromAmount(amount: number, unit: "day" | "week" | "month" | "year"): number {
  if (unit === "day") return amount / 30;
  if (unit === "week") return amount / 4.345;
  if (unit === "month") return amount;
  return amount * 12;
}

function isoFromParts(day: number, month: number, year: number): string | null {
  if (month < 1 || month > 12 || day < 1 || day > 31) return null;
  const iso = `${year}-${String(month).padStart(2, "0")}-${String(day).padStart(2, "0")}`;
  const check = new Date(`${iso}T00:00:00Z`);
  if (check.getUTCFullYear() !== year || check.getUTCMonth() + 1 !== month || check.getUTCDate() !== day) return null;
  return iso;
}

function monthsBetween(fromIso: string, toIso: string): number {
  const [fy, fm, fd] = fromIso.split("-").map(Number);
  const [ty, tm, td] = toIso.split("-").map(Number);
  let months = (ty - fy) * 12 + (tm - fm) + (td - fd) / 30;
  return months;
}

export type LastDiveGap = { months: number; vagueOverHalfYear: boolean };

/** Read a last-dive gap from one visitor message. Null when the message does not say when they dived. */
export function parseLastDiveGap(raw: string, now: Date): LastDiveGap | null {
  const text = norm(raw);
  if (!text) return null;
  const today = dateInTimeZone(now, JERUSALEM_TZ);

  if (/יותר מחצי שנה|מעל חצי שנה|יותר מ-?6 חודשים|מעל 6 חודשים/.test(text)) {
    return { months: 7, vagueOverHalfYear: true };
  }
  if (/(?:לא צללתי|לא צללנו|בלי צלילה).{0,12}(?:אף פעם|מעולם)|מעולם לא צלל/.test(text)) {
    return { months: 120, vagueOverHalfYear: false };
  }
  if (/מזמן|הרבה זמן|שנים רבות/.test(text) && (LAST_DIVE_TALK.test(text) || /רענון/.test(text) || text.length <= 40)) {
    return { months: 24, vagueOverHalfYear: true };
  }

  if (hasWord(text, "אתמול") && (LAST_DIVE_TALK.test(text) || text.length <= 24)) return { months: 0, vagueOverHalfYear: false };
  if (/השבוע|החודש/.test(text) && LAST_DIVE_TALK.test(text)) return { months: 0.5, vagueOverHalfYear: false };

  if (/חודשיים/.test(text) && (LAST_DIVE_TALK.test(text) || /לפני|עברו|חלפו/.test(text) || text.length <= 30)) {
    return { months: 2, vagueOverHalfYear: false };
  }
  if (/שבועיים/.test(text) && (LAST_DIVE_TALK.test(text) || /לפני/.test(text) || text.length <= 30)) {
    return { months: monthsFromAmount(2, "week"), vagueOverHalfYear: false };
  }
  if (/שנתיים וחצי/.test(text)) return { months: 30, vagueOverHalfYear: false };
  if (/שנתיים/.test(text) && (LAST_DIVE_TALK.test(text) || /לפני|עברו|לא צלל/.test(text) || text.length <= 30)) {
    return { months: 24, vagueOverHalfYear: false };
  }
  if (/שנה וחצי/.test(text)) return { months: 18, vagueOverHalfYear: false };
  if (/חצי שנה/.test(text) && (LAST_DIVE_TALK.test(text) || /לפני|עברו|חלפו|אחרי/.test(text) || text.length <= 30)) {
    return { months: 6, vagueOverHalfYear: false };
  }
  if (/(?:לפני|עברו|חלפו)\s*שנה(?!\s*וחצי)/.test(text) && !/שנתיים|חצי שנה/.test(text)) {
    return { months: 12, vagueOverHalfYear: false };
  }
  if (/(?:לפני|עברו|חלפו)\s*חודש(?!יים|ים)/.test(text)) return { months: 1, vagueOverHalfYear: false };
  if (/(?:לפני|עברו|חלפו)\s*שבוע(?!יים|ות)/.test(text)) return { months: monthsFromAmount(1, "week"), vagueOverHalfYear: false };

  const unitMatch = text.match(
    /(?:לפני|עברו|חלפו|לא צללתי(?: כבר)?|לא צללנו(?: כבר)?|בלי צלילה(?: כבר)?)\s*(?:כ-?|בערך\s*)?(\d+(?:[.,]\d+)?|חצי|אחד|אחת|שני|שתי|שלוש|שלושה|ארבע|ארבעה|חמש|חמישה|שש|שישה|שבע|שבעה|שמונה|תשע|תעה|עשר|עשרה)\s*(ימים|יום|שבועות|שבוע|חודשים|חודש|שנים|שנה)/,
  );
  if (unitMatch) {
    const amount = parseNumberToken(unitMatch[1]);
    const unitWord = unitMatch[2];
    if (amount != null) {
      const unit = /יום/.test(unitWord) ? "day" : /שבוע/.test(unitWord) ? "week" : /חודש/.test(unitWord) ? "month" : "year";
      return { months: monthsFromAmount(amount, unit), vagueOverHalfYear: false };
    }
  }

  // Short follow-up after the chat asked: "3 חודשים", "שנה", "לפני שנה".
  const bare = text.match(
    /^(?:לפני\s*)?(\d+(?:[.,]\d+)?|חצי|אחד|אחת|שני|שתי|שלוש|שלושה|ארבע|ארבעה|חמש|חמישה|שש|שישה|שבע|שבעה|שמונה|תשע|תעה|עשר|עשרה)\s*(ימים|יום|שבועות|שבוע|חודשים|חודש|שנים|שנה)(?:\s*וחצי)?$/,
  );
  if (bare) {
    const amount = parseNumberToken(bare[1]);
    if (amount != null) {
      const unit = /יום/.test(bare[2]) ? "day" : /שבוע/.test(bare[2]) ? "week" : /חודש/.test(bare[2]) ? "month" : "year";
      const extra = /וחצי$/.test(text) ? (unit === "year" ? 6 : unit === "month" ? 0.5 : 0) : 0;
      return { months: monthsFromAmount(amount, unit) + extra, vagueOverHalfYear: false };
    }
  }
  if (/^(?:לפני\s*)?(?:שנה|חודש|שבוע)$/.test(text)) {
    if (/שנה/.test(text)) return { months: 12, vagueOverHalfYear: false };
    if (/חודש/.test(text)) return { months: 1, vagueOverHalfYear: false };
    return { months: monthsFromAmount(1, "week"), vagueOverHalfYear: false };
  }

  const numeric = text.match(/(?<!\d)(\d{1,2})[./-](\d{1,2})(?:[./-](\d{2,4}))?(?!\d)/);
  if (numeric && (LAST_DIVE_TALK.test(text) || /לפני|בתאריך|ב-/.test(text) || text.length <= 24)) {
    const day = Number(numeric[1]);
    const month = Number(numeric[2]);
    let year = numeric[3] ? Number(numeric[3]) : Number(today.slice(0, 4));
    if (year < 100) year += 2000;
    let iso = isoFromParts(day, month, year);
    if (iso && !numeric[3] && iso > today) iso = isoFromParts(day, month, year - 1);
    if (iso) return { months: Math.max(0, monthsBetween(iso, today)), vagueOverHalfYear: false };
  }

  return null;
}

function lastDiveFromHistory(history: ChatTurn[], now: Date): LastDiveGap | null {
  const users = history.filter(turn => turn.role === "user");
  for (let i = users.length - 1; i >= 0; i -= 1) {
    const gap = parseLastDiveGap(users[i].content, now);
    if (gap) return gap;
  }
  return null;
}

function conversationIsCertified(history: ChatTurn[], now: Date): boolean {
  const users = history.filter(turn => turn.role === "user");
  if (!users.length) return false;
  const last = users.at(-1)!.content;
  if (asksIfBot(last) || OTHER_TOPIC.test(norm(last))) return false;
  if (isExemptDiveInquiry(last) && !isCertifiedDiveInquiry(last)) return false;
  if (isCertifiedDiveInquiry(last)) return true;
  const askedLastDive = [...history].reverse().find(turn => turn.role === "assistant")?.content.includes("הצלילה האחרונה") ?? false;
  // Follow-up answering the last-dive question, after a certified inquiry.
  const answering = parseLastDiveGap(last, now) != null || LAST_DIVE_TALK.test(norm(last)) || askedLastDive;
  if (!answering) return false;
  for (let i = users.length - 2; i >= 0; i -= 1) {
    if (isExemptDiveInquiry(users[i].content) && !isCertifiedDiveInquiry(users[i].content)) return false;
    if (isCertifiedDiveInquiry(users[i].content)) return true;
  }
  return false;
}

function refresherUrlFor(gap: LastDiveGap): string {
  if (gap.vagueOverHalfYear) return REFRESHER_URLS.category;
  if (gap.months > 60) return REFRESHER_URLS.extended;
  if (gap.months > 36) return REFRESHER_URLS.private;
  return REFRESHER_URLS.basic;
}

function refresherReply(gap: LastDiveGap): string {
  const url = refresherUrlFor(gap);
  const track =
    gap.months > 60 && !gap.vagueOverHalfYear
      ? "לפי הזמן שעבר מתאים יום רענון מורחב."
      : gap.months > 36 && !gap.vagueOverHalfYear
        ? "לפי הזמן שעבר מתאים רענון פרטי."
        : gap.vagueOverHalfYear
          ? "בעמוד יש את מסלולי הרענון לפי הזמן שעבר מהצלילה האחרונה."
          : "לפי הזמן שעבר מתאים רענון בסיסי.";
  return (
    "לפי חוק הצלילה הספורטיבית בישראל, אם עברה יותר מחצי שנה מהצלילה האחרונה צריך צלילת רענון לפני הצלילה או הקורס. " +
    track +
    "\n" +
    url
  );
}

/**
 * Deterministic last-dive handling.
 * Returns a reply when the chat must ask, or when a refresher is required.
 * Null means the regular flow continues (including when the last dive was 6 months ago or less).
 */
export function lastDiveAnswer(history: ChatTurn[], now: Date = new Date()): string | null {
  if (!conversationIsCertified(history, now)) return null;
  const gap = lastDiveFromHistory(history, now);
  if (!gap) return LAST_DIVE_QUESTION;
  if (gap.months > 6) return refresherReply(gap);
  return null;
}

/**
 * After a recent last-dive answer, continue the earlier guided-dive or course inquiry
 * instead of treating "לפני 3 חודשים" as a new unknown question.
 */
export function resumeAfterRecentLastDive(history: ChatTurn[], now: Date = new Date()): ChatTurn[] {
  const users = history.filter(turn => turn.role === "user");
  const last = users.at(-1)?.content ?? "";
  const gap = parseLastDiveGap(last, now);
  if (!gap || gap.months > 6) return history;
  if (isCertifiedDiveInquiry(last) || isExemptDiveInquiry(last)) return history;
  if (!conversationIsCertified(history, now)) return history;
  let prior = "";
  for (let i = users.length - 2; i >= 0; i -= 1) {
    if (isCertifiedDiveInquiry(users[i].content)) {
      prior = users[i].content;
      break;
    }
  }
  if (!prior) return history;
  const next = history.map(turn => ({ ...turn }));
  for (let i = next.length - 1; i >= 0; i -= 1) {
    if (next[i].role === "user") {
      next[i] = { ...next[i], content: prior };
      break;
    }
  }
  return next;
}

const CALENDAR = SITE + "/deepsiam/calendar";
const PHONE = "054-2444505";
const STAR_2 = /כוכב\s*(?:2|שני)(?!\s*\+)/;

function catalogProduct(id: string) {
  return PRODUCTS.find(p => p.id === id) ?? null;
}

function money(price: string | null | undefined): string {
  return (price ?? "").replace(/\.00$/, "").trim();
}

function catalogContinueReply(id: string, fallbackLabel: string): string {
  const product = catalogProduct(id);
  if (!product?.path) {
    return `${fallbackLabel}: אין לי כרגע פרטים מעודכנים מהקטלוג. המועדים ביומן: ${CALENDAR}. אפשר גם להתקשר ל-${PHONE}.`;
  }
  const price = money(product.price);
  const bits = [product.short?.replace(/\s+/g, " ").trim() || product.name.trim()];
  if (price) bits.push(`מחיר: ${price}.`);
  bits.push(SITE + product.path);
  return bits.join(" ");
}

function certifiedInquiryText(history: ChatTurn[]): string {
  const users = history.filter(turn => turn.role === "user");
  for (let i = users.length - 1; i >= 0; i -= 1) {
    if (isCertifiedDiveInquiry(users[i].content)) return users[i].content;
  }
  return "";
}

/**
 * After a recent last dive, continue with the course or guided dive the visitor asked about.
 * Never describe a different course.
 */
export function continueAfterRecentLastDive(history: ChatTurn[], now: Date = new Date()): string | null {
  if (!conversationIsCertified(history, now)) return null;
  const gap = lastDiveFromHistory(history, now);
  if (!gap || gap.months > 6) return null;
  const last = [...history].reverse().find(turn => turn.role === "user")?.content ?? "";
  // Keep logistics answers (arrival, what to bring) on the approved-facts path.
  if (/להגיע|מגיעים|להביא|מביאים|נרשמ|להירשם|דלפק|תעוד|הסמכה|ביטוח/.test(norm(last))) return null;
  const lastIsFollowUp = Boolean(parseLastDiveGap(last, now)) && !isCertifiedDiveInquiry(last);
  const lastIsGenericInquiry = isCertifiedDiveInquiry(last) && !/כמה|מחיר|עולה|מתי|יש מקום|פנוי/.test(norm(last));
  if (!lastIsFollowUp && !lastIsGenericInquiry) return null;
  const inquiry = certifiedInquiryText(history);
  if (!inquiry) return null;
  const text = norm(inquiry);
  if (STAR_2.test(text)) return catalogContinueReply("0d5d7e13", "קורס כוכב 2");
  if (/מודרכ/.test(text)) return catalogContinueReply("804", "צלילה מודרכת");
  return null;
}

/** Prompt text for the model, with the same catalog URLs as the rule handler. */
export function lastDivePrompt(): string {
  return [
    "כל פנייה על צלילה מודרכת או על קורס צלילה שאינו כוכב 1 ואינו כוכב 1+2: אם עדיין לא ידוע מתי הייתה הצלילה האחרונה, שאל תמיד: מתי הייתה הצלילה האחרונה?",
    "אל תשאל את השאלה הזו על כוכב 1, על כוכב 1+2 ועל צלילת היכרות.",
    "אם המבקר כבר ציין מתי צלל בשיחה, אל תשאל שוב.",
    "אם הצלילה האחרונה הייתה לפני יותר מחצי שנה, הסבר בקצרה שלפי חוק הצלילה הספורטיבית בישראל נדרשת צלילת רענון לפני הצלילה או הקורס, ושלח את קישור עמוד הרענון המתאים:",
    `עד 3 שנים: ${REFRESHER_URLS.basic}`,
    `בין 3 ל-5 שנים: ${REFRESHER_URLS.private}`,
    `מעל 5 שנים: ${REFRESHER_URLS.extended}`,
    `כל המסלולים: ${REFRESHER_URLS.category}`,
    "אם עברו 6 חודשים או פחות מהצלילה האחרונה, המשך כרגיל ואל תבקש רענון.",
  ].join(" ");
}
