/**
 * Read-only SCUBACLOUD CMS adapter.
 *
 * Allowed traffic: the login POST and GET/read-only /fetch requests used by
 * the Finances Summary report. Never call saveFilters, never submit create/
 * edit/delete/booking forms, never persist credentials.
 *
 * Session cookies are kept in memory only, for a few minutes.
 * Summary reports are cached in memory, de-duplicated in flight, and stored
 * in the Next.js Data Cache when that runtime is available.
 * Each concurrent summary uses its own read-only login cookie jar so PHP
 * session locking cannot serialize YTD / today / comparison reports.
 * Deep Desert Receivables (open debtors) uses a dedicated jar so a concurrent
 * Deep Siam SelectNode cannot flip the PHP session mid-flight.
 */
import {
  JERUSALEM_TZ,
  dateInTimeZone,
  mapRequestedIncomeCategories,
  parseFinanceSummaryHtml,
  previousInclusiveRange,
  previousYearToDateRange,
  terminalsWithActivity,
  normalizeCategoryTitle,
  yearToDateRange,
  type ParsedFinanceSummary,
} from "./parseSummary";
import type { ScubacloudDashboard } from "./types";

const ENV_USERNAME = "SCUBACLOUD_USERNAME";
const ENV_PASSWORD = "SCUBACLOUD_PASSWORD";
const ENV_BASE = "SCUBACLOUD_BASE_URL";
const ENV_SITE = "SCUBACLOUD_SITE";
const DEFAULT_BASE = "https://deepsiam.club";
const DEFAULT_SITE = "deep_siam";
/** SCUBACLOUD site of the Deep Desert terminal (deepdesert.club) on the same account. */
const DEEP_DESERT_SITE = "deep_desert";
const DEFAULT_SESSION_JAR = "default";
/** Isolated login jar for Deep Desert Finances/Receivables (open debtors). */
export const CMS_DEEP_DESERT_RECEIVABLES_JAR = "deep-desert-receivables";
const SESSION_TTL_MS = 8 * 60 * 1000;
const REQUEST_TIMEOUT_MS = 45_000;
const REQUIRED_SUMMARY_TIMEOUT_MS = 35_000;
const OPTIONAL_SUMMARY_TIMEOUT_MS = 25_000;
const MAX_SUMMARY_JARS = 12;
const SUMMARY_JAR_PREFIX = "summary-";
const PAST_SUMMARY_TTL_MS = 6 * 60 * 60 * 1000;
const YTD_SUMMARY_TTL_MS = 5 * 60 * 1000;
const CURRENT_SUMMARY_TTL_MS = 2 * 60 * 1000;
const UA =
  "Mozilla/5.0 (compatible; MyMessagesStatistics/1.0; +https://www.0542444505.com)";

const SUMMARY_VIEW = "\\_CMS\\Finances\\Summary";

type CookieMap = Record<string, string>;

type CachedSession = {
  cookies: CookieMap;
  expiresAt: number;
};

type SessionJar = {
  cached: CachedSession | null;
  inflight: Promise<CookieMap> | null;
};

type CachedSummary = {
  parsed: ParsedFinanceSummary;
  expiresAt: number;
};

const sessionJars = new Map<string, SessionJar>();
const summaryCache = new Map<string, CachedSummary>();
const inflightSummaries = new Map<string, Promise<ParsedFinanceSummary>>();
const freeSummaryJars: string[] = [];
const busySummaryJars = new Set<string>();
const summaryJarWaiters: Array<(jarKey: string) => void> = [];
let summaryJarSeq = 0;

let testNowMs: number | null = null;

function nowMs(): number {
  return testNowMs ?? Date.now();
}

function sessionJar(key: string): SessionJar {
  let jar = sessionJars.get(key);
  if (!jar) {
    jar = { cached: null, inflight: null };
    sessionJars.set(key, jar);
  }
  return jar;
}

function clearSessionJar(key: string): void {
  const jar = sessionJars.get(key);
  if (!jar) return;
  jar.cached = null;
  jar.inflight = null;
}

function resetSummaryJarPool(): void {
  summaryJarSeq = 0;
  freeSummaryJars.length = 0;
  busySummaryJars.clear();
  summaryJarWaiters.length = 0;
}

/**
 * PHP serializes requests that share one PHPSESSID. Hand each in-flight
 * summary its own read-only login jar so reports run in parallel.
 */
