import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { afterEach, beforeEach, test } from "node:test";
import { fileURLToPath } from "node:url";
import {
  clearCmsSessionForTests,
  fetchCmsDashboard,
  mapDeepDesertYtd,
  setCmsNowForTests,
  summaryCacheRevalidateSeconds,
  summaryCacheTtlMs,
} from "./cmsClient";
import {
  JERUSALEM_TZ,
  dateInTimeZone,
  parseFinanceSummaryHtml,
  previousInclusiveRange,
  previousYearToDateRange,
  yearToDateRange,
} from "./parseSummary";

const fixture = readFileSync(
  join(dirname(fileURLToPath(import.meta.url)), "fixtures/summary-sample.html"),
  "utf8",
);

const LOGIN_HTML = `<form id="StaticLoginForm"><input name="username" type="text" value="" /><input name="password" type="password" value="" /></form>`;

type SummaryCall = { site: string; from: string; to: string };

const originalFetch = globalThis.fetch;
const originalEnv = {
  SCUBACLOUD_USERNAME: process.env.SCUBACLOUD_USERNAME,
  SCUBACLOUD_PASSWORD: process.env.SCUBACLOUD_PASSWORD,
  SCUBACLOUD_BASE_URL: process.env.SCUBACLOUD_BASE_URL,
  SCUBACLOUD_SITE: process.env.SCUBACLOUD_SITE,
};

let summaryCalls: SummaryCall[] = [];
let loginCount = 0;
let failKeys = new Set<string>();
let timeoutKeys = new Set<string>();
let summaryDelayMs = 0;
let activeSummaries = 0;
let maxActiveSummaries = 0;
let summarySessionCookies = new Set<string>();

function cookieFromInit(init?: RequestInit): string {
  const headers = init?.headers;
  if (!headers) return "";
  if (headers instanceof Headers) return headers.get("cookie") || headers.get("Cookie") || "";
  if (Array.isArray(headers)) {
    const found = headers.find(([name]) => name.toLowerCase() === "cookie");
    return found?.[1] || "";
  }
  const record = headers as Record<string, string>;
  return record.Cookie || record.cookie || "";
}

function callKey(site: string, from: string, to: string): string {
  return `${site}:${from}:${to}`;
}

function jsonResponse(body: unknown, cookies?: string): Response {
  const headers = new Headers({ "content-type": "application/json" });
  if (cookies) headers.append("set-cookie", cookies);
  return new Response(JSON.stringify(body), { status: 200, headers });
}

function htmlResponse(html: string, cookies?: string): Response {
  const headers = new Headers({ "content-type": "text/html" });
  if (cookies) headers.append("set-cookie", cookies);
  return new Response(html, { status: 200, headers });
}

function summaryHtml(receipts: number): string {
  return fixture.replace(
    /<h2>תקבולים<\/h2><h3><span class="modalInitiator">[^<]*<\/span>/,
    `<h2>תקבולים</h2><h3><span class="modalInitiator">${receipts}</span>`,
  );
}

async function mockFetch(input: RequestInfo | URL, init?: RequestInit): Promise<Response> {
  const url = String(input);
  const method = (init?.method || "GET").toUpperCase();
  if (method === "GET" && url.includes("/he/CMS/")) {
    return htmlResponse(LOGIN_HTML, "PHPSESSID=loginpage; Path=/");
  }

  const body = typeof init?.body === "string" ? init.body : "";
  const form = new URLSearchParams(body);
  if (form.get("login") === "true") {
    loginCount += 1;
    return jsonResponse({ userLoggedIn: true }, `PHPSESSID=session${loginCount}; Path=/`);
  }

  if (form.get("Action") === "UpdateSummaryReport") {
    const site = form.get("Payload[Site]") || "";
    const from = form.get("Payload[Start]") || "";
    const to = form.get("Payload[End]") || "";
    const key = callKey(site, from, to);
    summaryCalls.push({ site, from, to });
    const cookie = cookieFromInit(init);
    if (cookie) summarySessionCookies.add(cookie);
    activeSummaries += 1;
    maxActiveSummaries = Math.max(maxActiveSummaries, activeSummaries);
    try {
      if (summaryDelayMs > 0) {
        await new Promise(resolve => setTimeout(resolve, summaryDelayMs));
      }
      if (timeoutKeys.has(key)) {
        const timeoutError = new Error("The operation was aborted due to timeout");
        timeoutError.name = "TimeoutError";
        throw timeoutError;
      }
      if (failKeys.has(key)) {
        throw new Error(`SCUBACLOUD summary request failed with status 500`);
      }
      const receipts = to === from ? 111 : 24788;
      return jsonResponse({ Result: summaryHtml(receipts) });
    } finally {
      activeSummaries -= 1;
    }
  }

  throw new Error(`unexpected CMS request ${method} ${url} ${body}`);
}

