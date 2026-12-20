/**
 * Read-only course start times for /deepsiam/calendar, from SCUBACLOUD public
 * signup pages. Course pages show "עדיין יש מקום!" without a numeric remaining
 * count, so free stays null unless "מקומות נותרו: N" is actually present.
 * Never sends Action, SUBMIT_CONFIG, or saveCapacity.
 */
import {
  bookingActionsBody,
  isReadOnlyBookingBody,
  parsePublicSignupHtml,
  productPageUrl,
  remainingSpotsFromHtml,
} from "@/lib/welcomeChat/publicAvailability";
import { publicCourseCalendar, type PublicCourseEvent } from "@/lib/welcomeChat/courseCalendar";
import { dateInTimeZone, JERUSALEM_TZ } from "@/lib/scubacloud/parseSummary";
import { eachDate } from "./calendarDives";

export type CourseSlot = { time: string; free: number | null };

export type CourseDay = {
  k: string;
  date: string;
  times: string[];
  slots: CourseSlot[];
};

/** Public SCUBACLOUD product ids for calendar courses that have a signup page. */
export const COURSE_PRODUCTS: Record<string, string> = {
  ow12: "771",
  ow1: "772",
  ow2: "773",
  buoyancy: "777",
  nav: "778",
  scooter: "779",
  night: "780",
  wreck: "783",
  nitrox: "788",
  idc: "790",
  dm: "791",
  ai: "792",
  ccr: "796",
  sidemount: "797",
  rescue: "1203",
  search: "1240",
};

const CACHE_MS = 12 * 60 * 1000;
const TIMEOUT_MS = 12_000;
const CONCURRENCY = 3;

type CacheEntry = { at: number; days: CourseDay[] };
const rangeCache = new Map<string, CacheEntry>();
const inflight = new Map<string, Promise<CourseDay[]>>();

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

async function loadCourseDay(
  key: string,
  date: string,
  fetchImpl: FetchLike,
): Promise<CourseDay | null> {
  const productId = COURSE_PRODUCTS[key];
  if (!productId) return null;
  const page = await fetchImpl(productPageUrl(productId), {
    headers: { Accept: "text/html", "User-Agent": "Mozilla/5.0 (compatible; Eilat360Calendar/1.0)" },
    cache: "no-store",
    redirect: "follow",
    signal: AbortSignal.timeout(TIMEOUT_MS),
  });
  if (!page.ok) throw new Error("public signup page " + page.status);
  const pageHtml = await page.text();
  const parsedPage = parsePublicSignupHtml(pageHtml);
  const cookie = cookieHeader(page.headers);
  const html =
    parsedPage.date === date && (parsedPage.times.length > 0 || parsedPage.soldOut)
      ? pageHtml
      : await postBookingHtml(productId, date, "", cookie, fetchImpl);
  const parsed = parsePublicSignupHtml(html);
  if (!parsed.times.length) return null;
  const slots: CourseSlot[] = [];
  for (const slot of parsed.times) {
    let free = slot.free ?? remainingSpotsFromHtml(html);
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
  slots.sort((a, b) => a.time.localeCompare(b.time));
  return { k: key, date, times: slots.map(slot => slot.time), slots };
}

function startsInRange(events: PublicCourseEvent[], from: string, to: string): Array<{ k: string; date: string }> {
  const seen = new Set<string>();
  const out: Array<{ k: string; date: string }> = [];
  for (const event of events) {
    if (!COURSE_PRODUCTS[event.k]) continue;
    if (event.s < from || event.s > to) continue;
    const id = event.k + "|" + event.s;
    if (seen.has(id)) continue;
    seen.add(id);
    out.push({ k: event.k, date: event.s });
  }
  return out;
}

export async function loadCourseAvailability(
  from: string,
  to: string,
  now: Date = new Date(),
  fetchImpl: FetchLike = fetch,
  events?: PublicCourseEvent[],
): Promise<{ today: string; days: CourseDay[]; synced: boolean }> {
  const today = dateInTimeZone(now, JERUSALEM_TZ);
  const start = from < today ? today : from;
  if (!/^\d{4}-\d{2}-\d{2}$/.test(start) || !/^\d{4}-\d{2}-\d{2}$/.test(to) || start > to) {
    return { today, days: [], synced: false };
  }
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
  const job = (async () => {
    const calendar = events ?? (await publicCourseCalendar(now)).ev;
    const starts = startsInRange(calendar, start, to);
    const loaded = await mapPool(starts, CONCURRENCY, async item => {
      try {
        return await loadCourseDay(item.k, item.date, fetchImpl);
      } catch {
        return null;
      }
    });
    const days = loaded.filter((day): day is CourseDay => !!day).sort((a, b) => a.date.localeCompare(b.date) || a.k.localeCompare(b.k));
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

export function clearCourseCalendarCacheForTests(): void {
  rangeCache.clear();
  inflight.clear();
}

export function courseDatesInRange(from: string, to: string): string[] {
  return eachDate(from, to);
}
