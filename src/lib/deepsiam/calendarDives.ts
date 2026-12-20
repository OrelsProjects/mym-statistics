/**
 * Read-only daily availability for the public /deepsiam/calendar page.
 * Uses the same SCUBACLOUD public signup reads as welcomeChat/publicAvailability:
 * GET /he/Home/product/{id}/ and POST /fetch with Display=BookingActions.
 * Empty Time lists the day's open slots. A listed Time is the same read the club
 * page sends when a visitor taps that hour, and returns "מקומות נותרו" for it.
 * Never sends Action, SUBMIT_CONFIG, or saveCapacity.
 */
import {
  bookingActionsBody,
  isReadOnlyBookingBody,
  parsePublicSignupHtml,
  productPageUrl,
  PUBLIC_ACTIVITIES,
  remainingSpotsFromHtml,
  type ActivityKey,
  type OpenTime,
} from "@/lib/welcomeChat/publicAvailability";
import { dateInTimeZone, JERUSALEM_TZ } from "@/lib/scubacloud/parseSummary";

export type DiveSlot = {
  time: string;
  /** Live SCUBACLOUD remaining spots, or null when the page gave no count. */
  free: number | null;
};

export type DiveDay = {
  activity: ActivityKey;
  date: string;
  times: string[];
  slots?: DiveSlot[];
};

const CACHE_MS = 12 * 60 * 1000;
const TIMEOUT_MS = 12_000;
const MAX_SPAN_DAYS = 45;
const CONCURRENCY = 4;
const ACTIVITIES: ActivityKey[] = ["intro", "refresher", "guided"];

type CacheEntry = { at: number; days: DiveDay[] };
const rangeCache = new Map<string, CacheEntry>();
const inflight = new Map<string, Promise<DiveDay[]>>();

type FetchLike = (input: string, init?: RequestInit) => Promise<Response>;

function baseUrl(): string {
  return (process.env.SCUBACLOUD_PUBLIC_BASE_URL || "https://deepsiam.club").replace(/\/+$/, "");
}

function cookieHeader(headers: Headers): string {
  const list = typeof headers.getSetCookie === "function" ? headers.getSetCookie() : [];
  const fromHeader = headers.get("set-cookie");
  const entries = list.length ? list : fromHeader ? [fromHeader] : [];
  return entries
    .map(entry => entry.split(";", 1)[0])
    .filter(Boolean)
    .join("; ");
}

const DAY = 86_400_000;
const toUtc = (iso: string) => {
  const [y, m, d] = iso.split("-").map(Number);
  return Date.UTC(y, m - 1, d);
};
const fromUtc = (ms: number) => new Date(ms).toISOString().slice(0, 10);

export function eachDate(from: string, to: string): string[] {
  const out: string[] = [];
  for (let t = toUtc(from); t <= toUtc(to); t += DAY) out.push(fromUtc(t));
  return out;
}

export function validDiveRange(from: string, to: string, today: string): boolean {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(from) || !/^\d{4}-\d{2}-\d{2}$/.test(to)) return false;
  if (from > to) return false;
  const span = Math.round((toUtc(to) - toUtc(from)) / DAY) + 1;
  if (span < 1 || span > MAX_SPAN_DAYS) return false;
  if (to < today) return false;
  return true;
}

async function mapPool<T, R>(items: T[], limit: number, fn: (item: T) => Promise<R>): Promise<R[]> {
  const out: R[] = new Array(items.length);
  let next = 0;
  async function worker() {
    while (next < items.length) {
      const idx = next;
      next += 1;
      out[idx] = await fn(items[idx]);
    }
  }
  await Promise.all(Array.from({ length: Math.min(limit, items.length) }, () => worker()));
  return out;
}

async function postBookingHtml(
  productId: string,
  date: string,
  time: string,
  cookie: string,
  fetchImpl: FetchLike,
): Promise<string> {
  const body = bookingActionsBody(productId, date, time);
  if (!isReadOnlyBookingBody(body)) throw new Error("refusing a non-read-only availability request");
  const posted = await fetchImpl(`${baseUrl()}/fetch`, {
    method: "POST",
    headers: {
      Accept: "application/json, text/javascript, */*; q=0.01",
      "Content-Type": "application/x-www-form-urlencoded; charset=UTF-8",
      "X-Requested-With": "XMLHttpRequest",
      Origin: baseUrl(),
      Referer: productPageUrl(productId),
      "User-Agent": "Mozilla/5.0 (compatible; Eilat360Calendar/1.0)",
      ...(cookie ? { Cookie: cookie } : {}),
    },
    body,
    cache: "no-store",
    redirect: "follow",
    signal: AbortSignal.timeout(TIMEOUT_MS),
  });
  if (!posted.ok) throw new Error("public availability " + posted.status);
  const payload = (await posted.json()) as { Result?: unknown };
  if (typeof payload.Result !== "string" || !payload.Result.trim()) throw new Error("public availability returned no times");
  return payload.Result;
}