function acquireSummaryJar(): Promise<string> {
  const free = freeSummaryJars.pop();
  if (free) {
    busySummaryJars.add(free);
    return Promise.resolve(free);
  }
  if (summaryJarSeq < MAX_SUMMARY_JARS) {
    const key = `${SUMMARY_JAR_PREFIX}${summaryJarSeq}`;
    summaryJarSeq += 1;
    busySummaryJars.add(key);
    return Promise.resolve(key);
  }
  return new Promise(resolve => {
    summaryJarWaiters.push(resolve);
  });
}

function releaseSummaryJar(jarKey: string): void {
  busySummaryJars.delete(jarKey);
  const waiter = summaryJarWaiters.shift();
  if (waiter) {
    busySummaryJars.add(jarKey);
    waiter(jarKey);
    return;
  }
  freeSummaryJars.push(jarKey);
}

async function withSummaryJar<T>(fn: (jarKey: string) => Promise<T>): Promise<T> {
  const jarKey = await acquireSummaryJar();
  try {
    return await fn(jarKey);
  } finally {
    releaseSummaryJar(jarKey);
  }
}

function canUseNextDataCache(): boolean {
  return Boolean(process.env.NEXT_RUNTIME);
}

/** Seconds for Next.js `unstable_cache` revalidate, matching the in-memory TTLs. */
export function summaryCacheRevalidateSeconds(from: string, to: string, today: string): number {
  return Math.round(summaryCacheTtlMs(from, to, today) / 1000);
}

/** TTL for a cached UpdateSummaryReport, using Israel calendar dates. */
export function summaryCacheTtlMs(from: string, to: string, today: string): number {
  if (to < today) return PAST_SUMMARY_TTL_MS;
  const yearStart = `${today.slice(0, 4)}-01-01`;
  if (from === yearStart && from !== to && to >= today) return YTD_SUMMARY_TTL_MS;
  return CURRENT_SUMMARY_TTL_MS;
}

export function setCmsNowForTests(now: number | null): void {
  testNowMs = now;
}

function timeoutForSummary(optional: boolean): number {
  return optional ? OPTIONAL_SUMMARY_TIMEOUT_MS : REQUIRED_SUMMARY_TIMEOUT_MS;
}

function readEnv(name: string): string {
  return (process.env[name] || "").trim();
}

export function isCmsLoginConfigured(): boolean {
  return Boolean(readEnv(ENV_USERNAME) && readEnv(ENV_PASSWORD));
}

export function missingCmsLoginConfig(): string[] {
  const missing: string[] = [];
  if (!readEnv(ENV_USERNAME)) missing.push(ENV_USERNAME);
  if (!readEnv(ENV_PASSWORD)) missing.push(ENV_PASSWORD);
  return missing;
}

function baseUrl(): string {
  return (readEnv(ENV_BASE) || DEFAULT_BASE).replace(/\/+$/, "");
}

function siteName(): string {
  return readEnv(ENV_SITE) || DEFAULT_SITE;
}

function cookieHeader(cookies: CookieMap): string {
  return Object.entries(cookies)
    .map(([name, value]) => `${name}=${value}`)
    .join("; ");
}

function storeSetCookies(cookies: CookieMap, headers: Headers): void {
  const setCookies =
    typeof headers.getSetCookie === "function"
      ? headers.getSetCookie()
      : headers.get("set-cookie")
        ? [headers.get("set-cookie") as string]
        : [];
  for (const entry of setCookies) {
    const pair = entry.split(";", 1)[0];
    const eq = pair.indexOf("=");
    if (eq <= 0) continue;
    const name = pair.slice(0, eq).trim();
    const value = pair.slice(eq + 1);
    if (name) cookies[name] = value;
  }
}