function countCalls(site: string, from: string, to: string): number {
  return summaryCalls.filter(call => call.site === site && call.from === from && call.to === to).length;
}

beforeEach(() => {
  process.env.SCUBACLOUD_USERNAME = "user@example.com";
  process.env.SCUBACLOUD_PASSWORD = "secret";
  process.env.SCUBACLOUD_BASE_URL = "https://deepsiam.club";
  process.env.SCUBACLOUD_SITE = "deep_siam";
  summaryCalls = [];
  loginCount = 0;
  failKeys = new Set();
  timeoutKeys = new Set();
  summaryDelayMs = 0;
  activeSummaries = 0;
  maxActiveSummaries = 0;
  summarySessionCookies = new Set();
  clearCmsSessionForTests();
  globalThis.fetch = mockFetch as typeof fetch;
});

afterEach(() => {
  globalThis.fetch = originalFetch;
  clearCmsSessionForTests();
  for (const [key, value] of Object.entries(originalEnv)) {
    if (value === undefined) delete process.env[key];
    else process.env[key] = value;
  }
});

test("mapDeepDesertYtd maps income, receipts and receivables with last-year comparison", () => {
  const current = parseFinanceSummaryHtml(fixture);
  assert.ok(current);
  const previous = {
    ...current!,
    income: 30000,
    receipts: 20000,
    receivables: 5000,
  };
  const mapped = mapDeepDesertYtd(current!, previous, { from: "2026-01-01", to: "2026-12-20" });
  assert.deepEqual(mapped.revenue, { amount: 40721, previous: 30000 });
  assert.deepEqual(mapped.receipts, { amount: 24788, previous: 20000 });
  assert.deepEqual(mapped.receivables, { amount: 4284, previous: 5000 });
  const withoutPrevious = mapDeepDesertYtd(current!, null, { from: "2026-01-01", to: "2026-12-20" });
  assert.equal(withoutPrevious.receipts.previous, null);
  assert.equal(withoutPrevious.receivables.previous, null);
});

test("summaryCacheTtlMs uses 6h for past periods, 5m for current YTD, 2m for today", () => {
  const today = "2026-12-20";
  assert.equal(summaryCacheTtlMs("2025-01-01", "2025-12-20", today), 6 * 60 * 60 * 1000);
  assert.equal(summaryCacheTtlMs("2026-12-19", "2026-12-19", today), 6 * 60 * 60 * 1000);
  assert.equal(summaryCacheTtlMs("2026-01-01", "2026-12-20", today), 5 * 60 * 1000);
  assert.equal(summaryCacheTtlMs("2026-12-20", "2026-12-20", today), 2 * 60 * 1000);
  assert.equal(summaryCacheTtlMs("2026-12-01", "2026-12-20", today), 2 * 60 * 1000);
  assert.equal(summaryCacheTtlMs("2026-01-01", "2026-01-01", "2026-01-01"), 2 * 60 * 1000);
  assert.equal(summaryCacheRevalidateSeconds("2025-01-01", "2025-12-20", today), 21600);
  assert.equal(summaryCacheRevalidateSeconds("2026-01-01", "2026-12-20", today), 300);
  assert.equal(summaryCacheRevalidateSeconds("2026-12-20", "2026-12-20", today), 120);
});

test("summary cache hits skip a second UpdateSummaryReport for the same site and range", async () => {
  const today = dateInTimeZone(new Date(), JERUSALEM_TZ);
  const first = await fetchCmsDashboard({ from: today, to: today });
  const callsAfterFirst = summaryCalls.length;
  assert.ok(callsAfterFirst > 0);
  assert.equal(first.todayRevenue.amount, 111);
  assert.equal(first.period.revenue.amount, 40721);
  assert.equal(first.deepDesert?.revenue.amount, 40721);
  assert.equal(first.deepDesert?.receipts.amount, 24788);
  assert.equal(first.deepDesert?.receivables.amount, 4284);

  const second = await fetchCmsDashboard({ from: today, to: today });
  assert.equal(summaryCalls.length, callsAfterFirst);
  assert.equal(second.todayRevenue.amount, 111);
  assert.equal(second.period.revenue.amount, first.period.revenue.amount);
});

test("clearCmsSessionForTests drops the summary cache so the next load refetches", async () => {
  const today = dateInTimeZone(new Date(), JERUSALEM_TZ);
  await fetchCmsDashboard({ from: today, to: today });
  const callsAfterFirst = summaryCalls.length;
  clearCmsSessionForTests();
  await fetchCmsDashboard({ from: today, to: today });
  assert.ok(summaryCalls.length > callsAfterFirst);
});

