/**
 * Read-only open slots from the public Deep Siam signup page on deepsiam.club.
 *
 * No login. The browser loads today's times with GET
 * https://deepsiam.club/he/Home/product/{id}/
 * and, when the visitor picks another day, POSTs /fetch with
 * View=\View\DivingActivitySignUp, Display=BookingActions, Time empty.
 * That is the same request the public date picker sends before anyone
 * confirms. This module never sends Action, SUBMIT_CONFIG, saveCapacity,
 * a customer form, or a logout.
 *
 * Product 1186 (צלילת היכרות קצרה) and 1187 (מלאה) share TYPE_INTRO times.
 * 804 is the public guided dive (TYPE_ACTIVITY). 801 is the basic refresher
 * (TYPE_REFRESH). "מקומות נותרו" on the page is the count for the preselected
 * time only; other listed times are open, without a separate count.
 */
import { dateInTimeZone, JERUSALEM_TZ } from "@/lib/scubacloud/parseSummary";
import { israelNowStamp } from "@/lib/scubacloud/upcomingSlots";

export type ActivityKey = "intro" | "guided" | "refresher";

export const PUBLIC_ACTIVITIES: Record<ActivityKey, { productId: string; label: string }> = {
  intro: { productId: "1186", label: "צלילת היכרות" },
  guided: { productId: "804", label: "צלילה מודרכת" },
  refresher: { productId: "801", label: "צלילת רענון" },
};

const DEFAULT_BASE = "https://deepsiam.club";
const CACHE_MS = 4 * 60 * 1000;
const TIMEOUT_MS = 12_000;

export type OpenTime = { time: string; free: number | null };

export type ParsedSignup = {
  date: string | null;
  times: OpenTime[];
  soldOut: boolean;
};

export type AvailabilityOk = {
  ok: true;
  activity: ActivityKey;
  date: string;
  times: OpenTime[];
  soldOut: boolean;
  allPassed: boolean;
  sourceUrl: string;
};

export type AvailabilityResult = AvailabilityOk | { ok: false };

type CacheEntry = { at: number; value: AvailabilityOk };

const cache = new Map<string, CacheEntry>();
const inflight = new Map<string, Promise<AvailabilityResult>>();

export function clearAvailabilityCacheForTests(): void {
  cache.clear();
  inflight.clear();
}

function baseUrl(): string {
  return (process.env.SCUBACLOUD_PUBLIC_BASE_URL || DEFAULT_BASE).replace(/\/+$/, "");
}

export function productPageUrl(productId: string): string {
  return `${baseUrl()}/he/Home/product/${productId}/`;
}

/**
 * The public date-picker body. Time stays empty so no slot is selected for a booking.
 * Passing a listed HH:MM is the same read the club page sends when a visitor taps that
 * time: it only refreshes "מקומות נותרו" for the slot. Never Action or SUBMIT_CONFIG.
 */
export function bookingActionsBody(productId: string, date: string, time = ""): string {
  const params = new URLSearchParams();
  params.set("View", "\\View\\DivingActivitySignUp");
  params.set("Display", "BookingActions");
  params.set("Date", date);
  params.set("Time", time);
  params.set("ItemId", productId);
  params.set("CustomerId", "0");
  return params.toString();
}

export function isReadOnlyBookingBody(body: string): boolean {
  return !/(?:^|&)(?:Action|save\w*|SUBMIT_CONFIG|password|username)=/i.test(body);
}

/** Numeric remaining spots from SCUBACLOUD "מקומות נותרו: N". Course pages say "עדיין יש מקום!" with no count. */
export function remainingSpotsFromHtml(html: string): number | null {
  const match = html.match(/מקומות נותרו:\s*(\d+)/);
  if (!match) return null;
  const n = Number(match[1]);
  return Number.isFinite(n) ? n : null;
}

function padTime(value: string): string | null {
  const match = value.match(/^(\d{1,2}):(\d{2})$/);
  if (!match) return null;
  const hour = Number(match[1]);
  const minute = Number(match[2]);
  if (hour > 23 || minute > 59) return null;
  return `${String(hour).padStart(2, "0")}:${match[2]}`;
}