async function cmsRequest(
  path: string,
  init: {
    method?: "GET" | "POST";
    cookies: CookieMap;
    form?: Record<string, string>;
    referer?: string;
    accept?: string;
    timeoutMs?: number;
  },
): Promise<{ status: number; headers: Headers; text: string }> {
  const url = `${baseUrl()}${path.startsWith("/") ? path : `/${path}`}`;
  const headers: Record<string, string> = {
    "User-Agent": UA,
    Accept: init.accept || "text/html,application/json;q=0.9,*/*;q=0.8",
    Origin: baseUrl(),
    Referer: init.referer || `${baseUrl()}/he/CMS/`,
  };
  const cookie = cookieHeader(init.cookies);
  if (cookie) headers.Cookie = cookie;
  let body: string | undefined;
  if (init.form) {
    headers["Content-Type"] = "application/x-www-form-urlencoded; charset=UTF-8";
    headers["X-Requested-With"] = "XMLHttpRequest";
    body = new URLSearchParams(init.form).toString();
  }
  const response = await fetch(url, {
    method: init.method || (init.form ? "POST" : "GET"),
    headers,
    body,
    cache: "no-store",
    redirect: "follow",
    signal: AbortSignal.timeout(init.timeoutMs || REQUEST_TIMEOUT_MS),
  });
  storeSetCookies(init.cookies, response.headers);
  const text = await response.text();
  return { status: response.status, headers: response.headers, text };
}

function extractLoginFields(html: string): Record<string, string> {
  const form = html.match(/<form[^>]*id="StaticLoginForm"[^>]*>[\s\S]*?<\/form>/i);
  if (!form) {
    throw new Error("SCUBACLOUD login form was not found");
  }
  const fields: Record<string, string> = {};
  const inputRe = /<input\b[^>]*>/gi;
  let input: RegExpExecArray | null;
  while ((input = inputRe.exec(form[0]))) {
    const tag = input[0];
    const name = tag.match(/\bname="([^"]+)"/i)?.[1];
    const type = (tag.match(/\btype="([^"]+)"/i)?.[1] || "").toLowerCase();
    const value = tag.match(/\bvalue="([^"]*)"/i)?.[1] ?? "";
    if (name && type !== "submit") fields[name] = value;
  }
  return fields;
}

function looksLikeSecondFactor(payload: unknown, html: string): boolean {
  const text = `${typeof payload === "object" && payload ? JSON.stringify(payload) : ""} ${html}`.toLowerCase();
  return (
    /one[- ]time|verification code|two[- ]factor|\b2fa\b|otp|authenticator/.test(text) ||
    /קוד\s*אימות|קוד\s*חד\s*פעמי|אימות\s*דו\s*שלבי|קוד\s*בן\s*4/.test(html)
  );
}

async function login(): Promise<CookieMap> {
  const username = readEnv(ENV_USERNAME);
  const password = readEnv(ENV_PASSWORD);
  if (!username || !password) {
    throw new Error("SCUBACLOUD login is not configured");
  }
  const cookies: CookieMap = {};
  const loginPage = await cmsRequest("/he/CMS/", { cookies });
  if (loginPage.status >= 400) {
    throw new Error(`SCUBACLOUD login page failed with status ${loginPage.status}`);
  }
  if (looksLikeSecondFactor(null, loginPage.text)) {
    throw new Error("SCUBACLOUD login requires a second factor or forms code");
  }
  const fields = extractLoginFields(loginPage.text);
  fields.username = username;
  fields.password = password;
  fields.login = "true";
  const posted = await cmsRequest("/fetch", {
    method: "POST",
    cookies,
    form: fields,
    referer: `${baseUrl()}/he/CMS/`,
    accept: "application/json, text/javascript, */*; q=0.01",
  });
  let payload: Record<string, unknown> | null = null;
  try {
    payload = JSON.parse(posted.text) as Record<string, unknown>;
  } catch {
    payload = null;
  }
  if (looksLikeSecondFactor(payload, posted.text)) {
    throw new Error("SCUBACLOUD login requires a second factor or forms code");
  }
  if (!payload || payload.userLoggedIn !== true) {
    throw new Error("SCUBACLOUD login was rejected");
  }
  if (!Object.keys(cookies).length) {
    throw new Error("SCUBACLOUD login did not return a session cookie");
  }
  return cookies;
}

async function getSession(jarKey: string = DEFAULT_SESSION_JAR): Promise<CookieMap> {
  const jar = sessionJar(jarKey);
  if (jar.cached && jar.cached.expiresAt > nowMs()) {
    return { ...jar.cached.cookies };
  }
  if (!jar.inflight) {
    jar.inflight = login()
      .then(cookies => {
        jar.cached = { cookies, expiresAt: nowMs() + SESSION_TTL_MS };
        return cookies;
      })
      .finally(() => {
        jar.inflight = null;
      });
  }
  return { ...(await jar.inflight) };
}

