/**
 * Open Deep Desert debtors from SCUBACLOUD Finances > Receivables
 * (/he/CMS/Finances/Receivables/, table manager AccountsData).
 *
 * Read-only: GET the Receivables page, SelectNode for site deep_desert, then
 * the session-only "חוב" ToggleCheck (data-id 1|150000) plus LoadMore.
 * Never call saveFilters, never create/edit/pay. Invoice modal HTML may be
 * read later by the details endpoint; the list load itself never opens modals.
 * Deep Siam debtors are not loaded.
 *
 * Uses a dedicated SCUBACLOUD login jar so a concurrent Deep Siam SelectNode
 * cannot flip this PHP session. After the site switch, the Receivables tree
 * must show deep_desert as the active node or the load fails without caching.
 */
import {
  CMS_DEEP_DESERT_RECEIVABLES_JAR,
  fetchCmsPageHtml,
  postCmsFetchForm,
} from "./cmsClient";
import {
  ACCOUNTS_MANAGER,
  DEEP_DESERT_SITE,
  RECEIVABLES_PATH,
  RECEIVABLES_REFERER,
  assertDeepDesertReceivableRows,
  assertDeepDesertReceivablesSite,
  ensureReceivablesDebtFilter,
  parseInvoiceDateKey,
  receivablesColumnsFromHeader,
  receivablesDebtFilterTarget,
  receivablesActiveSite,
  receivablesHtmlFromRefresh,
  receivablesTreeTarget,
  setReceivablesDebtFilter,
  tableHtmlFromRefresh,
  totalRecords,
} from "./deepDesertInvoices";
import { excludeHiddenDeepDesertOpenDebtors } from "./deepDesertOpenDebtExclusions";
import { parseCmsNumber, stripTags } from "./parseSummary";
import { withReceivablesSession } from "./receivablesLock";
import type { DeepDesertDebtor } from "./types";
import {
  detailsFromRow,
  findInvoiceModalTarget,
  loadInvoiceModalHtml,
  mergeModalDetails,
  parseDebtorDetailsRowsHtml,
  parseInvoiceModalHtml,
  readReceivablesPageHtml,
  selectOpenDebtorDetails,
  type ParsedDebtorDetailsRow,
} from "./debtorDetails";
import type { DeepDesertDebtorDetails } from "./types";

const CACHE_MS = 2 * 60 * 1000;
const REQUEST_TIMEOUT_MS = 15_000;
const MAX_LOAD_MORE = 30;

export type ParsedDebtorRow = DeepDesertDebtor & {
  sortKey: number;
  cancelled: boolean;
  paid: boolean;
  openBalance: number | null;
};

export type DeepDesertDebtorsData = {
  debtors: DeepDesertDebtor[];
  totalCount: number;
  totalOpenBalance: number;
};

let cache: { at: number; data: DeepDesertDebtorsData } | null = null;
let inflight: Promise<DeepDesertDebtorsData> | null = null;
let detailsCache: { at: number; rows: ParsedDebtorDetailsRow[]; pageHtml: string } | null = null;
const documentHrefById = new Map<string, string>();

export function clearDeepDesertDebtorCacheForTests(): void {
  cache = null;
  inflight = null;
  detailsCache = null;
  documentHrefById.clear();
}

export function getCachedDebtorDocumentHref(id: string): string | null {
  return documentHrefById.get(id) || null;
}

export function formatDebtorInvoiceDate(raw: string | null | undefined): string {
  const text = (raw || "").trim();
  if (!text) return "—";
  const key = parseInvoiceDateKey(text);
  if (!key) return text;
  const date = new Date(key);
  const day = String(date.getUTCDate()).padStart(2, "0");
  const month = String(date.getUTCMonth() + 1).padStart(2, "0");
  return `${day}.${month}.${date.getUTCFullYear()}`;
}

export function isPaidBalance(balance: string): boolean {
  return /שולם|PAID/i.test(balance);
}

export function isCancelledBalance(balance: string, invoice = "", rowHtml = ""): boolean {
  return /מבוטל|CANCEL/i.test(`${balance} ${invoice} ${rowHtml}`);
}

