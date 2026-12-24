/**
 * Last Deep Desert invoices from SCUBACLOUD Finances > Receivables
 * (/he/CMS/Finances/Receivables/, table manager AccountsData).
 *
 * Read-only: GET the Receivables page, then one SelectNode POST that switches
 * the tree to site deep_desert (the same click the sidebar sends). Never open
 * invoice modals, never create/edit/delete/pay an account.
 */
import { fetchCmsPageHtml, postCmsFetchForm } from "./cmsClient";
import { parseCmsNumber, stripTags } from "./parseSummary";
import { withReceivablesSession } from "./receivablesLock";
import type { DeepDesertInvoice } from "./types";

export const DEEP_DESERT_SITE = "deep_desert";
export const LAST_INVOICE_LIMIT = 10;
export const RECEIVABLES_PATH = "/he/CMS/Finances/Receivables/";
export const RECEIVABLES_REFERER = "https://deepsiam.club/he/CMS/Finances/Receivables/";
export const ACCOUNTS_MANAGER = "AccountsData";
const CACHE_MS = 2 * 60 * 1000;
const REQUEST_TIMEOUT_MS = 10_000;
const MAX_LOAD_MORE = 2;

export const RECEIVABLES_COLUMNS = [
  "מספר חשבון",
  "נוצר",
  "פרטי חשבון",
  "שם הלקוח",
  "הלקוח הגיע",
  "חשבונית מס",
  "סוכן",
  "עדכון אחרון",
  "ברוטו",
  "הנחות",
  'מע"מ',
  "שולם",
  "הערות",
  "יתרה",
] as const;

export type ReceivablesColumnMap = {
  id: number;
  created: number;
  items: number;
  name: number;
  invoice: number;
  gross: number;
  discounts: number;
  balance: number;
  arrived: number;
  agent: number;
  updated: number;
  vat: number;
  paid: number;
  notes: number;
};

export type ParsedReceivableRow = DeepDesertInvoice & {
  sortKey: number;
  cancelled: boolean;
};

let cache: { at: number; data: DeepDesertInvoice[] } | null = null;
let inflight: Promise<DeepDesertInvoice[]> | null = null;

export function clearDeepDesertInvoiceCacheForTests(): void {
  cache = null;
  inflight = null;
}

export function formatInvoiceAmountIls(amount: number): string {
  return new Intl.NumberFormat("he-IL", {
    style: "currency",
    currency: "ILS",
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  }).format(amount);
}

export function amountToPay(gross: number, discounts: number | null): number {
  const cut = discounts && discounts > 0 ? discounts : 0;
  return Math.max(0, gross - cut);
}

export function parseInvoiceDateKey(raw: string | null | undefined): number {
  const text = (raw || "").trim();
  if (!text) return 0;
  const iso = text.match(/(\d{4})-(\d{2})-(\d{2})(?:[ T](\d{2}):(\d{2})(?::(\d{2}))?)?/);
  if (iso) {
    return Date.UTC(
      Number(iso[1]),
      Number(iso[2]) - 1,
      Number(iso[3]),
      Number(iso[4] || 0),
      Number(iso[5] || 0),
      Number(iso[6] || 0),
    );
  }
  const dmy = text.match(/(\d{1,2})[./](\d{1,2})[./](\d{2,4})(?:\s+(\d{1,2}):(\d{2}))?/);
  if (!dmy) return 0;
  const year = dmy[3].length === 2 ? 2000 + Number(dmy[3]) : Number(dmy[3]);
  return Date.UTC(year, Number(dmy[2]) - 1, Number(dmy[1]), Number(dmy[4] || 0), Number(dmy[5] || 0));
}

export function isCancelledReceivable(balance: string, invoice: string, rowHtml = ""): boolean {
  return /מבוטל|CANCEL/i.test(`${balance} ${invoice} ${rowHtml}`);
}

function headerLabels(html: string): string[] {
  const headerRow =
    html.match(/<tr[^>]*ds-columns-row[^>]*>([\s\S]*?)<\/tr>/i) ||
    html.match(/<tr\b[^>]*>([\s\S]*?)<\/tr>/i);
  if (!headerRow) return [];
  return Array.from(headerRow[1].matchAll(/<t[hd]\b[^>]*>([\s\S]*?)<\/t[hd]>/gi)).map(m =>
    stripTags(m[1]).replace(/\s+/g, " ").trim(),
  );
}