export function clearCmsSessionForTests(): void {
  sessionJars.clear();
  summaryCache.clear();
  inflightSummaries.clear();
  resetSummaryJarPool();
  testNowMs = null;
}

async function fetchSummaryHtml(
  cookies: CookieMap,
  from: string,
  to: string,
  site: string = siteName(),
  timeoutMs: number = REQUIRED_SUMMARY_TIMEOUT_MS,
): Promise<string> {
  const compareTo = String(Math.max(2000, Number(from.slice(0, 4)) - 1));
  const posted = await cmsRequest("/fetch", {
    method: "POST",
    cookies,
    referer: `${baseUrl()}/he/CMS/Dashboard/Summary/`,
    accept: "application/json, text/javascript, */*; q=0.01",
    timeoutMs,
    form: {
      View: SUMMARY_VIEW,
      Display: "ClientsideRequests",
      Action: "UpdateSummaryReport",
      "Payload[Site]": site,
      "Payload[Start]": from,
      "Payload[End]": to,
      "Payload[CompareTo]": compareTo,
    },
  });
  if (posted.status >= 400) {
    throw new Error(`SCUBACLOUD summary request failed with status ${posted.status}`);
  }
  let payload: Record<string, unknown>;
  try {
    payload = JSON.parse(posted.text) as Record<string, unknown>;
  } catch {
    throw new Error("SCUBACLOUD summary response was not JSON");
  }
  const result = payload.Result;
  if (typeof result !== "string" || !result.includes("הכנסות")) {
    throw new Error("SCUBACLOUD summary response did not include a report");
  }
  return result;
}

function isSessionError(error: unknown): boolean {
  const message = error instanceof Error ? error.message : "";
  return /login|session|not JSON|did not include a report|status 401|status 403/i.test(
    message,
  );
}

async function loadSummaryFresh(
  from: string,
  to: string,
  allowRetry: boolean,
  site: string,
  timeoutMs: number,
  jarKey: string,
): Promise<ParsedFinanceSummary> {
  const cookies = await getSession(jarKey);
  try {
    const html = await fetchSummaryHtml(cookies, from, to, site, timeoutMs);
    const parsed = parseFinanceSummaryHtml(html);
    if (!parsed) throw new Error("SCUBACLOUD summary HTML could not be parsed");
    return parsed;
  } catch (error) {
    if (!allowRetry || !isSessionError(error)) throw error;
    clearSessionJar(jarKey);
    return loadSummaryFresh(from, to, false, site, timeoutMs, jarKey);
  }
}

async function loadSummaryUncached(
  from: string,
  to: string,
  allowRetry: boolean,
  site: string,
  timeoutMs: number,
): Promise<ParsedFinanceSummary> {
  return withSummaryJar(jarKey => loadSummaryFresh(from, to, allowRetry, site, timeoutMs, jarKey));
}

async function loadSummaryThroughDataCache(
  from: string,
  to: string,
  allowRetry: boolean,
  site: string,
  timeoutMs: number,
): Promise<ParsedFinanceSummary> {
  const today = dateInTimeZone(new Date(nowMs()), JERUSALEM_TZ);
  if (!canUseNextDataCache()) {
    return loadSummaryUncached(from, to, allowRetry, site, timeoutMs);
  }
  try {
    const { unstable_cache } = await import("next/cache");
    const cached = unstable_cache(
      () => loadSummaryUncached(from, to, allowRetry, site, timeoutMs),
      ["scubacloud-summary", site, from, to],
      { revalidate: summaryCacheRevalidateSeconds(from, to, today) },
    );
    return await cached();
  } catch (error) {
    const message = error instanceof Error ? error.message : "";
    if (/incrementalCache|static generation store|unstable_cache/i.test(message)) {
      return loadSummaryUncached(from, to, allowRetry, site, timeoutMs);
    }
    throw error;
  }
}

async function loadSummary(
  from: string,
  to: string,
  allowRetry = true,
  site: string = siteName(),
  optional = false,
): Promise<ParsedFinanceSummary> {
  const key = `${site}:${from}:${to}`;
  const cached = summaryCache.get(key);
  if (cached && cached.expiresAt > nowMs()) {
    return cached.parsed;
  }
  const pending = inflightSummaries.get(key);
  if (pending) return pending;

  const timeoutMs = timeoutForSummary(optional);
  const request = loadSummaryThroughDataCache(from, to, allowRetry, site, timeoutMs)
    .then(parsed => {
      const today = dateInTimeZone(new Date(nowMs()), JERUSALEM_TZ);
      summaryCache.set(key, {
        parsed,
        expiresAt: nowMs() + summaryCacheTtlMs(from, to, today),
      });
      return parsed;
    })
    .finally(() => {
      inflightSummaries.delete(key);
    });
  inflightSummaries.set(key, request);
  return request;
}

