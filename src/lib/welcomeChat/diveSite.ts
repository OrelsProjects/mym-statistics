/**
 * Where we dive: the site is chosen with the instructor, not in advance.
 * The depth / one-star sentence is a single constant so the owner can correct it later.
 */
import { lastDiveAnswer, LAST_DIVE_QUESTION } from "./lastDive";

type ChatTurn = { role: "user" | "assistant"; content: string };

const norm = (text: string) =>
  text.toLowerCase().replace(/['"`׳״’‘”“]/g, "").replace(/[־–—]/g, "-").replace(/\s+/g, " ").trim();

/** Owner wording for daily dive depths and the one-star booking limit. Edit this constant if the owner corrects it. */
export const DIVE_DEPTH_AND_ONE_STAR =
  "חשוב לציין: הצלילה הראשונה ביום היא ל-30 מטר, השנייה ל-20 מטר והשלישית ל-10 מטר. צוללי כוכב ראשון יכולים להזמין רק מהצלילה השנייה ביום.";

export const DIVE_SITE_REPLY =
  "אנחנו לא מחליטים מראש. חשוב לנו לשמוע מכם מה בא לכם לראות, וביחד עם המדריך בוחרים אתר. " + DIVE_DEPTH_AND_ONE_STAR;

const WHERE_WE_DIVE =
  /לאן צולל|איפה צולל|באיזה אתר|איזה אתר|אתר הצלילה|which dive site|where do (?:we|you) dive|where we dive/i;

export function asksWhereWeDive(raw: string): boolean {
  return WHERE_WE_DIVE.test(norm(raw));
}

/**
 * Answer a where-we-dive question with the owner wording.
 * When the last-dive rule also applies, append that question or the refresher note.
 */
export function diveSiteAnswer(history: ChatTurn[], now: Date = new Date()): string | null {
  const last = [...history].reverse().find(turn => turn.role === "user")?.content ?? "";
  if (!asksWhereWeDive(last)) return null;
  const lastDive = lastDiveAnswer(history, now);
  if (!lastDive) return DIVE_SITE_REPLY;
  if (lastDive === LAST_DIVE_QUESTION) return DIVE_SITE_REPLY + " " + LAST_DIVE_QUESTION;
  return DIVE_SITE_REPLY + "\n" + lastDive;
}

export function diveSitePrompt(): string {
  return (
    "כששואלים לאן צוללים, איפה צוללים, באיזה אתר או which dive site, ענה בדיוק: " +
    DIVE_SITE_REPLY +
    " אם כלל הצלילה האחרונה רלוונטי, שלב אותו באותה תשובה."
  );
}