/** Open remaining balance from יתרה. Paid, cancelled, zero and negative rows are not debtors. */
export function parseOpenBalance(balance: string): number | null {
  const text = (balance || "").replace(/\s+/g, " ").trim();
  if (!text || isPaidBalance(text) || isCancelledBalance(text)) return null;
  const amount = parseCmsNumber(text);
  if (amount === null || amount <= 0) return null;
  return amount;
}

function cell(cells: string[], index: number): string {
  if (index < 0 || index >= cells.length) return "";
  return cells[index] || "";
}

const FALLBACK_COLUMNS = {
  id: 0,
  created: 1,
  items: 2,
  name: 3,
  invoice: 5,
  gross: 8,
  discounts: 9,
  balance: 13,
  arrived: 4,
  agent: 6,
  updated: 7,
  vat: 10,
  paid: 11,
  notes: 12,
};

export function parseDebtorRowsHtml(html: string): ParsedDebtorRow[] {
  const columns = receivablesColumnsFromHeader(html) || FALLBACK_COLUMNS;
  if (columns.balance < 0 || columns.created < 0 || columns.name < 0) return [];
  const rows: ParsedDebtorRow[] = [];
  const rowRe = /<tr\b([^>]*)>([\s\S]*?)<\/tr>/gi;
  let match: RegExpExecArray | null;
  while ((match = rowRe.exec(html))) {
    const attrs = match[1] || "";
    if (/ds-columns-row/i.test(attrs)) continue;
    const body = match[2] || "";
    if (/<th\b/i.test(body) && !/<td\b/i.test(body)) continue;
    const cells = Array.from(body.matchAll(/<td\b[^>]*>([\s\S]*?)<\/td>/gi)).map(m => stripTags(m[1]));
    if (cells.length <= Math.max(columns.name, columns.balance, columns.created)) continue;
    const customerName = cell(cells, columns.name);
    if (!customerName) continue;
    const created = cell(cells, columns.created) || null;
    const invoice = cell(cells, columns.invoice);
    const balanceText = cell(cells, columns.balance);
    const cancelled = isCancelledBalance(balanceText, invoice, body);
    const paid = isPaidBalance(balanceText);
    const openBalance = cancelled || paid ? null : parseOpenBalance(balanceText);
    const id =
      cell(cells, columns.id) ||
      attrs.match(/data-item="([^"]+)"/i)?.[1] ||
      `${customerName}-${created || ""}`;
    rows.push({
      id,
      customerName,
      invoiceDate: formatDebtorInvoiceDate(created),
      amountToPay: openBalance ?? 0,
      invoiceNumber: invoice || null,
      sortKey: parseInvoiceDateKey(created) || Number(id) || 0,
      cancelled,
      paid,
      openBalance,
    });
  }
  return rows;
}

export function selectOpenDebtors(rows: ParsedDebtorRow[]): DeepDesertDebtor[] {
  return excludeHiddenDeepDesertOpenDebtors(
    rows
      .filter(row => !row.cancelled && !row.paid && (row.openBalance ?? 0) > 0)
      .slice()
      .sort((a, b) => b.sortKey - a.sortKey || b.id.localeCompare(a.id, "en", { numeric: true }))
      .map(({ id, customerName, invoiceDate, amountToPay, invoiceNumber }) => ({
        id,
        customerName,
        invoiceDate,
        amountToPay,
        invoiceNumber: invoiceNumber || null,
      })),
  );
}

export function summarizeDebtors(debtors: DeepDesertDebtor[]): DeepDesertDebtorsData {
  return {
    debtors,
    totalCount: debtors.length,
    totalOpenBalance: debtors.reduce((sum, row) => sum + row.amountToPay, 0),
  };
}

const DEBTORS_JAR = CMS_DEEP_DESERT_RECEIVABLES_JAR;