async function loadOptionalSummary(
  from: string,
  to: string,
  site: string = siteName(),
): Promise<ParsedFinanceSummary | null> {
  try {
    return await loadSummary(from, to, true, site, true);
  } catch {
    return null;
  }
}

function mapPeriod(
  current: ParsedFinanceSummary,
  previous: ParsedFinanceSummary | null,
): ScubacloudDashboard["period"] {
  const previousByName = new Map((previous?.terminals || []).map(t => [t.name, t.amount]));
  const previousIncome = new Map(
    mapRequestedIncomeCategories(previous?.categories || []).map(c => [c.name, c]),
  );
  return {
    revenue: { amount: current.income, previous: previous?.income ?? null },
    receipts: { amount: current.receipts, previous: previous?.receipts ?? null },
    receivables: { amount: current.receivables, previous: previous?.receivables ?? null },
    paymentMethods: current.paymentMethods,
    terminals: current.terminals.map(t => ({
      name: t.name,
      amount: t.amount,
      previous: previousByName.has(t.name) ? previousByName.get(t.name)! : null,
    })),
    incomeCategories: mapRequestedIncomeCategories(current.categories).map(c => ({
      name: c.name,
      amount: c.amount,
      previous: previousIncome.get(c.name)?.amount ?? null,
    })),
  };
}

export async function fetchCmsDashboard(params: {
  from: string;
  to: string;
}): Promise<ScubacloudDashboard> {
  if (!isCmsLoginConfigured()) {
    throw new Error("SCUBACLOUD login is not configured");
  }
  // Income totals are always year-to-date in Israel time, not the page date tabs.
  const ytd = yearToDateRange();
  const previousYtd = previousYearToDateRange();
  const today = dateInTimeZone(new Date(), JERUSALEM_TZ);
  const yesterdayRange = previousInclusiveRange(today, today);
  if (!yesterdayRange) {
    throw new Error("Could not compute yesterday for SCUBACLOUD");
  }
  if (!params.from || !params.to) {
    throw new Error("Invalid SCUBACLOUD date range");
  }

  const needed = new Map<string, { from: string; to: string }>();
  const add = (from: string, to: string) => needed.set(`${from}/${to}`, { from, to });
  add(ytd.from, ytd.to);
  add(previousYtd.from, previousYtd.to);
  add(today, today);
  add(yesterdayRange.from, yesterdayRange.to);
  add(params.from, params.to);
  // "קודם" per terminal: the period of the same length just before the picked one.
  const previousSelectedRange = previousInclusiveRange(params.from, params.to);
  if (previousSelectedRange) add(previousSelectedRange.from, previousSelectedRange.to);

  const requiredKeys = new Set([
    `${ytd.from}/${ytd.to}`,
    `${today}/${today}`,
    `${params.from}/${params.to}`,
  ]);
  const optionalRanges = Array.from(needed.values()).filter(
    range => !requiredKeys.has(`${range.from}/${range.to}`),
  );
  const requiredRanges = Array.from(needed.values()).filter(range =>
    requiredKeys.has(`${range.from}/${range.to}`),
  );

  const loaded = new Map<string, ParsedFinanceSummary | null>();
  // Each summary takes its own read-only session jar, so required and
  // historical reports run in parallel. Optional failures become null.
  const requiredLoad = Promise.all(
    requiredRanges.map(async range => {
      const parsed = await loadSummary(range.from, range.to);
      loaded.set(`${range.from}/${range.to}`, parsed);
    }),
  );
  const optionalLoad = Promise.all(
    optionalRanges.map(async range => {
      const parsed = await loadOptionalSummary(range.from, range.to);
      loaded.set(`${range.from}/${range.to}`, parsed);
    }),
  );
  const [, , deepDesert] = await Promise.all([
    requiredLoad,
    optionalLoad,
    loadDeepDesertYtd(ytd, previousYtd),
  ]);

  const ytdData = loaded.get(`${ytd.from}/${ytd.to}`) || null;
  const previousYtdData = loaded.get(`${previousYtd.from}/${previousYtd.to}`) || null;
  const todayData = loaded.get(`${today}/${today}`) || null;
  const yesterdayData = loaded.get(`${yesterdayRange.from}/${yesterdayRange.to}`) || null;
  const selected = loaded.get(`${params.from}/${params.to}`) || null;
  const previousSelected = previousSelectedRange
    ? loaded.get(`${previousSelectedRange.from}/${previousSelectedRange.to}`) || null
    : null;
  const previousTerminal = new Map((previousSelected?.terminals || []).map(t => [t.name, t.amount]));
  if (!ytdData || !todayData || !selected) {
    throw new Error("SCUBACLOUD summary was incomplete");
  }

  const period = mapPeriod(ytdData, previousYtdData);
  period.range = ytd;
  period.terminalsRange = { from: params.from, to: params.to };
  // By-terminal list follows the date the user picked, and hides idle terminals.
  period.terminals = terminalsWithActivity(selected.terminals).map(t => ({
    name: t.name,
    amount: t.amount,
    previous: previousSelected ? previousTerminal.get(t.name) ?? 0 : null,
  }));

  return {
    todayRevenue: {
      amount: todayData.receipts,
      currency: "ILS",
      updatedAt: new Date().toISOString(),
      previousSameTime: yesterdayData ? yesterdayData.receipts : null,
      dailyAverage: null,
      terminals: terminalsWithActivity(todayData.terminals),
    },
    period,
    conversion: selected.conversion,
    deepDesert,
  };
}

