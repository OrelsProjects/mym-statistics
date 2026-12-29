import { NextResponse } from "next/server";
import { CANNOT_CONFIRM, CANNOT_CONFIRM_EN } from "@/lib/welcomeChat/copy";
import { parseChatLocale } from "@/lib/welcomeChat/locale";
import { completeWithLlm, llmProvider, translateReplyToEnglish } from "@/lib/welcomeChat/llm";
import { hasHebrew, renderEnglishReply } from "@/lib/welcomeChat/englishRender";
import { lookupPublicAvailability } from "@/lib/welcomeChat/publicAvailability";
import { answerWelcome, asksAvailability, threeDayActivity, type ChatTurn } from "@/lib/welcomeChat/reply";
import { answerCourseDates, courseDateQuestion } from "@/lib/welcomeChat/courseCalendar";
import { bookingFollowUp, withBookingOffer, withoutClubLinks } from "@/lib/welcomeChat/booking";
import { detailAnswer } from "@/lib/welcomeChat/details";
import { courseRequestAnswer } from "@/lib/welcomeChat/courseRequest";
import { focusedSiteAnswer } from "@/lib/welcomeChat/siteAnswer";
import { centralParkAnswer } from "@/lib/welcomeChat/livoCentralPark";
import { otherLodgingAnswer, aiLodgingClaimUnsafe, safeLodgingFallback } from "@/lib/welcomeChat/lodgingGuard";

export const dynamic = "force-dynamic";
export const revalidate = 0;

const NO_STORE = { "Cache-Control": "no-store" };
const WINDOW_MS = 10 * 60 * 1000;
const MAX_IN_WINDOW = 30;

const hits = new Map<string, number[]>();

function clientKey(request: Request): string {
  const forwarded = request.headers.get("x-forwarded-for")?.split(",")[0]?.trim();
  return forwarded || "local";
}

function allowed(key: string): boolean {
  const now = Date.now();
  const recent = (hits.get(key) ?? []).filter(at => now - at < WINDOW_MS);
  if (recent.length >= MAX_IN_WINDOW) {
    hits.set(key, recent);
    return false;
  }
  recent.push(now);
  hits.set(key, recent);
  return true;
}

function turnsOf(body: unknown): ChatTurn[] | null {
  if (!body || typeof body !== "object") return null;
  const messages = (body as { messages?: unknown }).messages;
  if (!Array.isArray(messages) || messages.length === 0 || messages.length > 12) return null;
  const turns: ChatTurn[] = [];
  for (const item of messages) {
    if (!item || typeof item !== "object") return null;
    const role = (item as { role?: unknown }).role;
    const content = (item as { content?: unknown }).content;
    if ((role !== "user" && role !== "assistant") || typeof content !== "string") return null;
    const flat = content.replace(/\s+/g, " ").trim();
    const text = role === "assistant" && flat.length > 1500 ? flat.slice(0, 200) + " … " + flat.slice(-1300) : flat.slice(0, role === "assistant" ? 1500 : 500);
    if (!text) continue;
    turns.push({ role, content: text });
  }
  if (!turns.some(turn => turn.role === "user")) return null;
  return turns;
}

function claimsSpace(text: string): boolean {
  return /יש מקום|נותר|\bthere is space\b|\bplaces? left\b/i.test(text);
}

function needsAvailabilityWords(text: string): boolean {
  return /יש מקום|פנוי|זמינ|\bavailable\b|\bavailability\b|\bspace\b/i.test(text);
}

async function finishReply(reply: string, locale: "he" | "en", oidcToken?: string | null): Promise<string> {
  let text = withoutClubLinks(reply);
  if (locale !== "en") return text;
  text = renderEnglishReply(text);
  if (hasHebrew(text)) {
    const translated = await translateReplyToEnglish(text, oidcToken);
    if (translated) text = renderEnglishReply(translated);
  }
  return text;
}