function findHeader(labels: string[], name: string): number {
  const needle = name.replace(/\s+/g, " ").trim();
  const exact = labels.findIndex(label => label === needle);
  if (exact >= 0) return exact;
  return labels.findIndex(label => label.includes(needle));
}

export function receivablesColumnsFromHeader(html: string): ReceivablesColumnMap | null {
  const labels = headerLabels(html);
  if (!labels.length) return null;
  const columns: ReceivablesColumnMap = {
    id: findHeader(labels, "מספר חשבון"),
    created: findHeader(labels, "נוצר"),
    items: findHeader(labels, "פרטי חשבון"),
    name: findHeader(labels, "שם הלקוח"),
    invoice: findHeader(labels, "חשבונית מס"),
    gross: findHeader(labels, "ברוטו"),
    discounts: findHeader(labels, "הנחות"),
    balance: findHeader(labels, "יתרה"),
    arrived: findHeader(labels, "הלקוח הגיע"),
    agent: findHeader(labels, "סוכן"),
    updated: findHeader(labels, "עדכון אחרון"),
    vat: findHeader(labels, 'מע"מ'),
    paid: findHeader(labels, "שולם"),
    notes: findHeader(labels, "הערות"),
  };
  if (columns.name < 0 || columns.gross < 0 || columns.items < 0) return null;
  return columns;
}

function cell(cells: string[], index: number): string {
  if (index < 0 || index >= cells.length) return "";
  return cells[index] || "";
}

export function parseReceivablesTableHtml(html: string): ParsedReceivableRow[] {
  const columns = receivablesColumnsFromHeader(html);
  if (!columns) return [];
  const rows: ParsedReceivableRow[] = [];
  const rowRe = /<tr\b([^>]*)>([\s\S]*?)<\/tr>/gi;
  let match: RegExpExecArray | null;
  while ((match = rowRe.exec(html))) {
    const attrs = match[1] || "";
    if (/ds-columns-row/i.test(attrs)) continue;
    const body = match[2] || "";
    if (/<th\b/i.test(body) && !/<td\b/i.test(body)) continue;
    const cells = Array.from(body.matchAll(/<td\b[^>]*>([\s\S]*?)<\/td>/gi)).map(m => stripTags(m[1]));
    if (cells.length <= Math.max(columns.name, columns.gross, columns.items)) continue;
    const customerName = cell(cells, columns.name);
    const gross = parseCmsNumber(cell(cells, columns.gross));
    if (!customerName || gross === null) continue;
    const discounts = parseCmsNumber(cell(cells, columns.discounts));
    const created = cell(cells, columns.created) || null;
    const id =
      cell(cells, columns.id) ||
      attrs.match(/data-item="([^"]+)"/i)?.[1] ||
      `${customerName}-${created || ""}`;
    const balance = cell(cells, columns.balance);
    const invoice = cell(cells, columns.invoice);
    rows.push({
      id,
      customerName,
      items: cell(cells, columns.items) || "—",
      amountToPay: amountToPay(gross, discounts),
      date: created,
      sortKey: parseInvoiceDateKey(created) || Number(id) || 0,
      cancelled: isCancelledReceivable(balance, invoice, body),
    });
  }
  return rows;
}

export function selectLastInvoices(
  rows: ParsedReceivableRow[],
  limit = LAST_INVOICE_LIMIT,
): DeepDesertInvoice[] {
  return rows
    .filter(row => !row.cancelled)
    .slice()
    .sort((a, b) => b.sortKey - a.sortKey || b.id.localeCompare(a.id, "en", { numeric: true }))
    .slice(0, limit)
    .map(({ id, customerName, items, amountToPay, date }) => ({
      id,
      customerName,
      items,
      amountToPay,
      date: date || null,
    }));
}

export type ReceivablesTreeTarget = {
  view: string;
  display: string;
  elementId: string;
  customVars: string;
  site: string;
  node: string;
};

