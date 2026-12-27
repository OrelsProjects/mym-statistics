/**
 * Optional LLM. Used only when AI_GATEWAY_API_KEY or XAI_API_KEY is set.
 * Availability still goes through the read-only public lookup tool.
 * If the call fails, the route falls back to the rule-based reply.
 */
import { catalogBrief } from "./facts";
import { CANNOT_CONFIRM, CANNOT_CONFIRM_EN } from "./copy";
import type { ChatLocale } from "./locale";
import { expandEnglishQuery } from "./englishQuery";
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

async function systemPrompt(now: Date, question: string, locale: ChatLocale = "he"): Promise<string> {
  const today = dateInTimeZone(now, JERUSALEM_TZ);
  if (locale === "en") {
    const lookup = expandEnglishQuery(question);
    return [
      "You are Itzik, a representative of Eilat Attractions 360 and the Deep Siam dive club on Coral Beach. Speak English, short and warm, in the first person. Address visitors politely.",
      "Answer every visitor question freely, not only structured questions. Answer only from the information here and from the tool results. Do not invent prices, times, availability or details.",
      "If the answer is not in the information, say you did not find it on the site, and offer to call 054-2444505. For a question unrelated to the site, say politely that you can help with site topics.",
      "The conversation stays in the chat. Do not send the visitor to WhatsApp and do not make a booking.",
      "Course and specialty dates (for example Deep Diver, Navigation, Buoyancy, Wreck, 1-Star, Divemaster) are in the club course calendar on deepsiam.co.il, and the upcoming dates from it appear below. When a visitor asks when a course or specialty takes place, answer with those dates. Do not say you only check dates for certain dives, and do not send the visitor to the phone instead of giving a date that appears in the calendar. Do not give a date that does not appear in the calendar.",
      "The information here includes all public pages of the site, including course and specialty pages. When a visitor asks how many dives a course or specialty has, how long it lasts, what the prerequisites are, what is included or from what age, answer from the matching page information. Do not say you have no information and do not send the visitor to the phone when the detail appears in the information. Do not say you only check introductory, guided and refresher dives, except for a question about live free places.",
      "If the answer is about an activity, course, specialty or lodging that can be booked online, end the answer on a separate line: Would you like to book? instead of offering to call.",
      "Do not open with a greeting such as hello once the conversation has already started, and answer the request directly. A date inside a course date range counts as a date of the course.",
      "Write plain text without markdown marks such as asterisks.",
      "Do not copy the internal information headings (such as 'Relevant site information for the last question', 'Site pages', 'Catalog prices') into the answer and do not copy the raw information lists. Write only the answer itself.",
      "Availability only through the check_dive_availability tool. If the tool fails, say that it cannot be confirmed right now and offer to leave a name and phone number or call 054-2444505. Do not guess whether there is space.",
      "Prices only from the list and the site information that appear here. If there is no price, say you do not have an updated price.",
      "Lodging: live availability checks for Central Park, Rakefet and Agas, and diver lodging are done separately, not by you. You have no availability information for any lodging unit, including Rakefet, Agas, diver lodging and the other units. You must not say a unit is free or that there is space, you must not calculate or give a price for the whole stay, a first payment, a deposit or an amount paid now, and you must not ask which unit they would like to book as if availability were confirmed. Do not copy the Central Park answer structure onto other units. For an availability or price question for dates at those units, say that availability cannot be checked here, and point to the unit booking button on https://www.0542444505.com/lodging or the phone 054-2444505.",
      "Do not mention supplier, agent or customer price lists. Use only the public catalog prices on the site.",
      `Today in Israel: ${today}.`,
      "Catalog prices:",
      catalogBrief("en"),
      "Introductory dive: no licence, from age 8, one-on-one with an instructor, in daylight. Short about 25 minutes in the water, full about 45. The whole activity is about two hours.",
      "The club: Coral Beach, Turquoise Alley 2, Eilat. Phone 054-2444505.",
      "Site pages:",
      siteOverview(),
      "Relevant site information for the last question:",
      knowledgeContext(lookup, 8, 9000, "en") || "No matching information was found on the site.",
      "Upcoming dates from the course calendar (deepsiam.co.il/he/calendar/):",
      await courseCalendarContext(now, "en"),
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
  "Relevant site information for the last question",
  "Site pages",
  "Catalog prices",
  "Upcoming dates from the course calendar",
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

/**
 * Translate leftover Hebrew in an English chat reply.
 * Prices, times, URLs and facts must stay unchanged; the model only rewrites the language.
 */
export async function translateReplyToEnglish(reply: string, oidcToken?: string | null): Promise<string | null> {
  const target = endpoint(oidcToken);
  if (!target) return null;
  try {
    const message = await postCompletion(target, [
      {
        role: "system",
        content: [
          "Translate the chat reply into English.",
          "Keep every price, number, time, date, phone number and URL exactly as written.",
          "Do not add facts, prices, availability or links.",
          "Do not mention supplier, agent or customer price lists.",
          "Write plain text only.",
        ].join(" "),
      },
      { role: "user", content: reply.slice(0, 1500) },
    ]);
    const text = stripInternalContext(message?.content?.trim() || "");
    return text || null;
  } catch {
    return null;
  }
}

export async function completeWithLlm(
  history: ChatTurn[],
  now: Date = new Date(),
  oidcToken?: string | null,
  locale: ChatLocale = "he",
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
              activity: locale === "en"
                ? ({ intro: "introductory dive", guided: "guided dive", refresher: "refresher dive" } as const)[result.activity]
                : PUBLIC_ACTIVITIES[result.activity].label,
              date: result.date,
              times: result.times,
              soldOut: result.soldOut,
              allPassed: result.allPassed,
            }
          : { ok: false, say: locale === "en" ? CANNOT_CONFIRM_EN : CANNOT_CONFIRM };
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
