/**
 * Last Deep Desert invoices (SCUBACLOUD site deep_desert), read-only.
 *
 * Uses the same CMS login as the Finances Summary that feeds "הכנסות דיפ דזרט".
 * Only GET of list/document pages and read-only list actions (SelectNode,
 * LoadMore, site/view switches) are sent. Never create, edit, delete, issue,
 * or pay an invoice.
 */
import { fetchCmsPageHtml, postCmsFetchForm } from "./cmsClient";
import { parseCmsNumber, stripTags } from "./parseSummary";
import type { DeepDesertInvoice } from "./types";

export const DEEP_DESERT_SITE = "deep_desert";
export const LAST_INVOICE_LIMIT = 10;
const CACHE_MS = 2 * 60 * 1000;
const MAX_LIST_PAGES = 4;

const INVOICE_LIST_CANDIDATES = [
  "/he/CMS/Finances/Invoices/",
  "/he/CMS/Finances/Invoice/",
  "/he/CMS/Finances/Documents/",
  "/he/CMS/Finances/TaxInvoices/",
  "/he/CMS/Finances/",
  "/he/CMS/Accounting/Invoices/",
  "/he/CMS/Dashboard/Invoices/",
];

const NAME_HEADERS = ["שם", "שם לקוח", "לקוח", "שם הלקוח", "לכבוד", "client", "customer", "name"];
const ITEM_HEADERS = ["פריטים", "פריט", "פירוט", "תיאור", "פרטים", "מוצרים", "items", "description", "details"];
const AMOUNT_HEADERS = [
  "סכום לתשלום",
  "לתשלום",
  "יתרה לתשלום",
  "סה\"כ לתשלום",
  "סה״כ לתשלום",
  "יתרה",
  "סה\"כ",
  "סה״כ",
  "סכום",
  "total",
  "amount",
];
const DATE_HEADERS = ["תאריך", "תאריך הפקה", "הופק", "date"];
const ID_HEADERS = ["מספר", "מספר חשבונית", "חשבונית", "מסמך", "מזהה", "id", "invoice"];
const SITE_HEADERS = ["אתר", "מסוף", "סניף", "site", "terminal"];

export type ParsedInvoiceRow = DeepDesertInvoice & {
  sortKey: number;
  detailPath?: string | null;
  site?: string | null;
};

type ColumnMap = {
  name: number;
  items: number;
  amount: number;
  date: number;
  id: number;
  site: number;
};

let cache: { at: number; data: DeepDesertInvoice[] } | null = null;

export function clearDeepDesertInvoiceCacheForTests(): void {
  cache = null;
}

export function formatInvoiceAmountIls(amount: number): string {
  return new Intl.NumberFormat("he-IL", {
    style: "currency",
    currency: "ILS",
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  }).format(amount);
}