/**
 * Deep Desert year-to-date income, receipts and receivables vs the same period last year
 * (read-only summary report, the same one used for Deep Siam). Categories are listed in
 * SCUBACLOUD's order; categories with no income in either year are left out. A failure here
 * never breaks the Deep Siam numbers (returns null). Each report uses its own read-only
 * login cookie jar so PHP session locking cannot serialize the dashboard.
 */
/** Map Deep Desert YTD income, receipts and receivables, with last-year comparison. */
export function mapDeepDesertYtd(
  current: ParsedFinanceSummary,
  previous: ParsedFinanceSummary | null,
  ytd: { from: string; to: string },
): NonNullable<ScubacloudDashboard["deepDesert"]> {
  const prevByName = new Map((previous?.categories || []).map(c => [normalizeCategoryTitle(c.name), c.sales]));
  const names = Array.from(new Set([...current.categories, ...(previous?.categories || [])].map(c => normalizeCategoryTitle(c.name))));
  const curByName = new Map(current.categories.map(c => [normalizeCategoryTitle(c.name), c.sales]));
  return {
    revenue: { amount: current.income, previous: previous?.income ?? null },
    receipts: { amount: current.receipts, previous: previous?.receipts ?? null },
    receivables: { amount: current.receivables, previous: previous?.receivables ?? null },
    range: ytd,
    incomeCategories: names
      .map(name => ({ name, amount: curByName.get(name) ?? 0, previous: previous ? prevByName.get(name) ?? 0 : null }))
      .filter(c => c.amount !== 0 || (c.previous ?? 0) !== 0),
  };
}

async function loadDeepDesertYtd(
  ytd: { from: string; to: string },
  previousYtd: { from: string; to: string },
): Promise<ScubacloudDashboard["deepDesert"]> {
  try {
    const [current, previous] = await Promise.all([
      loadSummary(ytd.from, ytd.to, true, DEEP_DESERT_SITE),
      loadOptionalSummary(previousYtd.from, previousYtd.to, DEEP_DESERT_SITE),
    ]);
    return mapDeepDesertYtd(current, previous, ytd);
  } catch {
    return null;
  }
}

/**
 * Read-only CMS /fetch Action (Display=Home). Reuses the in-memory session.
 * Callers must not pass write actions such as saveFilters, setMode, useHere,
 * save*, create*, delete* or modify*.
 */