function attr(tag: string, name: string): string {
  return tag.match(new RegExp(`\\b${name}="([^"]*)"`, "i"))?.[1] ?? "";
}

/** Read the Deep Desert tree node the Receivables sidebar uses for SelectNode. */
export function receivablesTreeTarget(pageHtml: string): ReceivablesTreeTarget | null {
  const nodeTag = Array.from(pageHtml.matchAll(/<span\b[^>]*node_selector[^>]*>/gi))
    .map(m => m[0])
    .find(tag => attr(tag, "data-site") === DEEP_DESERT_SITE && attr(tag, "data-id") === "");
  const treeId =
    (nodeTag && attr(nodeTag, "data-treeid")) ||
    pageHtml.match(new RegExp(`id="(${ACCOUNTS_MANAGER}[^"]*Tree)"`, "i"))?.[1] ||
    "";
  if (!treeId) return null;
  const treeTag =
    pageHtml.match(new RegExp(`<[^>]+id="${treeId}"[^>]*>`, "i"))?.[0] ||
    pageHtml.match(new RegExp(`<[^>]+id='${treeId}'[^>]*>`, "i"))?.[0] ||
    "";
  const view = attr(treeTag, "data-view") || "\\_CMS\\Finances\\Receivables";
  const display = attr(treeTag, "data-display") || "Home";
  return {
    view,
    display,
    elementId: treeId,
    customVars: attr(treeTag, "data-custom"),
    site: DEEP_DESERT_SITE,
    node: nodeTag ? attr(nodeTag, "data-id") : "",
  };
}

/**
 * Active Receivables tree site from the CMS `active_node` marker.
 * SelectNode stores the chosen site in the PHP session; LoadMore then reads
 * that session, so the marker is the site the table is actually showing.
 */
export function receivablesActiveSites(html: string): string[] {
  const sites: string[] = [];
  for (const match of Array.from(html.matchAll(/<span\b[^>]*\bnode_selector\b[^>]*>/gi))) {
    const tag = match[0];
    if (!/\bactive_node\b/i.test(tag)) continue;
    const site = attr(tag, "data-site");
    if (site) sites.push(site);
  }
  return sites;
}

export function receivablesActiveSite(html: string): string | null {
  const unique = Array.from(new Set(receivablesActiveSites(html)));
  return unique.length === 1 ? unique[0] : null;
}

export function receivablesHtmlFromRefresh(
  payload: Record<string, unknown> | null | undefined,
  pageHtml = "",
): string {
  return refreshBlob(payload, pageHtml);
}

/**
 * Fail closed unless the Receivables tree is showing Deep Desert only.
 * If the CMS HTML includes `active_node`, that marker is required to be
 * deep_desert. A missing marker is not treated as proof of another site.
 */
export function assertDeepDesertReceivablesSite(html: string): void {
  const activeSites = receivablesActiveSites(html);
  if (!activeSites.length) return;
  const active = receivablesActiveSite(html);
  if (active !== DEEP_DESERT_SITE) {
    throw new Error(
      `SCUBACLOUD Receivables is not on deep_desert (active site: ${active || "unknown"})`,
    );
  }
}

/** Reject table rows that advertise a site other than Deep Desert. */
export function assertDeepDesertReceivableRows(html: string): void {
  const foreign = Array.from(html.matchAll(/<tr\b([^>]*)>/gi))
    .map(match => attr(match[1] || "", "data-site"))
    .filter(site => site && site !== DEEP_DESERT_SITE);
  if (foreign.length) {
    throw new Error(
      `SCUBACLOUD Receivables returned non-Deep-Desert rows (${foreign[0]})`,
    );
  }
}

/** SCUBACLOUD "חוב" payment-status checkbox: data-id 1|150000. */
export const DEBT_FILTER_CHECKBOX_ID = "1|150000";
export const DEBT_FILTER_CHECKBOX_HTML_ID = "AccountsDataFiltersPaymentStatus317c313530303030";
export const ACCOUNTS_FILTERS = `${ACCOUNTS_MANAGER}Filters`;

