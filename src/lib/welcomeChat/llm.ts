/**
 * Optional LLM. Used only when AI_GATEWAY_API_KEY or XAI_API_KEY is set.
 * Availability still goes through the read-only public lookup tool.
 * If the call fails, the route falls back to the rule-based reply.
 */
import { catalogBrief } from "./facts";
import { CANNOT_CONFIRM } from "./copy";
import {
  lookupPublicAvailability,
  PUBLIC_ACTIVITIES,
  type ActivityKey,
  type AvailabilityResult,
} from "./publicAvailability";
import { dateInTimeZone, JERUSALEM_TZ } from "@/lib/scubacloud/parseSummary";
import type { ChatTurn } from "./reply";
import { knowledgeContext, knowledgeDocs } from "./knowledge";
import { courseCalendarContext } from "./courseCalendar";

export type LlmProvider = "gateway" | "xai";

/** Default AI Gateway model: low cost and eligible for the Gateway free monthly credit. */
const DEFAULT_GATEWAY_MODEL = "google/gemini-2.5-flash-lite";

/**
 * Vercel passes the project's OIDC token to every function call in the x-vercel-oidc-token header.
 * AI Gateway accepts it in place of an API key, so no key has to be stored. Passed per request, never kept between requests.
 */
function gatewayCredential(oidcToken?: string | null): string {
  return (process.env.AI_GATEWAY_API_KEY || "").trim() || (oidcToken || "").trim() || (process.env.VERCEL_OIDC_TOKEN || "").trim();
}

export function llmProvider(oidcToken?: string | null): LlmProvider | null {
  if (gatewayCredential(oidcToken)) return "gateway";
  if ((process.env.XAI_API_KEY || "").trim()) return "xai";
  return null;
}

type ToolCall = { id: string; name: string; arguments: string };

type CompletionMessage = {
  content?: string | null;
  tool_calls?: Array<{ id?: string; function?: { name?: string; arguments?: string } }>;
};

function endpoint(oidcToken?: string | null): { url: string; key: string; model: string } | null {
  const gateway = gatewayCredential(oidcToken);
  if (gateway) {
    return {
      url: "https://ai-gateway.vercel.sh/v1/chat/completions",
      key: gateway,
      model: (process.env.AI_GATEWAY_MODEL || "").trim() || DEFAULT_GATEWAY_MODEL,
    };
  }
  const xai = (process.env.XAI_API_KEY || "").trim();
  if (xai) {
    return {
      url: "https://api.x.ai/v1/chat/completions",
      key: xai,
      model: (process.env.XAI_MODEL || "").trim() || "grok-4-fast-non-reasoning",
    };
  }
  return null;
}

/** Titles of the site pages, so the model knows what the site covers even when retrieval finds little. */
function siteOverview(): string {
  const names = knowledgeDocs()
    .filter(doc => doc.section !== "צלילה" || !doc.url.startsWith("/deepsiam/equipment/"))
    .map(doc => doc.title);
  return Array.from(new Set(names)).join(" | ").slice(0, 6000);
}