export async function postCmsHomeAction(
  params: {
    view: string;
    action: string;
    payload?: Record<string, string>;
    objectKey?: string;
    referer?: string;
  },
  allowRetry = true,
): Promise<Record<string, unknown>> {
  const cookies = await getSession();
  const objectKey = params.objectKey || Math.random().toString(36).substring(2, 12);
  const form: Record<string, string> = {
    View: params.view,
    Display: "Home",
    Action: params.action,
    ObjectKey: objectKey,
  };
  for (const [key, value] of Object.entries(params.payload || {})) {
    form[`Payload[${key}]`] = value;
  }
  try {
    const posted = await cmsRequest("/fetch", {
      method: "POST",
      cookies,
      form,
      referer: params.referer,
      accept: "application/json, text/javascript, */*; q=0.01",
    });
    if (posted.status >= 400) {
      throw new Error(`SCUBACLOUD ${params.action} failed with status ${posted.status}`);
    }
    let payload: Record<string, unknown>;
    try {
      payload = JSON.parse(posted.text) as Record<string, unknown>;
    } catch {
      throw new Error(`SCUBACLOUD ${params.action} response was not JSON`);
    }
    return payload;
  } catch (error) {
    if (!allowRetry || !isSessionError(error)) throw error;
    clearSessionJar(DEFAULT_SESSION_JAR);
    return postCmsHomeAction(params, false);
  }
}

export async function openCmsPage(path: string): Promise<void> {
  await fetchCmsPageHtml(path);
}