export type ReceivablesDebtFilterTarget = {
  view: string;
  display: string;
  name: string;
  checkboxId: string;
  elementId: string;
  customVars: string;
  checked: boolean;
};

function refreshBlob(payload: Record<string, unknown> | null | undefined, pageHtml = ""): string {
  const elements =
    payload?.refreshElements && typeof payload.refreshElements === "object"
      ? Object.values(payload.refreshElements as Record<string, unknown>)
      : [];
  return `${elements.filter((value): value is string => typeof value === "string").join("\n")}\n${pageHtml}`;
}

/** Read the Receivables "חוב" filter checkbox used by ToggleCheck (session view only). */
export function receivablesDebtFilterTarget(
  pageHtml: string,
  payload?: Record<string, unknown> | null,
): ReceivablesDebtFilterTarget | null {
  const html = refreshBlob(payload, pageHtml);
  const tags = Array.from(html.matchAll(/<(?:span|a|div|label|input)\b[^>]*>/gi)).map(m => m[0]);
  const handle =
    tags.find(tag => attr(tag, "data-id") === DEBT_FILTER_CHECKBOX_ID) ||
    tags.find(tag => attr(tag, "id") === DEBT_FILTER_CHECKBOX_HTML_ID) ||
    tags.find(
      tag =>
        /filtersCheckbox/i.test(tag) &&
        (/PaymentStatus/i.test(attr(tag, "id")) || /PaymentStatus/i.test(attr(tag, "data-name"))) &&
        (attr(tag, "data-id") === DEBT_FILTER_CHECKBOX_ID || /חוב/.test(tag)),
    );
  if (!handle) return null;
  const filtersId = attr(handle, "data-filtersId") || ACCOUNTS_FILTERS;
  const filtersTag =
    html.match(new RegExp(`<[^>]+id="${filtersId}"[^>]*>`, "i"))?.[0] ||
    html.match(new RegExp(`<[^>]+id='${filtersId}'[^>]*>`, "i"))?.[0] ||
    "";
  return {
    view: attr(filtersTag, "data-view") || "\\_CMS\\Finances\\Receivables",
    display: attr(filtersTag, "data-display") || "Home",
    name: attr(handle, "data-name") || "PaymentStatus",
    checkboxId: attr(handle, "data-id") || DEBT_FILTER_CHECKBOX_ID,
    elementId: filtersId,
    customVars: attr(filtersTag, "data-custom") || attr(handle, "data-custom"),
    checked: /\bfilter_checked\b/i.test(handle) && !/\bfilter_unchecked\b/i.test(handle),
  };
}

/**
 * Session-only ToggleCheck for the Receivables payment-status filter.
 * Same click the CMS checkbox sends. Never saveFilters.
 */
export async function setReceivablesDebtFilter(
  target: ReceivablesDebtFilterTarget,
  checked: boolean,
  timeoutMs = 10_000,
  jarKey?: string,
): Promise<Record<string, unknown>> {
  return postCmsFetchForm(
    {
      Action: "ToggleCheck",
      View: target.view,
      Display: target.display,
      Name: target.name,
      CheckboxId: target.checkboxId,
      Status: checked ? "filter_checked" : "filter_unchecked",
      ElementId: target.elementId,
      CustomVars: target.customVars,
    },
    RECEIVABLES_REFERER,
    timeoutMs,
    jarKey,
  );
}

export async function ensureReceivablesDebtFilter(
  pageHtml: string,
  payload: Record<string, unknown> | null,
  checked: boolean,
  timeoutMs = 10_000,
  jarKey?: string,
): Promise<Record<string, unknown> | null> {
  const target = receivablesDebtFilterTarget(pageHtml, payload);
  if (!target || target.checked === checked) return payload;
  return setReceivablesDebtFilter(target, checked, timeoutMs, jarKey);
}

export function tableHtmlFromRefresh(payload: Record<string, unknown>): string {
  const elements = payload.refreshElements;
  if (!elements || typeof elements !== "object") return "";
  const map = elements as Record<string, unknown>;
  const preferred = [
    `${ACCOUNTS_MANAGER}DataSetRefreshForm`,
    `${ACCOUNTS_MANAGER}RefreshForm`,
  ];
  for (const key of preferred) {
    if (typeof map[key] === "string" && map[key]) return String(map[key]);
  }
  return Object.values(map)
    .filter((value): value is string => typeof value === "string")
    .find(value => /שם הלקוח|פרטי חשבון|ds-columns-row/i.test(value)) || "";
}