test("cache TTL refetches today after 2 minutes, YTD after 5, and past periods after 6 hours", async () => {
  const today = dateInTimeZone(new Date(), JERUSALEM_TZ);
  const ytd = yearToDateRange();
  const previousYtd = previousYearToDateRange();
  const t0 = Date.now();
  setCmsNowForTests(t0);

  await fetchCmsDashboard({ from: today, to: today });
  assert.equal(countCalls("deep_siam", today, today), 1);
  assert.equal(countCalls("deep_siam", ytd.from, ytd.to), 1);
  assert.equal(countCalls("deep_siam", previousYtd.from, previousYtd.to), 1);

  setCmsNowForTests(t0 + 2 * 60 * 1000 + 1);
  await fetchCmsDashboard({ from: today, to: today });
  assert.equal(countCalls("deep_siam", today, today), 2);
  assert.equal(countCalls("deep_siam", ytd.from, ytd.to), 1);
  assert.equal(countCalls("deep_siam", previousYtd.from, previousYtd.to), 1);

  setCmsNowForTests(t0 + 5 * 60 * 1000 + 1);
  await fetchCmsDashboard({ from: today, to: today });
  assert.equal(countCalls("deep_siam", ytd.from, ytd.to), 2);
  assert.equal(countCalls("deep_siam", previousYtd.from, previousYtd.to), 1);

  setCmsNowForTests(t0 + 6 * 60 * 60 * 1000 + 1);
  await fetchCmsDashboard({ from: today, to: today });
  assert.equal(countCalls("deep_siam", previousYtd.from, previousYtd.to), 2);
});

test("in-flight summary requests are de-duplicated across concurrent dashboard loads", async () => {
  const today = dateInTimeZone(new Date(), JERUSALEM_TZ);
  const ytd = yearToDateRange();
  summaryDelayMs = 40;
  const [first, second] = await Promise.all([
    fetchCmsDashboard({ from: today, to: today }),
    fetchCmsDashboard({ from: today, to: today }),
  ]);
  assert.equal(first.period.revenue.amount, second.period.revenue.amount);
  assert.equal(countCalls("deep_siam", today, today), 1);
  assert.equal(countCalls("deep_siam", ytd.from, ytd.to), 1);
  assert.equal(countCalls("deep_desert", ytd.from, ytd.to), 1);
});

test("dashboard still returns today and YTD revenue when previousYtd fails", async () => {
  const today = dateInTimeZone(new Date(), JERUSALEM_TZ);
  const ytd = yearToDateRange();
  const previousYtd = previousYearToDateRange();
  failKeys.add(callKey("deep_siam", previousYtd.from, previousYtd.to));

  const data = await fetchCmsDashboard({ from: today, to: today });
  assert.equal(data.todayRevenue.amount, 111);
  assert.equal(data.period.revenue.amount, 40721);
  assert.equal(data.period.revenue.previous, null);
  assert.equal(data.period.range?.from, ytd.from);
});

test("dashboard still returns today and YTD revenue when yesterday times out", async () => {
  const today = dateInTimeZone(new Date(), JERUSALEM_TZ);
  const yesterday = previousInclusiveRange(today, today);
  assert.ok(yesterday);
  timeoutKeys.add(callKey("deep_siam", yesterday!.from, yesterday!.to));

  const data = await fetchCmsDashboard({ from: today, to: today });
  assert.equal(data.todayRevenue.amount, 111);
  assert.equal(data.todayRevenue.previousSameTime, null);
  assert.equal(data.period.revenue.amount, 40721);
});

test("summary reports run in parallel on independent read-only session jars", async () => {
  const today = dateInTimeZone(new Date(), JERUSALEM_TZ);
  summaryDelayMs = 80;
  const started = Date.now();
  await fetchCmsDashboard({ from: today, to: today });
  const elapsed = Date.now() - started;
  assert.ok(summaryCalls.length >= 6);
  assert.ok(
    maxActiveSummaries >= 4,
    `expected overlapping summary fetches, max concurrent was ${maxActiveSummaries}`,
  );
  assert.ok(
    summarySessionCookies.size >= 4,
    `expected separate PHP sessions, saw ${summarySessionCookies.size}`,
  );
  assert.ok(loginCount >= 4);
  // Serial execution of 6 delayed reports would take ~480ms; parallel should finish sooner.
  assert.ok(elapsed < 400, `dashboard load took ${elapsed}ms`);
});