async function verifyDeepDesertReceivablesSession(
  payload?: Record<string, unknown> | null,
): Promise<string> {
  const pageHtml = await fetchCmsPageHtml(
    RECEIVABLES_PATH,
    true,
    REQUEST_TIMEOUT_MS,
    DEBTORS_JAR,
  );
  // The live page is the session's current tree. Refresh fragments can still
  // carry the previous site's markup, so they are not used as the site proof.
  assertDeepDesertReceivablesSite(pageHtml);
  if (payload) {
    const refreshHtml = receivablesHtmlFromRefresh(payload);
    if (/\bnode_selector\b/i.test(refreshHtml) && /\bactive_node\b/i.test(refreshHtml)) {
      assertDeepDesertReceivablesSite(refreshHtml);
    }
  }
  return pageHtml;
}

async function loadMoreRows(
  view: string,
  display: string,
  customVars: string,
  rows: ParsedDebtorRow[],
  total: number,
  tableHtml: string,
): Promise<{ rows: ParsedDebtorRow[]; html: string }> {
  const collected = rows.slice();
  let html = tableHtml;
  let pages = 0;
  while (collected.length < total && pages < MAX_LOAD_MORE) {
    pages += 1;
    let more: Record<string, unknown>;
    try {
      more = await postCmsFetchForm(
        {
          Action: "LoadMore",
          View: view,
          Display: display,
          LastClass: collected.length % 2 ? "dark_row" : "light_row",
          ElementId: `${ACCOUNTS_MANAGER}DataSet`,
          CustomVars: customVars,
        },
        RECEIVABLES_REFERER,
        REQUEST_TIMEOUT_MS,
        DEBTORS_JAR,
      );
    } catch {
      break;
    }
    const body =
      more.loadMore && typeof more.loadMore === "object"
        ? String((more.loadMore as Record<string, unknown>).Body || "")
        : "";
    assertDeepDesertReceivableRows(body);
    const next = parseDebtorRowsHtml(`<table>${body}</table>`);
    if (!next.length) break;
    collected.push(...next);
    html += `<table>${body}</table>`;
  }
  return { rows: collected, html };
}

async function loadDeepDesertDebtors(): Promise<DeepDesertDebtorsData> {
  const pageHtml = await fetchCmsPageHtml(
    RECEIVABLES_PATH,
    true,
    REQUEST_TIMEOUT_MS,
    DEBTORS_JAR,
  );
  const target = receivablesTreeTarget(pageHtml);
  if (!target || target.site !== DEEP_DESERT_SITE) {
    throw new Error("SCUBACLOUD Receivables tree for deep_desert was not found");
  }
  let payload = await postCmsFetchForm(
    {
      Action: "SelectNode",
      View: target.view,
      Display: target.display,
      Site: DEEP_DESERT_SITE,
      Node: target.node,
      ElementId: target.elementId,
      CustomVars: target.customVars,
    },
    RECEIVABLES_REFERER,
    REQUEST_TIMEOUT_MS,
    DEBTORS_JAR,
  );
  if (typeof payload.Site === "string" && payload.Site && payload.Site !== DEEP_DESERT_SITE) {
    throw new Error(
      `SCUBACLOUD Receivables SelectNode stayed on ${payload.Site} instead of deep_desert`,
    );
  }
  // Re-read the tree after SelectNode: LoadMore uses the session site, not the POST body.
  const verifiedHtml = await verifyDeepDesertReceivablesSession(payload);
  const verifiedSite =
    receivablesActiveSite(verifiedHtml) ||
    receivablesActiveSite(receivablesHtmlFromRefresh(payload));
  if (verifiedSite && verifiedSite !== DEEP_DESERT_SITE) {
    throw new Error(
      `SCUBACLOUD Receivables site switch to deep_desert did not stick (active site: ${verifiedSite})`,
    );
  }

  const filter = receivablesDebtFilterTarget(verifiedHtml, payload);
  let turnedFilterOn = false;
  const unfilteredPayload = payload;
  if (filter && !filter.checked) {
    try {
      payload = await setReceivablesDebtFilter(filter, true, REQUEST_TIMEOUT_MS, DEBTORS_JAR);
      turnedFilterOn = true;
    } catch {
      payload = unfilteredPayload;
    }
  }

  try {
    const tableHtml =
      tableHtmlFromRefresh(payload) ||
      (!turnedFilterOn && !filter?.checked ? tableHtmlFromRefresh(unfilteredPayload) : "");
    if (!tableHtml) {
      throw new Error("SCUBACLOUD Receivables SelectNode returned no AccountsData table");
    }
    assertDeepDesertReceivableRows(tableHtml);
    let rows = parseDebtorRowsHtml(tableHtml);
    if (!rows.length && !receivablesColumnsFromHeader(tableHtml)) {
      throw new Error("SCUBACLOUD Receivables table columns were not found");
    }
    const loaded = await loadMoreRows(
      target.view,
      target.display,
      target.customVars,
      rows,
      totalRecords(payload, verifiedHtml),
      tableHtml,
    );
    rows = loaded.rows;
    const finalHtml = await verifyDeepDesertReceivablesSession(payload);
    const finalSite = receivablesActiveSite(finalHtml);
    if (finalSite && finalSite !== DEEP_DESERT_SITE) {
      throw new Error(
        `SCUBACLOUD Receivables left deep_desert before debtors were cached (active site: ${finalSite})`,
      );
    }
    const openDetails = selectOpenDebtorDetails(parseDebtorDetailsRowsHtml(loaded.html));
    detailsCache = { at: Date.now(), rows: openDetails, pageHtml: `${verifiedHtml}\n${finalHtml}` };
    documentHrefById.clear();
    for (const row of openDetails) {
      if (row.documentHref) documentHrefById.set(row.id, row.documentHref);
    }
    return summarizeDebtors(selectOpenDebtors(rows));
  } finally {
    if (filter && (turnedFilterOn || filter.checked)) {
      try {
        await setReceivablesDebtFilter(filter, false, REQUEST_TIMEOUT_MS, DEBTORS_JAR);
      } catch {
        // Leave the isolated session as-is; the next debtors load selects deep_desert again.
      }
    }
  }
}