/** Read-only GET of a CMS page. Returns HTML. Never posts a form. */
export async function fetchCmsPageHtml(
  path: string,
  allowRetry = true,
  timeoutMs?: number,
  jarKey: string = DEFAULT_SESSION_JAR,
): Promise<string> {
  const cookies = await getSession(jarKey);
  try {
    const page = await cmsRequest(path, { cookies, timeoutMs });
    if (page.status >= 400) {
      throw new Error(`SCUBACLOUD page ${path} failed with status ${page.status}`);
    }
    if (/id="StaticLoginForm"/i.test(page.text) || /userLoggedIn["']?\s*:\s*false/.test(page.text)) {
      throw new Error("SCUBACLOUD page required a login (session)");
    }
    return page.text;
  } catch (error) {
    if (!allowRetry || !isSessionError(error)) throw error;
    clearSessionJar(jarKey);
    return fetchCmsPageHtml(path, false, timeoutMs, jarKey);
  }
}

/**
 * Read-only flat /fetch form post (no Payload[] wrapping), used by the
 * Reservations data set: SelectNode / SelectDate / LoadMore only change the
 * list view inside this server's own in-memory login session (not saved for
 * the user) and never modify reservations. Never pass saveFilters, setMode,
 * useHere or any save/create/delete/modify action here.
 */
export async function postCmsFetchForm(
  form: Record<string, string>,
  referer?: string,
  timeoutMs?: number,
  jarKey: string = DEFAULT_SESSION_JAR,
): Promise<Record<string, unknown>> {
  const action = form.Action || "";
  if (/^(save|set|use|create|delete|remove|modify|update|edit|add)/i.test(action)) {
    throw new Error(`SCUBACLOUD action ${action} is not allowed (read-only)`);
  }
  const cookies = await getSession(jarKey);
  const posted = await cmsRequest("/fetch", {
    method: "POST",
    cookies,
    form,
    referer,
    accept: "application/json, text/javascript, */*; q=0.01",
    timeoutMs,
  });
  if (posted.status >= 400) {
    throw new Error(`SCUBACLOUD ${action} failed with status ${posted.status}`);
  }
  try {
    return JSON.parse(posted.text) as Record<string, unknown>;
  } catch {
    throw new Error(`SCUBACLOUD ${action} response was not JSON (session)`);
  }
}

/**
 * Read-only render of a CMS modal (the same request the browser sends when a
 * modal opens). It only returns the modal's HTML. Never send a modal's
 * submit button (for example saveCapacity) or any Action field here.
 */
export async function fetchCmsModalHtml(
  params: {
    view: string;
    display: string;
    modalId: string;
    fields?: Record<string, string>;
    referer?: string;
    timeoutMs?: number;
    jarKey?: string;
  },
  allowRetry = true,
): Promise<string> {
  if (/^(save|set|use|create|delete|remove|modify|update|add)/i.test(params.display)) {
    throw new Error(`SCUBACLOUD display ${params.display} is not allowed (read-only)`);
  }
  for (const key of Object.keys(params.fields || {})) {
    if (/^(action|save)/i.test(key)) {
      throw new Error(`SCUBACLOUD field ${key} is not allowed (read-only)`);
    }
  }
  const jarKey = params.jarKey || DEFAULT_SESSION_JAR;
  const cookies = await getSession(jarKey);
  const requestIdentifier = Math.random().toString(36).substring(2, 12);
  const form: Record<string, string> = {
    View: params.view,
    Display: params.display,
    ...(params.fields || {}),
    __initialLaunch__: params.modalId,
    request_identifier: requestIdentifier,
  };
  try {
    const posted = await cmsRequest("/fetch", {
      method: "POST",
      cookies,
      form,
      referer: params.referer,
      accept: "application/json, text/javascript, */*; q=0.01",
      timeoutMs: params.timeoutMs,
    });
    if (posted.status >= 400) {
      throw new Error(`SCUBACLOUD ${params.display} failed with status ${posted.status}`);
    }
    let payload: Record<string, unknown>;
    try {
      payload = JSON.parse(posted.text) as Record<string, unknown>;
    } catch {
      throw new Error(`SCUBACLOUD ${params.display} response was not JSON (session)`);
    }
    const html = typeof payload.HTML === "string" ? payload.HTML : "";
    if (!html) {
      throw new Error(`SCUBACLOUD ${params.display} returned no HTML (session)`);
    }
    return html;
  } catch (error) {
    if (!allowRetry || !isSessionError(error)) throw error;
    clearSessionJar(jarKey);
    return fetchCmsModalHtml(params, false);
  }
}

function cmsOrigin(): string {
  return baseUrl();
}

/** Resolve a CMS href to a same-origin path. Rejects other hosts. */
export function cmsSameOriginPath(href: string): string | null {
  const raw = (href || "").trim();
  if (!raw || raw.startsWith("javascript:") || raw.startsWith("data:")) return null;
  try {
    const resolved = new URL(raw, `${cmsOrigin()}/`);
    if (resolved.origin !== new URL(cmsOrigin()).origin) return null;
    return `${resolved.pathname}${resolved.search}`;
  } catch {
    return null;
  }
}

/**
 * Read-only GET of a CMS document (PDF or invoice view). Never posts a form.
 * Only same-origin SCUBACLOUD URLs are allowed.
 */
export async function fetchCmsDocument(
  href: string,
  jarKey: string = DEFAULT_SESSION_JAR,
  timeoutMs?: number,
  allowRetry = true,
): Promise<{ contentType: string; body: Buffer; fileName: string | null }> {
  const path = cmsSameOriginPath(href);
  if (!path) {
    throw new Error("SCUBACLOUD document URL is not on the CMS origin");
  }
  const cookies = await getSession(jarKey);
  try {
    const url = `${cmsOrigin()}${path.startsWith("/") ? path : `/${path}`}`;
    const headers: Record<string, string> = {
      "User-Agent": UA,
      Accept: "application/pdf,application/octet-stream,text/html;q=0.8,*/*;q=0.5",
      Origin: cmsOrigin(),
      Referer: `${cmsOrigin()}/he/CMS/`,
    };
    const cookie = cookieHeader(cookies);
    if (cookie) headers.Cookie = cookie;
    const response = await fetch(url, {
      method: "GET",
      headers,
      cache: "no-store",
      redirect: "follow",
      signal: AbortSignal.timeout(timeoutMs || REQUEST_TIMEOUT_MS),
    });
    storeSetCookies(cookies, response.headers);
    if (response.status >= 400) {
      throw new Error(`SCUBACLOUD document failed with status ${response.status}`);
    }
    const contentType = response.headers.get("content-type") || "application/octet-stream";
    const body = Buffer.from(await response.arrayBuffer());
    const asText = contentType.includes("text/html") ? body.toString("utf8") : "";
    if (/id="StaticLoginForm"/i.test(asText) || /userLoggedIn["']?\s*:\s*false/.test(asText)) {
      throw new Error("SCUBACLOUD page required a login (session)");
    }
    const disposition = response.headers.get("content-disposition") || "";
    const fileName = disposition.match(/filename\*?=(?:UTF-8''|"?)([^";]+)/i)?.[1] || null;
    return { contentType, body, fileName };
  } catch (error) {
    if (!allowRetry || !isSessionError(error)) throw error;
    clearSessionJar(jarKey);
    return fetchCmsDocument(href, jarKey, timeoutMs, false);
  }
}

export function resetCmsSession(): void {
  clearSessionJar(DEFAULT_SESSION_JAR);
}
