/**
 * Diver lodging (וילת הצוללים) live availability for the welcome chat.
 *
 * Source: the SCUBACLOUD CMS lodging calendar (/he/CMS/DivingSchool/Lodging/) read with the site's existing
 * CMS login (SCUBACLOUD_USERNAME / SCUBACLOUD_PASSWORD, server environment only). Approved by the owner
 * on 17.12.2026 for read-only use.
 *
 * Only the calendar's own display requests are sent: CalendarMode=WEEK and SelectedDate=YYYY-MM-DD with
 * View=_CMS\DivingSchool\Lodging, Display=Home. They change only the week shown inside this server's own
 * login session. Nothing is booked, held, edited or saved, no modal is opened and no form is submitted.
 *
 * A bed is taken for night D when a reservation bar on that bed overlaps D 14:00 to D+1 10:00.
 * The stay is available when enough villa beds are free on every night of the stay.
 * Per-night prices come from the public storefront pages (no login); no stay total is computed here.
 */
import { postCmsFetchForm, isCmsLoginConfigured } from "@/lib/scubacloud/cmsClient";

const VILLA_ASSET = "Category_15";
const LODGING_REFERER = "https://deepsiam.club/he/CMS/DivingSchool/Lodging/";
const BASE_FORM = { View: "_CMS\\DivingSchool\\Lodging", Display: "Home", InputFor: "DivingLodgingDataCalendarBody" };
const CACHE_MS = 2 * 60 * 1000;
const PRICE_CACHE_MS = 30 * 60 * 1000;
const TIMEOUT_MS = 12_000;

export type DiverBedsResult = { ok: true; freeBeds: number; totalBeds: number } | { ok: false };

type Bar = { bed: string; start: number; end: number };
export type ParsedWeek = { firstDay: string; days: number; beds: string[]; bars: Bar[] };

function addDays(iso: string, days: number): string {
  const [y, m, d] = iso.split("-").map(Number);
  return new Date(Date.UTC(y, m - 1, d + days)).toISOString().slice(0, 10);
}

function weekStart(iso: string): string {
  const [y, m, d] = iso.split("-").map(Number);
  const dow = new Date(Date.UTC(y, m - 1, d)).getUTCDay();
  return addDays(iso, -dow);
}

function daysBetween(a: string, b: string): number {
  return Math.round((Date.parse(b + "T00:00:00Z") - Date.parse(a + "T00:00:00Z")) / 86400000);
}

/**
 * Parse one WEEK response of the lodging calendar. Bars are positioned with left/width percent from the
 * left edge while days run right to left, so day offsets are measured from the right edge.
 */
export function parseLodgingWeek(payload: Record<string, unknown>, expectedStart: string): ParsedWeek | null {
  const datesHtml = typeof payload.TimelineDates === "string" ? payload.TimelineDates : "";
  const body = typeof payload.TimelineBody === "string" ? payload.TimelineBody : "";
  if (payload.NewTimelineModeClass !== "mode_WEEK" || !datesHtml || !body) return null;
  const days = Array.from(datesHtml.matchAll(/class="TLHDay[^"]*">[^<]*?(\d{1,2})\/(\d{1,2})\s*</g)).map(m => [Number(m[1]), Number(m[2])]);
  if (days.length !== 7) return null;
  const [, em, ed] = expectedStart.split("-").map(Number);
  if (days[0][0] !== ed || days[0][1] !== em) return null;
  const beds: string[] = [];
  const bars: Bar[] = [];
  let room: string | null = null;
  let asset: string | null = null;
  for (const m of Array.from(body.matchAll(/<div\b[^>]*>/g))) {
    const tag = m[0];
    if (/bedPlaceholder/.test(tag)) {
      asset = /data-asset="([^"]+)"/.exec(tag)?.[1] ?? null;
      room = /data-room="([^"]+)"/.exec(tag)?.[1] ?? null;
      const bed = /data-bed="([^"]+)"/.exec(tag)?.[1];
      if (asset === VILLA_ASSET && room && bed) beds.push(room + ":" + bed);
      continue;
    }
    if (!/class="TimelineEventElement[\s"]/.test(tag)) continue;
    if (asset !== VILLA_ASSET || !room) continue;
    const style = (/style="([^"]*)"/.exec(tag)?.[1] ?? "").replace(/\s+/g, " ");
    const w = Number(/width:\s*([\d.]+)%/.exec(style)?.[1]);
    const l = Number(/left:\s*([\d.]+)%/.exec(style)?.[1]);
    const top = Number(/top:\s*(\d+)px/.exec(style)?.[1]);
    if (!Number.isFinite(w) || !Number.isFinite(l) || !Number.isFinite(top)) return null;
    const bed = room + ":" + String(Math.floor(top / 30) + 1);
    bars.push({ bed, start: ((100 - l - w) * 7) / 100, end: ((100 - l) * 7) / 100 });
  }
  if (!beds.length) return null;
  return { firstDay: expectedStart, days: 7, beds, bars };
}