export async function fetchDeepDesertDebtors(): Promise<DeepDesertDebtorsData> {
  if (cache && Date.now() - cache.at < CACHE_MS) return cache.data;
  if (!inflight) {
    inflight = withReceivablesSession(loadDeepDesertDebtors)
      .then(data => {
        cache = { at: Date.now(), data };
        return data;
      })
      .catch(error => {
        cache = null;
        throw error;
      })
      .finally(() => {
        inflight = null;
      });
  }
  return inflight;
}

const DETAILS_ID = /^[\w.-]{1,80}$/;

export function isDebtorDetailsId(id: string): boolean {
  return DETAILS_ID.test(id);
}

/**
 * Read-only details for one open Deep Desert invoice.
 * Uses the cached Receivables row, then a CMS modal render only when the
 * page HTML exposes a modalInitiator. Never submits or mutates the invoice.
 */
export async function fetchDeepDesertDebtorDetails(
  id: string,
): Promise<DeepDesertDebtorDetails | null> {
  if (!isDebtorDetailsId(id)) return null;
  await fetchDeepDesertDebtors();
  if (!detailsCache) {
    cache = null;
    await fetchDeepDesertDebtors();
  }
  const row = detailsCache?.rows.find(item => item.id === id) || null;
  if (!row) return null;
  let details = detailsFromRow(row);
  try {
    const pageHtml = detailsCache?.pageHtml || (await readReceivablesPageHtml());
    const target = findInvoiceModalTarget(pageHtml, row.rowHtml, row.id);
    if (target) {
      const modalHtml = await withReceivablesSession(() => loadInvoiceModalHtml(target));
      details = mergeModalDetails(details, modalHtml);
      const modalDoc = parseInvoiceModalHtml(modalHtml).documentHref;
      if (modalDoc) documentHrefById.set(id, modalDoc);
    }
  } catch {
    // Keep the Receivables row details when the modal render is unavailable.
  }
  if (details.documentUrl && !documentHrefById.get(id) && row.documentHref) {
    documentHrefById.set(id, row.documentHref);
  }
  if (!documentHrefById.get(id)) {
    details = { ...details, documentUrl: null, documentLabel: null };
  }
  return details;
}