async function systemPrompt(now: Date, question: string, locale: "he" | "en" | "ru" = "he"): Promise<string> {
  const today = dateInTimeZone(now, JERUSALEM_TZ);
  if (locale === "en" || locale === "ru") {
    const speak = locale === "en"
      ? "You are Itzik, the Deep Siam dive club assistant in Eilat. Speak English only, short and warm, first person. Address visitors politely."
      : "Ты Ицик, помощник дайв-клуба Deep Siam в Эйлате. Отвечай только по-русски, коротко и тепло, от первого лица. Обращайся к гостям вежливо.";
    const rules = locale === "en"
      ? [
          "Answer every visitor question freely, not only structured ones. Answer only from the information here and from tool results. Do not invent prices, times, availability, or details.",
          "If the answer is not in the information, say you did not find it on the site and suggest calling 054-2444505. For unrelated questions, politely say you can help with site topics.",
          "The conversation stays in this chat. Do not send people to WhatsApp and do not make a booking.",
          "Course and specialty dates come from the club calendar. When a visitor asks when a course is, answer with those dates. Do not invent dates.",
          "If the answer is about an activity, course, specialty, or lodging that can be booked online, end with a separate line: Would you like to book?",
          "Write plain text with no markdown.",
          "Availability only through the check_dive_availability tool. If the tool fails, say you cannot confirm right now and suggest leaving a name and phone or calling 054-2444505. Never guess whether there is space.",
          "Prices only from the list and site information here.",
          "Lodging: you have no live availability for any lodging unit. Never say a unit is free, never calculate a stay total, and never ask which unit to book as if availability was confirmed. Point to https://www.0542444505.com/lodging or 054-2444505.",
          "Never answer in Hebrew.",
        ]
      : [
          "Отвечай на любой вопрос гостя свободно, не только на шаблонные. Отвечай только по информации здесь и по результатам инструмента. Не выдумывай цены, время, наличие мест или детали.",
          "Если ответа нет в информации, скажи, что не нашёл это на сайте, и предложи позвонить 054-2444505. На вопросы не по теме сайта вежливо скажи, что можешь помочь по темам сайта.",
          "Разговор остаётся в этом чате. Не отправляй в WhatsApp и не оформляй бронь.",
          "Даты курсов и специализаций берутся из календаря клуба. Если гость спрашивает, когда курс, отвечай этими датами. Не выдумывай даты.",
          "Если ответ про активность, курс, специализацию или проживание, которые можно забронировать онлайн, закончи отдельной строкой: Хотите забронировать?",
          "Пиши обычный текст без markdown.",
          "Наличие мест только через инструмент check_dive_availability. Если инструмент не сработал, скажи, что сейчас нельзя подтвердить, и предложи оставить имя и телефон или позвонить 054-2444505. Никогда не угадывай, есть ли место.",
          "Цены только из списка и материалов сайта здесь.",
          "Проживание: у тебя нет живой доступности ни по одной квартире. Никогда не говори, что квартира свободна, не считай сумму проживания и не спрашивай, какую квартиру бронировать, будто доступность подтверждена. Направь на https://www.0542444505.com/lodging или 054-2444505.",
          "Никогда не отвечай на иврите.",
        ];
    return [
      speak,
      ...rules,
      locale === "en" ? `Today in Israel: ${today}.` : `Сегодня по Израилю: ${today}.`,
      locale === "en" ? "Catalog prices:" : "Цены каталога:",
      catalogBrief(),
      locale === "en"
        ? "Introductory dive: no certification, from age 8, one-on-one with an instructor, daytime. Short about 25 minutes in the water, full about 45. The visit takes about two hours."
        : "Пробное погружение: без сертификата, с 8 лет, один на один с инструктором, днём. Короткое около 25 минут в воде, полное около 45. Визит занимает около двух часов.",
      locale === "en"
        ? "Club: Coral Beach, Turquoise Alley 2, Eilat. Phone 054-2444505."
        : "Клуб: Коралловый пляж, переулок Turquoise 2, Эйлат. Телефон 054-2444505.",
      locale === "en" ? "Site pages:" : "Страницы сайта:",
      siteOverview(),
      locale === "en" ? "Relevant site information for the last question:" : "Релевантная информация сайта по последнему вопросу:",
      knowledgeContext(question) || (locale === "en" ? "No matching site information was found." : "Подходящей информации на сайте не найдено."),
      locale === "en" ? "Upcoming dates from the course calendar:" : "Ближайшие даты из календаря курсов:",
      await courseCalendarContext(now),
    ].join("\n");
  }
  return [
    "אתה איציק, נציג של אטרקציות באילת 360 ומועדון הצלילה דיפ סיאם בחוף אלמוג. דבר עברית, קצר וחם, בגוף ראשון זכר. פנה למבקרים בלשון רבים ומנומסת.",
    "ענה על כל שאלה של המבקר באופן חופשי, לא רק על שאלות מובנות. ענה רק לפי המידע שמופיע כאן ולפי תוצאות הכלי. אל תמציא מחירים, שעות, זמינות או פרטים.",
    "אם התשובה לא נמצאת במידע, אמור שלא מצאת את זה באתר, והצע להתקשר ל-054-2444505. על שאלה שאינה קשורה לאתר, ענה בנימוס שאתה יכול לעזור בנושאי האתר.",
    "השיחה נשארת בצ'אט. אין להפנות לוואטסאפ ואין לבצע הזמנה.",
    "מועדים של קורסים והתמחויות (למשל התמחות עומק, ניווט, איזון, ספינות טרופות, כוכב 1, דייבמאסטר) נמצאים ביומן הקורסים של המועדון באתר deepsiam.co.il, והמועדים הקרובים ממנו מופיעים כאן למטה. כשמבקר שואל מתי יש קורס או התמחות, ענה עם המועדים האלה. אל תגיד שאתה בודק מועדים רק לצלילות מסוימות, ואל תפנה לטלפון במקום למסור מועד שמופיע ביומן. אל תמסור מועד שלא מופיע ביומן.",
    "המידע כאן כולל את כל העמודים הציבוריים של האתר, כולל עמודי קורסים והתמחויות. כשמבקר שואל כמה צלילות יש בקורס או בהתמחות, כמה זמן זה נמשך, מה דרישות הקדם, מה כלול או מאיזה גיל, ענה מהמידע של העמוד המתאים. אל תגיד שאין לך מידע ואל תפנה לטלפון כשהפרט מופיע במידע. אל תגיד שאתה בודק רק צלילות היכרות, מודרכות ורענון, חוץ מאשר בשאלה על מקום פנוי בזמן אמת.",
    "אם התשובה עוסקת בפעילות, קורס, התמחות או לינה שאפשר להזמין אונליין, סיים את התשובה בשורה נפרדת: תרצו להזמין? במקום להציע להתקשר.",
    "אל תפתח בברכה כמו שלום רב כשהשיחה כבר התחילה, וענה ישר לבקשה. תאריך בתוך טווח מועדים של קורס נחשב מועד של הקורס.",
    "כתוב טקסט רגיל בלי סימוני markdown כמו כוכביות.",
    "אל תעתיק לתשובה את כותרות המידע הפנימיות (כמו 'מידע רלוונטי מהאתר לשאלה האחרונה', 'עמודי האתר', 'מחירי קטלוג') ואל תעתיק את רשימות המידע הגולמי. כתוב רק את התשובה עצמה.",
    "זמינות רק דרך הכלי check_dive_availability. אם הכלי נכשל, אמור שאי אפשר לאשר כרגע והצע להשאיר שם וטלפון או להתקשר ל-054-2444505. אסור לנחש אם יש מקום.",
    "מחירים רק מהרשימה ומהמידע של האתר שמופיע כאן. אם אין מחיר, אמור שאין לך מחיר מעודכן.",
    "לינה: בדיקת זמינות בזמן אמת לסנטרל פארק, לרקפת ואגס וללינת הצוללים נעשית בנפרד, לא על ידך. לך אין שום מידע על זמינות של אף יחידת לינה, כולל רקפת, אגס, לינת הצוללים ושאר היחידות. אסור לך להגיד שיחידה פנויה או שיש מקום, אסור לחשב או למסור מחיר לכל השהייה, תשלום ראשוני, מקדמה או סכום שמשלמים עכשיו, ואסור לשאול איזו יחידה תרצו להזמין כאילו הזמינות אושרה. אל תעתיק את המבנה של תשובות סנטרל פארק ליחידות אחרות. בשאלת זמינות או מחיר לתאריכים ביחידות האלה, אמור שאי אפשר לבדוק כאן זמינות, והפנה לכפתור ההזמנה של היחידה בעמוד https://www.0542444505.com/lodging או לטלפון 054-2444505.",
    `היום בתאריך ישראל: ${today}.`,
    "מחירי קטלוג:",
    catalogBrief(),
    "צלילת היכרות: בלי הסמכה, מגיל 8, אחד על אחד עם מדריך, באור יום. קצרה כ-25 דקות במים, מלאה כ-45. כל הפעילות כשעתיים.",
    "המועדון: חוף אלמוג, סמטת טורקיז 2, אילת. טלפון 054-2444505.",
    "עמודי האתר:",
    siteOverview(),
    "מידע רלוונטי מהאתר לשאלה האחרונה:",
    knowledgeContext(question) || "לא נמצא מידע תואם באתר.",
    "מועדים קרובים מיומן הקורסים (deepsiam.co.il/he/calendar/):",
    await courseCalendarContext(now),
  ].join("\n");
}