/** Beds of the villa that are taken on the given night (day index inside the week, 0 = Sunday). */
export function takenBeds(week: ParsedWeek, dayIndex: number): Set<string> {
  const from = dayIndex + 14 / 24;
  const to = dayIndex + 1 + 10 / 24;
  const eps = 0.001;
  return new Set(week.bars.filter(b => b.start < to - eps && b.end > from + eps).map(b => b.bed));
}

let queue: Promise<unknown> = Promise.resolve();
function serial<T>(job: () => Promise<T>): Promise<T> {
  const next = queue.then(job, job);
  queue = next.catch(() => undefined);
  return next;
}

const cache = new Map<string, { at: number; value: DiverBedsResult }>();

async function fetchWeek(start: string): Promise<ParsedWeek | null> {
  await postCmsFetchForm({ ...BASE_FORM, CalendarMode: "WEEK" }, LODGING_REFERER);
  const payload = await postCmsFetchForm({ ...BASE_FORM, SelectedDate: start }, LODGING_REFERER);
  return parseLodgingWeek(payload, start);
}

function withTimeout<T>(p: Promise<T>, ms: number): Promise<T> {
  return new Promise<T>((resolve, reject) => {
    const t = setTimeout(() => reject(new Error("timeout")), ms);
    p.then(v => { clearTimeout(t); resolve(v); }, e => { clearTimeout(t); reject(e); });
  });
}

/** Free villa beds on every night of the stay (same bed for the whole stay). */
export async function diverLodgingBeds(checkIn: string, checkOut: string): Promise<DiverBedsResult> {
  const nights = daysBetween(checkIn, checkOut);
  if (!isCmsLoginConfigured() || nights < 1 || nights > 30) return { ok: false };
  const key = checkIn + "|" + checkOut;
  const hit = cache.get(key);
  if (hit && Date.now() - hit.at < CACHE_MS) return hit.value;
  try {
    const value = await withTimeout(serial(async (): Promise<DiverBedsResult> => {
      let allBeds: string[] | null = null;
      const taken = new Set<string>();
      const weeks = new Map<string, ParsedWeek>();
      for (let n = 0; n < nights; n += 1) {
        const night = addDays(checkIn, n);
        const start = weekStart(night);
        let week = weeks.get(start);
        if (!week) {
          const parsed = await fetchWeek(start);
          if (!parsed) return { ok: false };
          week = parsed;
          weeks.set(start, week);
          if (!allBeds) allBeds = week.beds;
        }
        for (const bed of Array.from(takenBeds(week, daysBetween(start, night)))) taken.add(bed);
      }
      if (!allBeds) return { ok: false };
      const free = allBeds.filter(b => !taken.has(b)).length;
      return { ok: true, freeBeds: free, totalBeds: allBeds.length };
    }), TIMEOUT_MS * 2);
    if (value.ok) cache.set(key, { at: Date.now(), value });
    return value;
  } catch {
    return { ok: false };
  }
}

// ---------- public per-night prices (storefront, no login) ----------

export type DiverPrice = { label: string; price: number; listPrice: number | null; url: string };

export const DIVER_PAGES = [
  { label: "לינת צוללים זהב", page: "https://deepsiam.co.il/he/promotions/Divers-Lodging/manual-signup.html" },
  { label: "לינת צוללים חיסכון", page: "https://deepsiam.co.il/he/promotions/Divers-Lodging/PricelistItem5998570392884.html" },
] as const;

export function parseStorePrice(html: string): { price: number; listPrice: number | null } | null {
  const block = /class="aPPricing"[\s\S]*?class="clear_both"/.exec(html)?.[0];
  if (!block) return null;
  const nums = Array.from(block.matchAll(/₪\s*([\d,]+(?:\.\d+)?)/g)).map(m => Number(m[1].replace(/,/g, "")));
  const newer = /aP-new-price[\s\S]*?₪\s*([\d,]+(?:\.\d+)?)/.exec(block);
  const older = /aP-old-price[\s\S]*?₪\s*([\d,]+(?:\.\d+)?)/.exec(block);
  const price = newer ? Number(newer[1].replace(/,/g, "")) : nums[0];
  if (!price || !Number.isFinite(price)) return null;
  return { price, listPrice: older ? Number(older[1].replace(/,/g, "")) : null };
}

let priceCache: { at: number; value: DiverPrice[] } | null = null;

export async function diverPrices(): Promise<DiverPrice[]> {
  if (priceCache && Date.now() - priceCache.at < PRICE_CACHE_MS) return priceCache.value;
  const out: DiverPrice[] = [];
  await Promise.all(DIVER_PAGES.map(async (p, i) => {
    try {
      const res = await fetch(p.page, { cache: "no-store", signal: AbortSignal.timeout(8000) });
      if (!res.ok) return;
      const parsed = parseStorePrice(await res.text());
      if (parsed) out[i] = { label: p.label, price: parsed.price, listPrice: parsed.listPrice, url: p.page + "?execute=addToCart" };
    } catch {
      /* no price line for this page */
    }
  }));
  const value = out.filter(Boolean);
  if (value.length === DIVER_PAGES.length) priceCache = { at: Date.now(), value };
  return value;
}