export function joinInvoiceItems(parts: string[]): string {
  const cleaned = parts
    .map(part => part.replace(/\s+/g, " ").trim())
    .filter(Boolean);
  return Array.from(new Set(cleaned)).join(" · ");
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

export function selectLastInvoices(
  rows: ParsedInvoiceRow[],
  limit = LAST_INVOICE_LIMIT,
): DeepDesertInvoice[] {
  return rows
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

function headerIndex(labels: string[], candidates: string[]): number {
  const normalized = labels.map(label => label.replace(/\s+/g, " ").trim().toLowerCase());
  for (const candidate of candidates) {
    const needle = candidate.toLowerCase();
    const exact = normalized.findIndex(label => label === needle);
    if (exact >= 0) return exact;
  }
  for (const candidate of candidates) {
    const needle = candidate.toLowerCase();
    const partial = normalized.findIndex(label => label.includes(needle));
    if (partial >= 0) return partial;
  }
  return -1;
}

export function invoiceColumnsFromHeader(html: string): ColumnMap | null {
  const headerRow =
    html.match(/<tr[^>]*ds-columns-row[^>]*>([\s\S]*?)<\/tr>/i) ||
    html.match(/<tr\b[^>]*>([\s\S]*?)<\/tr>/i);
  if (!headerRow) return null;
  const labels = Array.from(headerRow[1].matchAll(/<t[hd]\b[^>]*>([\s\S]*?)<\/t[hd]>/gi)).map(m =>
    stripTags(m[1]),
  );
  if (!labels.length) return null;
  const columns: ColumnMap = {
    name: headerIndex(labels, NAME_HEADERS),
    items: headerIndex(labels, ITEM_HEADERS),
    amount: headerIndex(labels, AMOUNT_HEADERS),
    date: headerIndex(labels, DATE_HEADERS),
    id: headerIndex(labels, ID_HEADERS),
    site: headerIndex(labels, SITE_HEADERS),
  };
  if (columns.name < 0 || columns.amount < 0) return null;
  return columns;
}

function cellText(cells: string[], index: number): string {
  if (index < 0 || index >= cells.length) return "";
  return cells[index] || "";
}

function rowDetailPath(rowHtml: string): string | null {
  const href = rowHtml.match(/href="(\/he\/CMS\/[^"]+)"/i)?.[1];
  if (href && !/logout|login/i.test(href)) return href;
  return null;
}

function looksLikeDeepDesert(site: string | null | undefined, html = ""): boolean {
  const text = `${site || ""} ${html}`.toLowerCase();
  if (/deep_siam|deep siam|דיפ סיאם|דיפסיאם/.test(text) && !/deep_desert|deep desert|דיפ דזרט|deepdesert/.test(text)) {
    return false;
  }
  return true;
}

export function parseInvoiceListHtml(html: string): ParsedInvoiceRow[] {
  const columns = invoiceColumnsFromHeader(html);
  if (!columns) return [];
  const rows: ParsedInvoiceRow[] = [];
  const rowRe = /<tr\b([^>]*)>([\s\S]*?)<\/tr>/gi;
  let match: RegExpExecArray | null;
  while ((match = rowRe.exec(html))) {
    const attrs = match[1] || "";
    if (/ds-columns-row/i.test(attrs)) continue;
    const body = match[2] || "";
    if (/<th\b/i.test(body) && !/<td\b/i.test(body)) continue;
    const cells = Array.from(body.matchAll(/<td\b[^>]*>([\s\S]*?)<\/td>/gi)).map(m => stripTags(m[1]));
    if (cells.length <= Math.max(columns.name, columns.amount)) continue;
    const customerName = cellText(cells, columns.name);
    const amountToPay = parseCmsNumber(cellText(cells, columns.amount));
    if (!customerName || amountToPay === null) continue;
    const id =
      attrs.match(/data-item="([^"]+)"/i)?.[1] ||
      cellText(cells, columns.id) ||
      `${customerName}-${cellText(cells, columns.date)}-${amountToPay}`;
    const date = cellText(cells, columns.date) || null;
    const items = cellText(cells, columns.items);
    const site = cellText(cells, columns.site) || attrs.match(/data-site="([^"]+)"/i)?.[1] || null;
    if (!looksLikeDeepDesert(site)) continue;
    rows.push({
      id,
      customerName,
      items,
      amountToPay,
      date,
      sortKey: parseInvoiceDateKey(date) || Number(id) || 0,
      detailPath: rowDetailPath(body),
      site,
    });
  }
  return rows;
}