export function totalRecords(payload: Record<string, unknown>, pageHtml: string): number {
  const elements =
    payload.refreshElements && typeof payload.refreshElements === "object"
      ? (payload.refreshElements as Record<string, unknown>)
      : {};
  const blob = `${Object.values(elements).join("\n")}\n${pageHtml}`;
  const match = blob.match(/DSTotalRecords_[A-Za-z0-9_]+[\s\S]{0,80}<span>(\d+)<\/span>/);
  return match ? Number(match[1]) : 0;
}

async function loadMoreIfNeeded(
  target: ReceivablesTreeTarget,
  rows: ParsedReceivableRow[],
  total: number,
): Promise<ParsedReceivableRow[]> {
  const collected = rows.slice();
  let pages = 0;
  while (
    selectLastInvoices(collected).length < LAST_INVOICE_LIMIT &&
    collected.length < Math.max(total, LAST_INVOICE_LIMIT) &&
    pages < MAX_LOAD_MORE
  ) {
    pages += 1;
    let more: Record<string, unknown>;
    try {
      more = await postCmsFetchForm(
        {
          Action: "LoadMore",
          View: target.view,
          Display: target.display,
          LastClass: collected.length % 2 ? "dark_row" : "light_row",
          ElementId: `${ACCOUNTS_MANAGER}DataSet`,
          CustomVars: target.customVars,
        },
        RECEIVABLES_REFERER,
        REQUEST_TIMEOUT_MS,
      );
    } catch {
      break;
    }
    const body =
      more.loadMore && typeof more.loadMore === "object"
        ? String((more.loadMore as Record<string, unknown>).Body || "")
        : "";
    const next = parseReceivablesTableHtml(`<table>${body}</table>`);
    if (!next.length) break;
    collected.push(...next);
  }
  return collected;
}

async function loadFromReceivables(): Promise<DeepDesertInvoice[]> {
  const pageHtml = await fetchCmsPageHtml(RECEIVABLES_PATH, true, REQUEST_TIMEOUT_MS);
  const target = receivablesTreeTarget(pageHtml);
  if (!target) {
    throw new Error("SCUBACLOUD Receivables tree for deep_desert was not found");
  }
  let payload = await postCmsFetchForm(
    {
      Action: "SelectNode",
      View: target.view,
      Display: target.display,
      Site: target.site,
      Node: target.node,
      ElementId: target.elementId,
      CustomVars: target.customVars,
    },
    RECEIVABLES_REFERER,
    REQUEST_TIMEOUT_MS,
  );
  // Last-10 invoices must include paid accounts, so leave the חוב filter off.
  const unfiltered = await ensureReceivablesDebtFilter(pageHtml, payload, false, REQUEST_TIMEOUT_MS);
  if (unfiltered) payload = unfiltered;
  const tableHtml = tableHtmlFromRefresh(payload);
  if (!tableHtml) {
    throw new Error("SCUBACLOUD Receivables SelectNode returned no AccountsData table");
  }
  let rows = parseReceivablesTableHtml(tableHtml);
  if (!rows.length && !receivablesColumnsFromHeader(tableHtml)) {
    throw new Error("SCUBACLOUD Receivables table columns were not found");
  }
  rows = await loadMoreIfNeeded(target, rows, totalRecords(payload, pageHtml));
  return selectLastInvoices(rows, LAST_INVOICE_LIMIT);
}

export async function fetchDeepDesertRecentInvoices(): Promise<DeepDesertInvoice[]> {
  if (cache && Date.now() - cache.at < CACHE_MS) return cache.data;
  if (!inflight) {
    inflight = withReceivablesSession(loadFromReceivables)
      .then(data => {
        cache = { at: Date.now(), data };
        return data;
      })
      .finally(() => {
        inflight = null;
      });
  }
  return inflight;
}