async function loadDayHtml(
  productId: string,
  date: string,
  pageHtml: string,
  pageDate: string | null,
  cookie: string,
  fetchImpl: FetchLike,
): Promise<string> {
  const parsed = parsePublicSignupHtml(pageHtml);
  if (pageDate === date && (parsed.times.length > 0 || parsed.soldOut)) return pageHtml;
  return postBookingHtml(productId, date, "", cookie, fetchImpl);
}

async function slotsWithRemaining(
  productId: string,
  date: string,
  html: string,
  cookie: string,
  fetchImpl: FetchLike,
): Promise<DiveSlot[]> {
  const parsed = parsePublicSignupHtml(html);
  const slots: DiveSlot[] = [];
  const seen = new Set<string>();
  for (const slot of parsed.times as OpenTime[]) {
    if (seen.has(slot.time)) continue;
    seen.add(slot.time);
    let free = slot.free;
    if (free == null) {
      try {
        const slotHtml = await postBookingHtml(productId, date, slot.time, cookie, fetchImpl);
        const selected = parsePublicSignupHtml(slotHtml).times.find(item => item.time === slot.time);
        free = selected?.free ?? remainingSpotsFromHtml(slotHtml);
      } catch {
        free = null;
      }
    }
    slots.push({ time: slot.time, free });
  }
  return slots.sort((a, b) => a.time.localeCompare(b.time));
}

async function loadActivityRange(
  activity: ActivityKey,
  dates: string[],
  fetchImpl: FetchLike,
): Promise<DiveDay[]> {
  const productId = PUBLIC_ACTIVITIES[activity].productId;
  const page = await fetchImpl(productPageUrl(productId), {
    headers: { Accept: "text/html", "User-Agent": "Mozilla/5.0 (compatible; Eilat360Calendar/1.0)" },
    cache: "no-store",
    redirect: "follow",
    signal: AbortSignal.timeout(TIMEOUT_MS),
  });
  if (!page.ok) throw new Error("public signup page " + page.status);
  const pageHtml = await page.text();
  const pageDate = parsePublicSignupHtml(pageHtml).date;
  const cookie = cookieHeader(page.headers);
  const days: DiveDay[] = [];
  await mapPool(dates, CONCURRENCY, async date => {
    try {
      const html = await loadDayHtml(productId, date, pageHtml, pageDate, cookie, fetchImpl);
      const slots = await slotsWithRemaining(productId, date, html, cookie, fetchImpl);
      const times = slots.map(slot => slot.time);
      if (times.length) days.push({ activity, date, times, slots });
    } catch {
      // Skip a single day if the public page is momentarily unavailable.
    }
  });
  return days.sort((a, b) => a.date.localeCompare(b.date) || a.activity.localeCompare(b.activity));
}

/** Open dive slots for intro, refresher and guided dives in [from, to]. */
export async function loadDiveAvailability(
  from: string,
  to: string,
  now: Date = new Date(),
  fetchImpl: FetchLike = fetch,
): Promise<{ today: string; days: DiveDay[]; synced: boolean }> {
  const today = dateInTimeZone(now, JERUSALEM_TZ);
  const start = from < today ? today : from;
  if (!validDiveRange(start, to, today)) return { today, days: [], synced: false };
  const key = start + "|" + to;
  const hit = rangeCache.get(key);
  if (hit && Date.now() - hit.at < CACHE_MS) return { today, days: hit.days, synced: true };
  const pending = inflight.get(key);
  if (pending) {
    try {
      return { today, days: await pending, synced: true };
    } catch {
      return { today, days: hit?.days ?? [], synced: !!hit };
    }
  }
  const dates = eachDate(start, to);
  const job = (async () => {
    const chunks = await Promise.all(ACTIVITIES.map(activity => loadActivityRange(activity, dates, fetchImpl)));
    const days = chunks.flat().sort((a, b) => a.date.localeCompare(b.date) || a.activity.localeCompare(b.activity));
    rangeCache.set(key, { at: Date.now(), days });
    return days;
  })().finally(() => inflight.delete(key));
  inflight.set(key, job);
  try {
    return { today, days: await job, synced: true };
  } catch {
    if (hit) return { today, days: hit.days, synced: true };
    return { today, days: [], synced: false };
  }
}

export function clearDiveCalendarCacheForTests(): void {
  rangeCache.clear();
  inflight.clear();
}