export function parseInvoiceItemsFromDetailHtml(html: string): string {
  const columnsHtml =
    html.match(/<tr[^>]*ds-columns-row[^>]*>([\s\S]*?)<\/tr>/i) ||
    html.match(/<table\b[^>]*>[\s\S]*?<tr\b[^>]*>([\s\S]*?)<\/tr>/i);
  if (columnsHtml) {
    const labels = Array.from(columnsHtml[1].matchAll(/<t[hd]\b[^>]*>([\s\S]*?)<\/t[hd]>/gi)).map(m =>
      stripTags(m[1]),
    );
    const itemCol = headerIndex(labels, ITEM_HEADERS);
    if (itemCol >= 0) {
      const items: string[] = [];
      const rowRe = /<tr\b[^>]*>([\s\S]*?)<\/tr>/gi;
      let match: RegExpExecArray | null;
      let first = true;
      while ((match = rowRe.exec(html))) {
        if (first) {
          first = false;
          continue;
        }
        const cells = Array.from(match[1].matchAll(/<td\b[^>]*>([\s\S]*?)<\/td>/gi)).map(m => stripTags(m[1]));
        if (cells[itemCol]) items.push(cells[itemCol]);
      }
      const joined = joinInvoiceItems(items);
      if (joined) return joined;
    }
  }
  const labeled = html.match(
    /(?:פריטים|פירוט|תיאור)\s*[:：]?\s*<\/[^>]+>\s*<[^>]+>([\s\S]*?)<\//i,
  );
  if (labeled) return stripTags(labeled[1]);
  return "";
}

export function discoverInvoiceListPaths(html: string): string[] {
  const found: string[] = [];
  const re = /<a\b[^>]*href="([^"]+)"[^>]*>([\s\S]*?)<\/a>/gi;
  let match: RegExpExecArray | null;
  while ((match = re.exec(html))) {
    const href = match[1];
    const text = stripTags(match[2]);
    if (!/\/he\/CMS\//i.test(href) && !/^\/he\/CMS\//i.test(href)) continue;
    if (/חשבונ|invoice|documents|מסמכ/i.test(`${href} ${text}`)) {
      const path = href.startsWith("http") ? new URL(href).pathname : href;
      if (!found.includes(path)) found.push(path);
    }
  }
  return found;
}

function pageLooksLikeInvoiceList(html: string): boolean {
  return Boolean(invoiceColumnsFromHeader(html)) && /חשבונ|invoice|לקוח|סכום/i.test(html);
}

function extractView(html: string): string | null {
  return (
    html.match(/View["']?\s*[:=]\s*["'](\\\\?_CMS\\\\[^"']+)["']/)?.[1] ||
    html.match(/data-view="([^"]+)"/i)?.[1] ||
    null
  );
}

function extractDataSetId(html: string): string | null {
  return (
    html.match(/DSTotalRecords_([A-Za-z0-9_]+)/)?.[1] ||
    html.match(/id="([A-Za-z0-9_]*DataSet)"/)?.[1] ||
    null
  );
}

function extractTotal(html: string, dataSetId: string | null): number {
  if (!dataSetId) return 0;
  const match = html.match(new RegExp(`DSTotalRecords_${dataSetId}[\\s\\S]{0,80}<span>(\\d+)</span>`));
  return match ? Number(match[1]) : 0;
}

async function switchListToDeepDesert(html: string, path: string): Promise<string> {
  if (/deep_desert/.test(html) && /selected[^>]*deep_desert|deep_desert[^>]*selected/i.test(html)) {
    return html;
  }
  const view = extractView(html);
  if (!view) return html;
  const treeId = html.match(/id="([A-Za-z0-9_]*Tree)"/)?.[1];
  try {
    const payload = await postCmsFetchForm(
      {
        Action: "SelectNode",
        View: view,
        Display: "Home",
        Site: DEEP_DESERT_SITE,
        Node: "",
        ElementId: treeId || "",
        CustomVars: "",
      },
      `https://deepsiam.club${path}`,
    );
    const elements = payload.refreshElements;
    if (elements && typeof elements === "object") {
      const joined = Object.values(elements as Record<string, unknown>)
        .filter((value): value is string => typeof value === "string")
        .join("\n");
      if (joined) return joined;
    }
  } catch {
    // Site switch is optional: some invoice lists are already scoped, or have no tree.
  }
  return html;
}

