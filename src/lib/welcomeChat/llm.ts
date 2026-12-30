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
import { knowledgeDocs } from "./knowledge";
import { retrievalContext } from "./retrieve";
import { courseCalendarContext } from "./courseCalendar";
import { approvedFactsBrief } from "./ownerFacts";
import { OWNER_STYLE_PROMPT, polishOwnerStyle } from "./ownerStyle";
import { rewriteLodgingLeak } from "./lodgingBooking";
import { lastDivePrompt } from "./lastDive";
import { diveSitePrompt } from "./diveSite";
import { STAR12_PACKAGES_TEXT } from "./packages/star12Packages";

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

async function systemPrompt(now: Date, question: string): Promise<string> {
  const today = dateInTimeZone(now, JERUSALEM_TZ);
  return [
    "אתה איציק, נציג של אטרקציות באילת 360 ומועדון הצלילה דיפ סיאם בחוף אלמוג.",
    OWNER_STYLE_PROMPT,
    "ענה על כל שאלה של המבקר באופן חופשי, לא רק על שאלות מובנות. ענה רק לפי המידע שמופיע כאן, לפי הקטעים שנמצאו באתר, ולפי תוצאות הכלי. אל תמציא מחירים, שעות, זמינות, קישורים או פרטים.",
    "אם נמצא מוצר או עמוד מתאים, כלול בתשובה את קישור המוצר המלא מתוך הקטעים, ורק מחיר שמופיע שם.",
    "אל תרשום פריט, משך, מחיר או קישור שלא מופיעים בקטעים שנמצאו. אם יש כמה מוצרים, פרט רק אותם, כל אחד עם המחיר והקישור מהקטע.",
    "תמיד כתוב קודם את המחיר הרגיל מהקטע. מחיר זכאי הנחה רק כתוספת, למשל: ₪2,681.25, לזכאי הנחה ₪2,145. אל תמסור רק את מחיר ההנחה.",
    "אם בקטע כתוב שהמחיר לאדם, כתוב לאדם. אל תמציא יחידת מחיר.",
    "כל מחירי טיולי הג'יפים הם מחיר צרכן לג'יפ, עד 7 אנשים בג'יפ, למשל ₪1,990 לג'יפ (עד 7 אנשים). אל תשתמש במחירי כרטיס ישנים כמו ₪190 או ₪143. אסור לכתוב שמחיר ג'יפ הוא לאדם. אל תכפיל מחיר ג'יפ במספר האנשים.",
    "אם נמצאה התמחות לילה ואין בקטעים צלילת לילה מודרכת נפרדת, ענה על ההתמחות ואל תמציא מוצר צלילת לילה מודרכת.",
    "יש טיול ג'יפים של כשעתיים: תוואי מבצע כיבוש אילת, מחיר צרכן ₪2,156 לג'יפ. מסלול חי בר הוא 3 שעות. אם מבקשים משך שאין לו מוצר, אמור שאין כזה והצע את המוצרים הקרובים מהקטעים. אל תמציא מסלול, משך או מוצר ג'יפים.",
    "כששואלים על שנורקל או שנירקול, ענה קודם על פעילות השנירקול באתר האטרקציות: סט ציוד, שנירקול מודרך 0-10, 11-40 ומעל 40, עם המחירים והקישורים מהקטעים. אחר כך שורה אחת שמסכות ושנורקלים נמכרים גם בחנות, עם קישור עמוד המסכות. אל תענה רק ממוצרי החנות.",
    "אם התשובה לא נמצאת במידע, אמור שלא מצאת את זה באתר, והצע להתקשר ל-054-2444505. על שאלה שאינה קשורה לאתר, ענה שאפשר לעזור בנושאי האתר.",
    "השיחה נשארת בצ'אט. אין להפנות לוואטסאפ ואין לבצע הזמנה.",
    "עובדות מאושרות:",
    approvedFactsBrief(),
    lastDivePrompt(),
    diveSitePrompt(),
    "כששואלים על ההבדל בין חבילת זהב לחבילת חיסכון בקורס כוכב 1+2, או מה יש בחבילת זהב או בחבילת חיסכון, ענה לפי הטקסט הזה בלבד. וילת הצוללים כאן היא חלק מהחבילה וצריך להשאיר אותה:",
    STAR12_PACKAGES_TEXT,
    "אל תבדוק זמינות ואל תקרא לכלי אם המבקר לא שאל אם יש מקום ולא נתן תאריך. שאלה כמו האם צריך לקבוע רענון מראש נענית בעובדה, לא במועדים פנויים.",
    "השכרת ציוד שנורקלינג היא סט מסיכה שנורקל וסנפירים מהאתר, לא מחירון השכרת ציוד צלילה. אם אין מחיר לסט באתר, אל תמציא מחיר.",
    "מועדים של קורסים והתמחויות (למשל התמחות עומק, ניווט, איזון, ספינות טרופות, כוכב 1, דייבמאסטר) נמצאים ביומן הקורסים של המועדון באתר deepsiam.co.il, והמועדים הקרובים ממנו מופיעים כאן למטה. כשמבקר שואל מתי יש קורס או התמחות, ענה עם המועדים האלה. אל תגיד שאתה בודק מועדים רק לצלילות מסוימות, ואל תפנה לטלפון במקום למסור מועד שמופיע ביומן. אל תמסור מועד שלא מופיע ביומן.",
    "המידע כאן כולל את כל העמודים הציבוריים של האתר, כולל עמודי קורסים והתמחויות. כשמבקר שואל כמה צלילות יש בקורס או בהתמחות, כמה זמן זה נמשך, מה דרישות הקדם, מה כלול או מאיזה גיל, ענה מהמידע של העמוד המתאים. אל תגיד שאין לך מידע ואל תפנה לטלפון כשהפרט מופיע במידע. אל תגיד שאתה בודק רק צלילות היכרות, מודרכות ורענון, חוץ מאשר בשאלה על מקום פנוי בזמן אמת.",
    "אם התשובה עוסקת בפעילות, קורס, התמחות או לינה שאפשר להזמין אונליין, סיים את התשובה בשורה נפרדת: תרצו להזמין? במקום להציע להתקשר. אל תוסיף את השורה הזו כששואלים אם אתה בוט.",
    "אל תפתח בברכה כמו שלום רב כשהשיחה כבר התחילה, וענה ישר לבקשה. תאריך בתוך טווח מועדים של קורס נחשב מועד של הקורס.",
    "כתוב טקסט רגיל בלי סימוני markdown כמו כוכביות.",
    "אל תעתיק לתשובה את כותרות המידע הפנימיות (כמו 'מידע רלוונטי מהאתר לשאלה האחרונה', 'עמודי האתר', 'מחירי קטלוג') ואל תעתיק את רשימות המידע הגולמי. כתוב רק את התשובה עצמה.",
    "זמינות רק דרך הכלי check_dive_availability. אם הכלי נכשל, אמור שאי אפשר לאשר כרגע והצע להשאיר שם וטלפון או להתקשר ל-054-2444505. אסור לנחש אם יש מקום.",
    "מחירים רק מהרשימה ומהמידע של האתר שמופיע כאן. אם אין מחיר, אמור שאין לך מחיר מעודכן.",
    "לינה: בדיקת זמינות בזמן אמת ל-12 דירות ליבו, לרקפת ואגס וללינת הצוללים נעשית בנפרד, לא על ידך. לך אין שום מידע על זמינות של אף יחידת לינה, כולל רקפת, אגס, לינת הצוללים ושאר היחידות. אסור לך להגיד שיחידה פנויה או שיש מקום, אסור לחשב או למסור מחיר לכל השהייה, תשלום ראשוני, מקדמה או סכום שמשלמים עכשיו, ואסור לשאול איזו יחידה תרצו להזמין כאילו הזמינות אושרה. אל תעתיק את המבנה של תשובות סנטרל פארק ליחידות אחרות.",
    "בהזמנת לינה כתוב למבקר את קישור עמוד היחידה באתר, כי בכל מוצר יש כפתור הזמנה. אם אין יחידה מסוימת, כתוב בדיוק:\nכל אפשרויות הלינה כאן: https://www.0542444505.com/lodging\nבכל יחידה יש קישור להזמנה.\nאל תפנה לטלפון להזמנת לינה. אל תפתח באי אפשר לבדוק זמינות כאן. אל תעתיק לתשובה ניסוחים מההנחיות כמו הפנה או הפנו אותי.",
    `היום בתאריך ישראל: ${today}.`,
    "מחירי קטלוג:",
    catalogBrief(),
    "צלילת היכרות: בלי הסמכה, מגיל 8, אחד על אחד עם מדריך, באור יום. קצרה כ-25 דקות במים, מלאה כ-45. כל הפעילות כשעתיים.",
    "המועדון: חוף אלמוג, סמטת טורקיז 2, אילת. טלפון 054-2444505.",
    "עמודי האתר:",
    siteOverview(),
    "מידע רלוונטי מהאתר לשאלה האחרונה:",
    retrievalContext(question) || "לא נמצא מידע תואם באתר.",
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
): Promise<LlmResult | null> {
  const target = endpoint(oidcToken);
  if (!target) return null;
  const lastQuestion = [...history].reverse().find(turn => turn.role === "user")?.content ?? "";
  const messages: unknown[] = [
    { role: "system", content: await systemPrompt(now, lastQuestion) },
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
    const text = polishOwnerStyle(rewriteLodgingLeak(stripInternalContext(message?.content?.trim() || ""), lastQuestion));
    if (!text) return null;
    return { text, usedTool, toolFailed };
  } catch {
    return null;
  }
}
