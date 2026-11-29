import type { ScubacloudDashboard } from "./types";
import {
  fetchCmsDashboard,
  isCmsLoginConfigured,
  missingCmsLoginConfig,
} from "./cmsClient";

const ENV_BASE_URL = "SCUBACLOUD_API_BASE_URL";
const ENV_TOKEN = "SCUBACLOUD_API_TOKEN";
const ENV_PATH = "SCUBACLOUD_DASHBOARD_PATH";
const DEFAULT_PATH = "/api/statistics/dashboard";

function readEnv(name: string): string {
  return (process.env[name] || "").trim();
}

export function isScubacloudConfigured(): boolean {
  return isCmsLoginConfigured() || Boolean(readEnv(ENV_BASE_URL) && readEnv(ENV_TOKEN));
}

export function missingScubacloudConfig(): string[] {
  if (isCmsLoginConfigured() || (readEnv(ENV_BASE_URL) && readEnv(ENV_TOKEN))) {
    return [];
  }
  const loginMissing = missingCmsLoginConfig();
  // Prefer the username/password path in the missing-config list.
  return loginMissing.length ? loginMissing : [ENV_BASE_URL, ENV_TOKEN].filter(name => !readEnv(name));
}

function asFiniteNumber(value: unknown): number | null {
  if (typeof value === "number" && Number.isFinite(value)) return value;
  if (typeof value === "string" && value.trim() && Number.isFinite(Number(value))) {
    return Number(value);
  }
  return null;
}

function asString(value: unknown): string | null {
  return typeof value === "string" && value.trim() ? value.trim() : null;
}

function parseTodayRevenue(raw: unknown): ScubacloudDashboard["todayRevenue"] | null {
  if (!raw || typeof raw !== "object") return null;
  const row = raw as Record<string, unknown>;
  const amount = asFiniteNumber(row.amount);
  const updatedAt = asString(row.updatedAt);
  if (amount === null || !updatedAt) return null;
  const terminalsRaw = Array.isArray(row.terminals) ? row.terminals : [];
  const terminals = terminalsRaw
    .map(item => {
      if (!item || typeof item !== "object") return null;
      const t = item as Record<string, unknown>;
      const name = asString(t.name);
      const value = asFiniteNumber(t.amount);
      if (!name || value === null) return null;
      return { name, amount: value };
    })
    .filter((t): t is { name: string; amount: number } => t !== null);
  return {
    amount,
    currency: asString(row.currency) || "ILS",
    updatedAt,
    previousSameTime: asFiniteNumber(row.previousSameTime),
    dailyAverage: asFiniteNumber(row.dailyAverage),
    terminals,
  };
}

function parseTotals(raw: unknown): { amount: number; previous: number | null } | null {
  if (!raw || typeof raw !== "object") return null;
  const row = raw as Record<string, unknown>;
  const amount = asFiniteNumber(row.amount);
  if (amount === null) return null;
  return { amount, previous: asFiniteNumber(row.previous) };
}

function parsePeriod(raw: unknown): ScubacloudDashboard["period"] | null {
  if (!raw || typeof raw !== "object") return null;
  const row = raw as Record<string, unknown>;
  const revenue = parseTotals(row.revenue);
  const receipts = parseTotals(row.receipts);
  const receivables = parseTotals(row.receivables);
  if (!revenue || !receipts || !receivables) return null;
  const paymentMethods = (Array.isArray(row.paymentMethods) ? row.paymentMethods : [])
    .map(item => {
      if (!item || typeof item !== "object") return null;
      const m = item as Record<string, unknown>;
      const name = asString(m.name);
      const amount = asFiniteNumber(m.amount);
      if (!name || amount === null) return null;
      return { name, amount };
    })
    .filter((m): m is { name: string; amount: number } => m !== null);
  const terminals = (Array.isArray(row.terminals) ? row.terminals : [])
    .map(item => {
      if (!item || typeof item !== "object") return null;
      const t = item as Record<string, unknown>;
      const name = asString(t.name);
      const amount = asFiniteNumber(t.amount);
      if (!name || amount === null) return null;
      return { name, amount, previous: asFiniteNumber(t.previous) };
    })
    .filter((t): t is { name: string; amount: number; previous: number | null } => t !== null);
  return { revenue, receipts, receivables, paymentMethods, terminals };
}

function parseConversion(raw: unknown): ScubacloudDashboard["conversion"] | null {
  if (!raw || typeof raw !== "object") return null;
  const row = raw as Record<string, unknown>;
  const calls = asFiniteNumber(row.calls);
  const orders = asFiniteNumber(row.orders);
  const orderValue = asFiniteNumber(row.orderValue);
  if (calls === null || orders === null || orderValue === null) return null;
  const tags = (Array.isArray(row.tags) ? row.tags : [])
    .map(item => {
      if (!item || typeof item !== "object") return null;
      const t = item as Record<string, unknown>;
      const name = asString(t.name);
      const tagCalls = asFiniteNumber(t.calls);
      const tagOrders = asFiniteNumber(t.orders);
      const successRate = asFiniteNumber(t.successRate);
      const value = asFiniteNumber(t.value);
      if (
        !name ||
        tagCalls === null ||
        tagOrders === null ||
        successRate === null ||
        value === null
      ) {
        return null;
      }
      return {
        name,
        calls: tagCalls,
        orders: tagOrders,
        successRate,
        value,
      };
    })
    .filter(
      (t): t is {
        name: string;
        calls: number;
        orders: number;
        successRate: number;
        value: number;
      } => t !== null,
    );
  return { calls, orders, orderValue, tags };
}

export function parseScubacloudDashboard(raw: unknown): ScubacloudDashboard | null {
  if (!raw || typeof raw !== "object") return null;
  const row = raw as Record<string, unknown>;
  const todayRevenue = parseTodayRevenue(row.todayRevenue);
  const period = parsePeriod(row.period);
  const conversion = parseConversion(row.conversion);
  if (!todayRevenue || !period || !conversion) return null;
  return { todayRevenue, period, conversion };
}

export async function fetchScubacloudDashboard(params: {
  from: string;
  to: string;
}): Promise<ScubacloudDashboard> {
  if (!isScubacloudConfigured()) {
    throw new Error("SCUBACLOUD is not configured");
  }
  if (isCmsLoginConfigured()) {
    return fetchCmsDashboard(params);
  }
  const base = readEnv(ENV_BASE_URL).replace(/\/+$/, "");
  const path = readEnv(ENV_PATH) || DEFAULT_PATH;
  const url = new URL(path.startsWith("http") ? path : `${base}${path.startsWith("/") ? path : `/${path}`}`);
  url.searchParams.set("from", params.from);
  url.searchParams.set("to", params.to);
  url.searchParams.set("_ts", Date.now().toString());

  const response = await fetch(url.toString(), {
    method: "GET",
    cache: "no-store",
    headers: {
      Authorization: `Bearer ${readEnv(ENV_TOKEN)}`,
      Accept: "application/json",
      "Cache-Control": "no-store",
    },
  });

  if (!response.ok) {
    throw new Error(`SCUBACLOUD request failed with status ${response.status}`);
  }

  const payload = await response.json();
  const data = parseScubacloudDashboard(payload);
  if (!data) {
    throw new Error("SCUBACLOUD response did not match the expected dashboard shape");
  }
  return data;
}