async function loadMoreRows(
  html: string,
  path: string,
  existing: ParsedInvoiceRow[],
): Promise<ParsedInvoiceRow[]> {
  const view = extractView(html);
  const dataSetId = extractDataSetId(html);
  if (!view || !dataSetId) return existing;
  const total = extractTotal(html, dataSetId);
  const rows = existing.slice();
  let pages = 0;
  while (rows.length < Math.max(total, LAST_INVOICE_LIMIT) && rows.length < 80 && pages < MAX_LIST_PAGES) {
    pages += 1;
    const more = await postCmsFetchForm(
      {
        Action: "LoadMore",
        View: view,
        Display: "Home",
        LastClass: rows.length % 2 ? "dark_row" : "light_row",
        ElementId: dataSetId,
        CustomVars: "",
      },
      `https://deepsiam.club${path}`,
    );
    const body =
      more.loadMore && typeof more.loadMore === "object"
        ? String((more.loadMore as Record<string, unknown>).Body || "")
        : "";
    const next = parseInvoiceListHtml(`<table>${body}</table>`);
    if (!next.length) break;
    rows.push(...next);
  }
  return rows;
}

async function fillMissingItems(rows: ParsedInvoiceRow[]): Promise<ParsedInvoiceRow[]> {
  const filled: ParsedInvoiceRow[] = [];
  for (const row of rows) {
    if (row.items.trim()) {
      filled.push(row);
      continue;
    }
    let items = "";
    const detailPaths = [
      row.detailPath,
      `/he/CMS/Finances/Invoices/${encodeURIComponent(row.id)}/`,
      `/he/CMS/Finances/Invoice/${encodeURIComponent(row.id)}/`,
      `/he/CMS/Finances/Documents/${encodeURIComponent(row.id)}/`,
    ].filter((path): path is string => Boolean(path));
    for (const path of detailPaths) {
      try {
        items = parseInvoiceItemsFromDetailHtml(await fetchCmsPageHtml(path));
        if (items) break;
      } catch {
        items = "";
      }
    }
    filled.push({ ...row, items: items || "—" });
  }
  return filled;
}

async function readInvoiceList(path: string): Promise<ParsedInvoiceRow[]> {
  let html = await fetchCmsPageHtml(path);
  html = await switchListToDeepDesert(html, path);
  if (!pageLooksLikeInvoiceList(html) && !invoiceColumnsFromHeader(html)) return [];
  let rows = parseInvoiceListHtml(html);
  rows = await loadMoreRows(html, path, rows);
  return rows;
}

async function discoverPaths(): Promise<string[]> {
  const paths = [...INVOICE_LIST_CANDIDATES];
  try {
    const home = await fetchCmsPageHtml("/he/CMS/");
    for (const path of discoverInvoiceListPaths(home)) {
      if (!paths.includes(path)) paths.unshift(path);
    }
  } catch {
    // Home menu is optional; candidate finance URLs are tried next.
  }
  try {
    const finances = await fetchCmsPageHtml("/he/CMS/Finances/");
    for (const path of discoverInvoiceListPaths(finances)) {
      if (!paths.includes(path)) paths.unshift(path);
    }
  } catch {
    // Finances index may 404; candidates still cover the usual list URLs.
  }
  return paths;
}

export async function fetchDeepDesertRecentInvoices(): Promise<DeepDesertInvoice[]> {
  if (cache && Date.now() - cache.at < CACHE_MS) return cache.data;
  const paths = await discoverPaths();
  let lastError: unknown = null;
  for (const path of paths) {
    try {
      const rows = await readInvoiceList(path);
      if (!rows.length) continue;
      const newest = selectLastInvoices(await fillMissingItems(rows), LAST_INVOICE_LIMIT);
      cache = { at: Date.now(), data: newest };
      return newest;
    } catch (error) {
      lastError = error;
    }
  }
  if (lastError) throw lastError instanceof Error ? lastError : new Error("Deep Desert invoices unavailable");
  cache = { at: Date.now(), data: [] };
  return [];
}