/** Pull open times out of the public signup HTML or the BookingActions Result fragment. */
export function parsePublicSignupHtml(html: string): ParsedSignup {
  const date =
    html.match(/name="ActivityDate"\s+value="(\d{4}-\d{2}-\d{2})"/)?.[1] ??
    html.match(/name="RequestedDate"\s+value="(\d{4}-\d{2}-\d{2})"/)?.[1] ??
    html.match(/id="RequestedDate"[^>]*value="(\d{4}-\d{2}-\d{2})"/)?.[1] ??
    null;
  const soldOut = /לא נותרו מקומות פנויים/.test(html);
  const wrapper = html.match(/id=["']RequestedTime_wrapper["'][^>]*>([\s\S]*?)<\/div>/i)?.[1] ?? "";
  const selectedRaw = wrapper.match(/id=["']RequestedTime["'][^>]*value=["'](\d{1,2}:\d{2})["']/i)?.[1] ?? null;
  const selected = selectedRaw ? padTime(selectedRaw) : null;
  const free = remainingSpotsFromHtml(html);
  const times: OpenTime[] = [];
  const seen = new Set<string>();
  for (const tag of Array.from(wrapper.matchAll(/<span\b([^>]*)>/gi))) {
    const attrs = tag[1];
    const cls = attrs.match(/\bclass=["']([^"']*)["']/i)?.[1] ?? "";
    if (!/\bOButton\b/.test(cls) || /\bOBDisabled\b/.test(cls)) continue;
    const raw = attrs.match(/\bdata-value=["'](\d{1,2}:\d{2})["']/i)?.[1];
    const time = raw ? padTime(raw) : null;
    if (!time || seen.has(time)) continue;
    seen.add(time);
    times.push({ time, free: time === selected ? free : null });
  }
  times.sort((a, b) => a.time.localeCompare(b.time));
  return { date, times, soldOut };
}

function dropStarted(date: string, times: OpenTime[], now: Date): { times: OpenTime[]; allPassed: boolean } {
  const today = dateInTimeZone(now, JERUSALEM_TZ);
  if (date !== today || !times.length) return { times, allPassed: false };
  const stamp = israelNowStamp(now);
  const upcoming = times.filter(slot => `${date} ${slot.time}:00` >= stamp);
  return { times: upcoming, allPassed: upcoming.length === 0 };
}

type FetchLike = (input: string, init?: RequestInit) => Promise<Response>;

function cookieHeader(headers: Headers): string {
  const list = typeof headers.getSetCookie === "function" ? headers.getSetCookie() : [];
  const fromHeader = headers.get("set-cookie");
  const entries = list.length ? list : fromHeader ? [fromHeader] : [];
  return entries
    .map(entry => entry.split(";", 1)[0])
    .filter(Boolean)
    .join("; ");
}

async function loadSignupHtml(
  productId: string,
  date: string,
  fetchImpl: FetchLike,
): Promise<string> {
  const pageUrl = productPageUrl(productId);
  const page = await fetchImpl(pageUrl, {
    headers: { Accept: "text/html", "User-Agent": "Mozilla/5.0 (compatible; Eilat360Welcome/1.0)" },
    cache: "no-store",
    redirect: "follow",
    signal: AbortSignal.timeout(TIMEOUT_MS),
  });
  if (!page.ok) throw new Error(`public signup page ${page.status}`);
  const html = await page.text();
  const parsed = parsePublicSignupHtml(html);
  if (parsed.date === date && (parsed.times.length > 0 || parsed.soldOut)) return html;
  const body = bookingActionsBody(productId, date);
  if (!isReadOnlyBookingBody(body)) throw new Error("refusing a non-read-only availability request");
  const posted = await fetchImpl(`${baseUrl()}/fetch`, {
    method: "POST",
    headers: {
      Accept: "application/json, text/javascript, */*; q=0.01",
      "Content-Type": "application/x-www-form-urlencoded; charset=UTF-8",
      "X-Requested-With": "XMLHttpRequest",
      Origin: baseUrl(),
      Referer: pageUrl,
      "User-Agent": "Mozilla/5.0 (compatible; Eilat360Welcome/1.0)",
      ...(cookieHeader(page.headers) ? { Cookie: cookieHeader(page.headers) } : {}),
    },
    body,
    cache: "no-store",
    redirect: "follow",
    signal: AbortSignal.timeout(TIMEOUT_MS),
  });
  if (!posted.ok) throw new Error(`public availability ${posted.status}`);
  const payload = (await posted.json()) as { Result?: unknown };
  if (typeof payload.Result !== "string" || !payload.Result.trim()) {
    throw new Error("public availability returned no times");
  }
  return payload.Result;
}

export async function lookupPublicAvailability(
  activity: ActivityKey,
  date: string,
  now: Date = new Date(),
  fetchImpl: FetchLike = fetch,
): Promise<AvailabilityResult> {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(date)) return { ok: false };
  const productId = PUBLIC_ACTIVITIES[activity].productId;
  const key = `${productId}|${date}`;
  const hit = cache.get(key);
  if (hit && Date.now() - hit.at < CACHE_MS) {
    const fresh = dropStarted(date, hit.value.times, now);
    return { ...hit.value, times: fresh.times, allPassed: fresh.allPassed, soldOut: hit.value.soldOut && fresh.times.length === 0 };
  }
  const pending = inflight.get(key);
  if (pending) return pending;
  const job = (async (): Promise<AvailabilityResult> => {
    try {
      const html = await loadSignupHtml(productId, date, fetchImpl);
      const parsed = parsePublicSignupHtml(html);
      if (!parsed.times.length && !parsed.soldOut) return { ok: false };
      const filtered = dropStarted(date, parsed.times, now);
      const value: AvailabilityOk = {
        ok: true,
        activity,
        date,
        times: filtered.times,
        soldOut: parsed.soldOut || filtered.times.length === 0,
        allPassed: filtered.allPassed,
        sourceUrl: productPageUrl(productId),
      };
      cache.set(key, { at: Date.now(), value: { ...value, times: parsed.times, allPassed: false, soldOut: parsed.soldOut } });
      return value;
    } catch {
      return { ok: false };
    } finally {
      inflight.delete(key);
    }
  })();
  inflight.set(key, job);
  return job;
}