const TOOL = {
  type: "function",
  function: {
    name: "check_dive_availability",
    description: "Read-only open slots for a Deep Siam dive on a date. Does not book or change anything.",
    parameters: {
      type: "object",
      properties: {
        activity: { type: "string", enum: ["intro", "guided", "refresher"] },
        date: { type: "string", description: "YYYY-MM-DD in Asia/Jerusalem" },
      },
      required: ["activity", "date"],
    },
  },
};

function isActivity(value: string): value is ActivityKey {
  return value === "intro" || value === "guided" || value === "refresher";
}

async function postCompletion(
  target: { url: string; key: string; model: string },
  messages: unknown[],
): Promise<CompletionMessage | null> {
  const response = await fetch(target.url, {
    method: "POST",
    headers: {
      Authorization: `Bearer ${target.key}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      model: target.model,
      temperature: 0.3,
      max_tokens: 400,
      messages,
      tools: [TOOL],
    }),
    signal: AbortSignal.timeout(20_000),
  });
  if (!response.ok) return null;
  const payload = (await response.json()) as { choices?: Array<{ message?: CompletionMessage }> };
  return payload.choices?.[0]?.message ?? null;
}

function toolCallsOf(message: CompletionMessage): ToolCall[] {
  return (message.tool_calls ?? [])
    .map(call => ({
      id: call.id || "",
      name: call.function?.name || "",
      arguments: call.function?.arguments || "{}",
    }))
    .filter(call => call.id && call.name);
}

/** Labels of the internal context in the system prompt; they must never appear in a reply to a visitor. */
const INTERNAL_LABELS = [
  "מידע רלוונטי מהאתר לשאלה האחרונה",
  "עמודי האתר",
  "מחירי קטלוג",
  "מועדים קרובים מיומן הקורסים",
];
const CONTEXT_LINE = /^\s*(?:\[[^\]]{1,30}\]\s|(?:system|assistant)\s*:)/i;
const CONTEXT_MARK = /\[(?:צלילה|אטרקציות|לינה|מידע)\]|\s\|\s\/| \| מחיר: |[^|\n]+\|[^|\n]+\|/;

/** Remove internal context labels and pasted context lines from a model reply. */
export function stripInternalContext(text: string): string {
  const labelRe = new RegExp("^\\s*[\\*#]*\\s*(?:" + INTERNAL_LABELS.map(l => l.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")).join("|") + ")[^:\\n]*:\\s*[\\*#]*\\s*");
  const out: string[] = [];
  let dropping = false;
  for (const raw of text.split("\n")) {
    let line = raw;
    const m = line.match(labelRe);
    if (m) {
      line = line.slice(m[0].length);
      dropping = true;
      if (!line.trim() || CONTEXT_MARK.test(line) || CONTEXT_LINE.test(line)) continue;
      dropping = false;
    } else if (dropping) {
      if (!line.trim() || CONTEXT_LINE.test(line) || CONTEXT_MARK.test(line)) continue;
      dropping = false;
    }
    if (CONTEXT_LINE.test(line) && CONTEXT_MARK.test(line)) continue;
    out.push(line);
  }
  return out.join("\n").replace(/\n{3,}/g, "\n\n").trim();
}

export type LlmResult = { text: string; usedTool: boolean; toolFailed: boolean };

export async function completeWithLlm(
  history: ChatTurn[],
  now: Date = new Date(),
  oidcToken?: string | null,
  locale: "he" | "en" | "ru" = "he",
): Promise<LlmResult | null> {
  const target = endpoint(oidcToken);
  if (!target) return null;
  const lastQuestion = [...history].reverse().find(turn => turn.role === "user")?.content ?? "";
  const messages: unknown[] = [
    { role: "system", content: await systemPrompt(now, lastQuestion, locale) },
    ...history.slice(-8).map(turn => ({ role: turn.role, content: turn.content.slice(0, 500) })),
  ];
  try {
    let usedTool = false;
    let toolFailed = false;
    let message = await postCompletion(target, messages);
    for (let step = 0; step < 2 && message; step += 1) {
      const calls = toolCallsOf(message);
      if (!calls.length) break;
      usedTool = true;
      messages.push({
        role: "assistant",
        content: message.content ?? "",
        tool_calls: calls.map(call => ({
          id: call.id,
          type: "function",
          function: { name: call.name, arguments: call.arguments },
        })),
      });
      for (const call of calls) {
        let result: AvailabilityResult = { ok: false };
        if (call.name === "check_dive_availability") {
          try {
            const args = JSON.parse(call.arguments) as { activity?: string; date?: string };
            if (args.activity && isActivity(args.activity) && args.date && /^\d{4}-\d{2}-\d{2}$/.test(args.date)) {
              result = await lookupPublicAvailability(args.activity, args.date, now);
            }
          } catch {
            result = { ok: false };
          }
        }
        if (!result.ok) toolFailed = true;
        const summary = result.ok
          ? {
              ok: true,
              activity: PUBLIC_ACTIVITIES[result.activity].label,
              date: result.date,
              times: result.times,
              soldOut: result.soldOut,
              allPassed: result.allPassed,
            }
          : { ok: false, say: CANNOT_CONFIRM };
        messages.push({ role: "tool", tool_call_id: call.id, content: JSON.stringify(summary) });
      }
      message = await postCompletion(target, messages);
    }
    const text = stripInternalContext(message?.content?.trim() || "");
    if (!text) return null;
    return { text, usedTool, toolFailed };
  } catch {
    return null;
  }
}