export async function POST(request: Request) {
  const oidcToken = request.headers.get("x-vercel-oidc-token");
  if (!allowed(clientKey(request))) {
    return NextResponse.json({ error: "slow" }, { status: 429, headers: NO_STORE });
  }
  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "bad" }, { status: 400, headers: NO_STORE });
  }
  const turns = turnsOf(body);
  if (!turns) return NextResponse.json({ error: "bad" }, { status: 400, headers: NO_STORE });
  const locale = parseChatLocale(body && typeof body === "object" ? (body as { locale?: unknown }).locale : undefined);

  const now = new Date();
  // Central Park (Livo) live availability and prices, only for the Central Park units.
  const centralPark = await centralParkAnswer(turns, now, locale);
  if (centralPark) return NextResponse.json({ reply: await finishReply(centralPark, locale, oidcToken), engine: "rules" }, { headers: NO_STORE });
  // Rakefet / diver lodging / generic lodging availability: never invent availability or stay prices.
  const otherLodging = await otherLodgingAnswer(turns, now, locale);
  if (otherLodging) return NextResponse.json({ reply: await finishReply(otherLodging, locale, oidcToken), engine: "rules" }, { headers: NO_STORE });
  const follow = bookingFollowUp(turns, locale);
  if (follow) return NextResponse.json({ reply: await finishReply(follow, locale, oidcToken), engine: "rules" }, { headers: NO_STORE });
  if (threeDayActivity(turns, locale)) {
    const reply = await answerWelcome(turns, lookupPublicAvailability, now, locale);
    return NextResponse.json({ reply: await finishReply(withBookingOffer(reply, turns, locale), locale, oidcToken), engine: "rules" }, { headers: NO_STORE });
  }
  // Course requests with a date or booking intent, checked against the course calendar.
  const courseRequest = await courseRequestAnswer(turns, now, locale);
  if (courseRequest) return NextResponse.json({ reply: await finishReply(withBookingOffer(courseRequest, turns, locale), locale, oidcToken), engine: "rules" }, { headers: NO_STORE });
  // Course and specialty dates are answered straight from the club course calendar, with the real dates.
  const courseQuestion = courseDateQuestion(turns, locale);
  if (courseQuestion) {
    const reply = await answerCourseDates(courseQuestion, now, locale);
    return NextResponse.json({ reply: await finishReply(withBookingOffer(reply, turns, locale), locale, oidcToken), engine: "rules" }, { headers: NO_STORE });
  }
  const lastUserEarly = [...turns].reverse().find(t => t.role === "user")?.content ?? "";
  // Freediving and diving-equipment questions are answered straight from their site pages
  // (never from the desert-sea glamping package titled "קורס צלילה חופשית").
  const focused = focusedSiteAnswer(lastUserEarly, locale);
  if (focused && !needsAvailabilityWords(lastUserEarly)) {
    return NextResponse.json({ reply: await finishReply(withBookingOffer(focused, turns, locale), locale, oidcToken), engine: "rules" }, { headers: NO_STORE });
  }
  // Detail questions (dives, duration, prerequisites, what's included, age) are quoted straight from the site page.
  const lastUser = [...turns].reverse().find(t => t.role === "user")?.content ?? "";
  const detail = detailAnswer(lastUser, locale);
  if (detail && !needsAvailabilityWords(lastUser)) {
    return NextResponse.json({ reply: await finishReply(withBookingOffer(detail.text, turns, locale), locale, oidcToken), engine: "rules" }, { headers: NO_STORE });
  }
  const needsLookup = asksAvailability(turns, now, locale);
  if (llmProvider(oidcToken)) {
    const llm = await completeWithLlm(turns, now, oidcToken, locale);
    if (llm && !(needsLookup && !llm.usedTool)) {
      let reply = llm.toolFailed && claimsSpace(llm.text) ? (locale === "en" ? CANNOT_CONFIRM_EN : CANNOT_CONFIRM) : llm.text;
      // Guard: an AI reply that claims availability or stay prices for lodging outside Central Park is dropped.
      if (aiLodgingClaimUnsafe(reply, turns)) {
        const safe = await safeLodgingFallback(turns, now, locale);
        return NextResponse.json({ reply: await finishReply(safe, locale, oidcToken), engine: "rules" }, { headers: NO_STORE });
      }
      return NextResponse.json({ reply: await finishReply(withBookingOffer(reply, turns, locale), locale, oidcToken), engine: "llm" }, { headers: NO_STORE });
    }
  }
  const reply = await answerWelcome(turns, lookupPublicAvailability, now, locale);
  return NextResponse.json({ reply: await finishReply(withBookingOffer(reply, turns, locale), locale, oidcToken), engine: "rules" }, { headers: NO_STORE });
}
