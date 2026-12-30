import { NextResponse } from "next/server";
import { CANNOT_CONFIRM } from "@/lib/welcomeChat/copy";
import { completeWithLlm, llmProvider } from "@/lib/welcomeChat/llm";
import { lookupPublicAvailability } from "@/lib/welcomeChat/publicAvailability";
import { answerWelcome, asksAvailability, threeDayActivity, type ChatTurn } from "@/lib/welcomeChat/reply";
import { answerCourseDates, courseDateQuestion } from "@/lib/welcomeChat/courseCalendar";
import { bookingFollowUp, withBookingOffer, withoutClubLinks } from "@/lib/welcomeChat/booking";
import { detailAnswer } from "@/lib/welcomeChat/details";
import { courseRequestAnswer } from "@/lib/welcomeChat/courseRequest";
import { focusedSiteAnswer } from "@/lib/welcomeChat/siteAnswer";
import { centralParkAnswer } from "@/lib/welcomeChat/livoCentralPark";
import { otherLodgingAnswer, aiLodgingClaimUnsafe, safeLodgingFallback } from "@/lib/welcomeChat/lodgingGuard";
import { ownerFactAnswer } from "@/lib/welcomeChat/ownerFacts";
import { asksIfBot, isBotReply, polishOwnerStyle } from "@/lib/welcomeChat/ownerStyle";
import { lodgingBookingAnswer, lodgingDescriptionAnswer, rewriteLodgingLeak } from "@/lib/welcomeChat/lodgingBooking";
import { withRegularPrices, withRetrievedLinks } from "@/lib/welcomeChat/retrieve";
import { continueAfterRecentLastDive, lastDiveAnswer, resumeAfterRecentLastDive } from "@/lib/welcomeChat/lastDive";
import { diveSiteAnswer } from "@/lib/welcomeChat/diveSite";
import { star12PackageAnswer } from "@/lib/welcomeChat/packages/star12Packages";
import { activityAnswer, groundActivityReply } from "@/lib/welcomeChat/activityAnswers";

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
  return /יש מקום|נותר/.test(text);
}

function needsAvailabilityWords(text: string): boolean {
  return /יש מקום|פנוי|זמינ/.test(text);
}

function finish(reply: string, turns: ChatTurn[], engine: "rules" | "llm", offer = true) {
  const polished = polishOwnerStyle(rewriteLodgingLeak(reply, [...turns].reverse().find(t => t.role === "user")?.content ?? ""));
  const withOffer = !offer || isBotReply(polished) ? polished : withBookingOffer(polished, turns);
  return NextResponse.json({ reply: withoutClubLinks(withOffer), engine }, { headers: NO_STORE });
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
  let turns = turnsOf(body);
  if (!turns) return NextResponse.json({ error: "bad" }, { status: 400, headers: NO_STORE });

  const now = new Date();
  // Central Park (Livo) live availability and prices, for the Central Park conversation flow.
  const centralPark = await centralParkAnswer(turns, now);
  if (centralPark) return finish(centralPark, turns, "rules", false);
  // Rakefet / diver lodging / generic lodging availability: never invent availability or stay prices.
  const lastUserEarly = [...turns].reverse().find(t => t.role === "user")?.content ?? "";
  // Booking questions get the unit page or the lodging page. Dated availability stays on the live flows below.
  const lodgingBook = lodgingBookingAnswer(lastUserEarly);
  if (lodgingBook) return finish(lodgingBook, turns, "rules", false);
  const lodgingDesc = lodgingDescriptionAnswer(lastUserEarly);
  if (lodgingDesc) return finish(lodgingDesc, turns, "rules", false);
  const otherLodging = await otherLodgingAnswer(turns, now);
  if (otherLodging) return finish(otherLodging, turns, "rules", false);
  const follow = bookingFollowUp(turns);
  if (follow) return NextResponse.json({ reply: withoutClubLinks(polishOwnerStyle(follow)), engine: "rules" }, { headers: NO_STORE });
  if (asksIfBot(lastUserEarly)) {
    const bot = ownerFactAnswer(lastUserEarly);
    if (bot) return finish(bot, turns, "rules");
  }
  // Where we dive: owner wording, combined with the last-dive rule when that also applies.
  const diveSite = diveSiteAnswer(turns, now);
  if (diveSite) return finish(diveSite, turns, "rules", false);
  // Guided dives and certified courses: ask when they last dived, and require a refresher after more than half a year.
  const lastDive = lastDiveAnswer(turns, now);
  if (lastDive) return finish(lastDive, turns, "rules", false);
  const continued = continueAfterRecentLastDive(turns, now);
  if (continued) return finish(continued, turns, "rules", false);
  turns = resumeAfterRecentLastDive(turns, now);
  const lastUserResumed = [...turns].reverse().find(t => t.role === "user")?.content ?? "";
  // Star 1+2 gold/savings package details, before the shorter approved lodging-discount fact.
  const packages = star12PackageAnswer(lastUserResumed);
  if (packages) return finish(packages, turns, "rules");
  // Approved owner facts, including questions that older handlers used to swallow.
  const owner = ownerFactAnswer(lastUserResumed);
  if (owner) return finish(owner, turns, "rules");
  const activity = activityAnswer(lastUserResumed);
  if (activity) return finish(activity, turns, "rules");
  if (threeDayActivity(turns)) {
    const reply = await answerWelcome(turns, lookupPublicAvailability, now);
    return finish(reply, turns, "rules");
  }
  // Course requests with a date or booking intent, checked against the course calendar.
  const courseRequest = await courseRequestAnswer(turns, now);
  if (courseRequest) return finish(courseRequest, turns, "rules");
  // Course and specialty dates are answered straight from the club course calendar, with the real dates.
  const courseQuestion = courseDateQuestion(turns);
  if (courseQuestion) {
    const reply = await answerCourseDates(courseQuestion, now);
    return finish(reply, turns, "rules");
  }
  // Freediving and diving-equipment questions are answered straight from their site pages
  // (never from the desert-sea glamping package titled "קורס צלילה חופשית").
  const focused = focusedSiteAnswer(lastUserResumed);
  if (focused && !needsAvailabilityWords(lastUserResumed)) {
    return finish(focused, turns, "rules");
  }
  // Detail questions (dives, duration, prerequisites, what's included, age) are quoted straight from the site page.
  const lastUser = [...turns].reverse().find(t => t.role === "user")?.content ?? "";
  const detail = detailAnswer(lastUser);
  if (detail && !needsAvailabilityWords(lastUser)) {
    return finish(detail.text, turns, "rules");
  }
  const needsLookup = asksAvailability(turns, now);
  if (llmProvider(oidcToken)) {
    const llm = await completeWithLlm(turns, now, oidcToken);
    if (llm && !(needsLookup && !llm.usedTool)) {
      let reply = llm.toolFailed && claimsSpace(llm.text) ? CANNOT_CONFIRM : llm.text;
      // Guard: an AI reply that claims availability or stay prices for lodging outside Central Park is dropped.
      if (aiLodgingClaimUnsafe(reply, turns)) {
        const safe = await safeLodgingFallback(turns, now);
        return finish(safe, turns, "rules", false);
      }
      const grounded = groundActivityReply(withRegularPrices(withRetrievedLinks(reply, lastUser), lastUser), lastUser);
      return finish(grounded, turns, "llm");
    }
  }
  const reply = await answerWelcome(turns, lookupPublicAvailability, now);
  return finish(reply, turns, "rules");
}
