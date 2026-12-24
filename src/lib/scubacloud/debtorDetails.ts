/**
 * Read-only details for one Deep Desert open invoice.
 *
 * Sources, in order:
 * 1. The Receivables AccountsData row already loaded for חשבוניות פתוחות
 *    (all 14 table columns, plus any PDF/view href in the row).
 * 2. If the CMS row/page exposes a modalInitiator, the same read-only modal
 *    render the browser sends when the invoice modal opens. Never submit the
 *    modal, never send save/pay/email actions.
 *
 * Missing fields stay empty. Nothing is invented.
 */
import {
  CMS_DEEP_DESERT_RECEIVABLES_JAR,
  cmsSameOriginPath,
  fetchCmsModalHtml,
  fetchCmsPageHtml,
} from "./cmsClient";
import {
  RECEIVABLES_PATH,
  RECEIVABLES_REFERER,
  parseInvoiceDateKey,
  receivablesColumnsFromHeader,
} from "./deepDesertInvoices";
import { excludeHiddenDeepDesertOpenDebtors } from "./deepDesertOpenDebtExclusions";
import { parseCmsNumber, stripTags } from "./parseSummary";
import type {
  DeepDesertDebtorDetails,
  DeepDesertInvoiceField,
  DeepDesertInvoiceLineItem,
} from "./types";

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

const REQUEST_TIMEOUT_MS = 15_000;
const DOCUMENT_HREF =
  /href\s*=\s*["']([^"']+)["'][^>]*>|href\s*=\s*["']([^"']+\.pdf[^"']*)["']/gi;

export type ParsedDebtorDetailsRow = {
  id: string;
  customerName: string;
  invoiceDate: string;
  amountToPay: number;
  invoiceNumber: string | null;
  sortKey: number;
  cancelled: boolean;
  paid: boolean;
  openBalance: number | null;
  accountNumber: string | null;
  items: string | null;
  customerArrived: string | null;
  agent: string | null;
  lastUpdated: string | null;
  gross: string | null;
  discounts: string | null;
  vat: string | null;
  paidAmount: string | null;
  notes: string | null;
  balanceText: string | null;
  status: string | null;
  documentHref: string | null;
  documentLabel: string | null;
  rowHtml: string;
};

export type CmsInvoiceModalTarget = {
  view: string;
  display: string;
  modalId: string;
  fields: Record<string, string>;
};

function formatInvoiceDate(raw: string | null | undefined): string {
  const text = (raw || "").trim();
  if (!text) return "—";
  const key = parseInvoiceDateKey(text);
  if (!key) return text;
  const date = new Date(key);
  const day = String(date.getUTCDate()).padStart(2, "0");
  const month = String(date.getUTCMonth() + 1).padStart(2, "0");
  return `${day}.${month}.${date.getUTCFullYear()}`;
}

function isPaidBalance(balance: string): boolean {
  return /שולם|PAID/i.test(balance);
}

function isCancelledBalance(balance: string, invoice = "", rowHtml = ""): boolean {
  return /מבוטל|CANCEL/i.test(`${balance} ${invoice} ${rowHtml}`);
}

function parseOpenBalance(balance: string): number | null {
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

function present(value: string | null | undefined): string | null {
  const text = (value || "").replace(/\s+/g, " ").trim();
  return text ? text : null;
}

function attr(tag: string, name: string): string {
  return tag.match(new RegExp(`\\b${name}=["']([^"']*)["']`, "i"))?.[1] ?? "";
}

function rawCells(rowHtml: string): string[] {
  return Array.from(rowHtml.matchAll(/<td\b[^>]*>([\s\S]*?)<\/td>/gi)).map(m => m[1] || "");
}

function firstDocumentLink(html: string): { href: string; label: string } | null {
  const links = Array.from(html.matchAll(/<a\b([^>]*)>([\s\S]*?)<\/a>/gi));
  for (const match of links) {
    const href = attr(match[1] || "", "href");
    const path = cmsSameOriginPath(href);
    if (!path) continue;
    const label = stripTags(match[2] || "") || "צפייה במסמך";
    const haystack = `${href} ${label}`.toLowerCase();
    if (
      /\.pdf(\b|$)/i.test(href) ||
      /pdf|invoice|חשבונית|הדפס|download|מסמך|view/i.test(haystack)
    ) {
      return { href: path, label };
    }
  }
  DOCUMENT_HREF.lastIndex = 0;
  const pdf = html.match(/href\s*=\s*["']([^"']+\.pdf[^"']*)["']/i);
  if (pdf?.[1] && cmsSameOriginPath(pdf[1])) {
    return { href: cmsSameOriginPath(pdf[1])!, label: "צפייה ב-PDF" };
  }
  return null;
}

function statusFromRow(balanceText: string, cancelled: boolean, paid: boolean): string | null {
  if (cancelled) return "מבוטל";
  if (paid) return "שולם";
  if (parseOpenBalance(balanceText) != null) return "פתוח";
  return present(balanceText);
}

export function parseDebtorDetailsRowsHtml(html: string): ParsedDebtorDetailsRow[] {
  const columns = receivablesColumnsFromHeader(html) || FALLBACK_COLUMNS;
  if (columns.balance < 0 || columns.created < 0 || columns.name < 0) return [];
  const rows: ParsedDebtorDetailsRow[] = [];
  const rowRe = /<tr\b([^>]*)>([\s\S]*?)<\/tr>/gi;
  let match: RegExpExecArray | null;
  while ((match = rowRe.exec(html))) {
    const attrs = match[1] || "";
    if (/ds-columns-row/i.test(attrs)) continue;
    const body = match[2] || "";
    if (/<th\b/i.test(body) && !/<td\b/i.test(body)) continue;
    const htmlCells = rawCells(body);
    const cells = htmlCells.map(value => stripTags(value));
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
    const document = firstDocumentLink(`${attrs} ${body}`);
    rows.push({
      id,
      customerName,
      invoiceDate: formatInvoiceDate(created),
      amountToPay: openBalance ?? 0,
      invoiceNumber: invoice || null,
      sortKey: 0,
      cancelled,
      paid,
      openBalance,
      accountNumber: present(cell(cells, columns.id) || id),
      items: present(cell(cells, columns.items)),
      customerArrived: present(cell(cells, columns.arrived)),
      agent: present(cell(cells, columns.agent)),
      lastUpdated: present(cell(cells, columns.updated)),
      gross: present(cell(cells, columns.gross)),
      discounts: present(cell(cells, columns.discounts)),
      vat: present(cell(cells, columns.vat)),
      paidAmount: present(cell(cells, columns.paid)),
      notes: present(cell(cells, columns.notes)),
      balanceText: present(balanceText),
      status: statusFromRow(balanceText, cancelled, paid),
      documentHref: document?.href || null,
      documentLabel: document?.label || null,
      rowHtml: `<tr ${attrs}>${body}</tr>`,
    });
  }
  return rows;
}

export function selectOpenDebtorDetails(rows: ParsedDebtorDetailsRow[]): ParsedDebtorDetailsRow[] {
  return excludeHiddenDeepDesertOpenDebtors(
    rows.filter(row => !row.cancelled && !row.paid && (row.openBalance ?? 0) > 0),
  );
}

function modalTag(html: string, modalId: string): string {
  const escaped = modalId.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
  return (
    html.match(new RegExp(`<[^>]+\\bid=["']${escaped}["'][^>]*>`, "i"))?.[0] ||
    html.match(new RegExp(`<[^>]+\\bid=["']${escaped}["'][^>]*>`, "i"))?.[0] ||
    ""
  );
}

function customLinkMap(pageHtml: string, modalId: string): Record<string, string> {
  const escaped = modalId.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
  const block = pageHtml.match(
    new RegExp(
      `registerModal\\(\\s*['"]${escaped}['"][\\s\\S]{0,400}?\\{([\\s\\S]*?)\\}\\s*\\)`,
      "i",
    ),
  )?.[1];
  if (!block) return {};
  const map: Record<string, string> = {};
  for (const match of Array.from(block.matchAll(/['"]?([A-Za-z0-9_]+)['"]?\s*:\s*['"]([^'"]+)['"]/g))) {
    map[match[1]] = match[2];
  }
  return map;
}

function initiatorTag(rowHtml: string, pageHtml: string, accountId: string): string {
  const fromRow =
    rowHtml.match(/<[^>]*\bmodalInitiator\b[^>]*>/i)?.[0] ||
    rowHtml.match(/<tr\b[^>]*\bmodalInitiator\b[^>]*>/i)?.[0] ||
    "";
  if (fromRow) return fromRow;
  if (/\bmodalInitiator\b/i.test(rowHtml) && /\bdata-for=/.test(rowHtml)) {
    return rowHtml.match(/<tr\b[^>]*>/i)?.[0] || rowHtml;
  }
  const escaped = accountId.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
  return (
    pageHtml.match(
      new RegExp(`<[^>]*\\bmodalInitiator\\b[^>]*\\bdata-item(?:Id)?=["']${escaped}["'][^>]*>`, "i"),
    )?.[0] ||
    pageHtml.match(
      new RegExp(`<[^>]*\\bdata-item(?:Id)?=["']${escaped}["'][^>]*\\bmodalInitiator\\b[^>]*>`, "i"),
    )?.[0] ||
    ""
  );
}

/** Discover the CMS invoice/account modal the Receivables row opens, if the HTML exposes one. */
export function findInvoiceModalTarget(
  pageHtml: string,
  rowHtml: string,
  accountId: string,
): CmsInvoiceModalTarget | null {
  const initiator = initiatorTag(rowHtml, pageHtml, accountId);
  const modalId = attr(initiator, "data-for");
  if (!modalId) return null;
  const modal = modalTag(pageHtml, modalId);
  const view = attr(modal, "data-view") || "\\_CMS\\Finances\\Receivables";
  const display = attr(modal, "data-display");
  if (!display) return null;
  if (/^(save|set|use|create|delete|remove|modify|update|add|pay|email|send)/i.test(display)) {
    return null;
  }
  const links = customLinkMap(pageHtml, modalId);
  const fields: Record<string, string> = {};
  const sourceAttrs = `${initiator} ${rowHtml.match(/<tr\b[^>]*>/i)?.[0] || ""}`;
  if (Object.keys(links).length) {
    for (const [field, dataAttr] of Object.entries(links)) {
      const value = attr(sourceAttrs, dataAttr) || attr(initiator, dataAttr);
      if (value) fields[field] = value;
    }
  } else {
    const itemId = attr(initiator, "data-itemId") || attr(initiator, "data-item") || accountId;
    const managerId = attr(initiator, "data-managerId");
    if (itemId) fields.ItemId = itemId;
    if (managerId) fields.ManagerId = managerId;
    for (const match of Array.from(initiator.matchAll(/\b(data-[a-z0-9_-]+)=["']([^"']*)["']/gi))) {
      const key = match[1];
      if (/^data-(for|item|itemid|managerid|site)$/i.test(key)) continue;
      const field = key.replace(/^data-/i, "");
      if (field && match[2] && !fields[field]) fields[field] = match[2];
    }
  }
  return { view, display, modalId, fields };
}

function pushField(fields: DeepDesertInvoiceField[], label: string, value: string | null | undefined) {
  const text = present(value);
  const name = present(label);
  if (!name || !text) return;
  if (fields.some(field => field.label === name && field.value === text)) return;
  fields.push({ label: name, value: text });
}

function looksLikeLineItemHeader(labels: string[]): boolean {
  const blob = labels.join(" ");
  return /פריט|תיאור|פירוט|מוצר|שירות|כמות|מחיר|סכום/.test(blob);
}

export function parseInvoiceModalHtml(html: string): {
  extraFields: DeepDesertInvoiceField[];
  lineItems: DeepDesertInvoiceLineItem[];
  notes: string | null;
  documentHref: string | null;
  documentLabel: string | null;
} {
  const extraFields: DeepDesertInvoiceField[] = [];
  const lineItems: DeepDesertInvoiceLineItem[] = [];
  let notes: string | null = null;

  for (const match of Array.from(html.matchAll(/<label\b[^>]*>([\s\S]*?)<\/label>/gi))) {
    const label = stripTags(match[1] || "");
    const after = html.slice((match.index || 0) + match[0].length).split(/<label\b/i)[0] || "";
    const inputValue =
      after.match(/<textarea\b[^>]*>([\s\S]*?)<\/textarea>/i)?.[1] ||
      after.match(/<(?:input|select)\b[^>]*\bvalue=["']([^"']*)["']/i)?.[1] ||
      "";
    const text = present(
      stripTags(inputValue) || stripTags(after.split(/<(?:table|div|h[1-6]|ul|ol|form)\b/i)[0] || ""),
    );
    if (/הערות|notes|remarks/i.test(label) && text) notes = text;
    else pushField(extraFields, label, text);
  }

  const tables = Array.from(html.matchAll(/<table\b[^>]*>([\s\S]*?)<\/table>/gi));
  for (const table of tables) {
    const tableHtml = table[1] || "";
    const rows = Array.from(tableHtml.matchAll(/<tr\b[^>]*>([\s\S]*?)<\/tr>/gi)).map(row =>
      Array.from((row[1] || "").matchAll(/<t[hd]\b[^>]*>([\s\S]*?)<\/t[hd]>/gi)).map(cellHtml =>
        stripTags(cellHtml[1] || ""),
      ),
    );
    if (!rows.length) continue;
    const header = rows[0];
    if (looksLikeLineItemHeader(header) && rows.length > 1) {
      const descIdx = header.findIndex(label => /פריט|תיאור|פירוט|מוצר|שירות/.test(label));
      const qtyIdx = header.findIndex(label => /כמות/.test(label));
      const priceIdx = header.findIndex(label => /מחיר/.test(label));
      const amountIdx = header.findIndex(label => /סכום|סה.?כ/.test(label));
      for (const row of rows.slice(1)) {
        const description = present(descIdx >= 0 ? row[descIdx] : row[0]);
        if (!description) continue;
        lineItems.push({
          description,
          quantity: qtyIdx >= 0 ? present(row[qtyIdx]) : null,
          unitPrice: priceIdx >= 0 ? present(row[priceIdx]) : null,
          amount: amountIdx >= 0 ? present(row[amountIdx]) : present(row[row.length - 1]),
        });
      }
      continue;
    }
    for (const row of rows) {
      if (row.length === 2) pushField(extraFields, row[0], row[1]);
    }
  }

  for (const match of Array.from(html.matchAll(/<dt\b[^>]*>([\s\S]*?)<\/dt>\s*<dd\b[^>]*>([\s\S]*?)<\/dd>/gi))) {
    pushField(extraFields, stripTags(match[1] || ""), stripTags(match[2] || ""));
  }

  const notesArea = html.match(/<(?:textarea|div|p)\b[^>]*(?:notes|remarks|הערות)[^>]*>([\s\S]*?)<\/(?:textarea|div|p)>/i);
  if (!notes && notesArea) notes = present(stripTags(notesArea[1] || ""));

  const document = firstDocumentLink(html);
  return {
    extraFields,
    lineItems,
    notes,
    documentHref: document?.href || null,
    documentLabel: document?.label || null,
  };
}

export function detailsFromRow(row: ParsedDebtorDetailsRow): DeepDesertDebtorDetails {
  return {
    id: row.id,
    customerName: row.customerName,
    invoiceDate: row.invoiceDate,
    amountToPay: row.amountToPay,
    invoiceNumber: present(row.invoiceNumber),
    accountNumber: row.accountNumber,
    items: row.items,
    customerArrived: row.customerArrived,
    agent: row.agent,
    lastUpdated: row.lastUpdated,
    gross: row.gross,
    discounts: row.discounts,
    vat: row.vat,
    paid: row.paidAmount,
    notes: row.notes,
    balance: row.balanceText,
    status: row.status,
    lineItems: row.items ? [{ description: row.items }] : [],
    extraFields: [],
    documentUrl: row.documentHref ? `/api/statistics/debtors/${encodeURIComponent(row.id)}/document` : null,
    documentLabel: row.documentHref ? row.documentLabel || "צפייה במסמך" : null,
    source: "receivables-row",
  };
}

export function mergeModalDetails(
  base: DeepDesertDebtorDetails,
  modalHtml: string,
): DeepDesertDebtorDetails {
  const parsed = parseInvoiceModalHtml(modalHtml);
  const extraFields = parsed.extraFields.filter(field => {
    const known = [
      base.customerName,
      base.invoiceNumber,
      base.accountNumber,
      base.items,
      base.notes,
      base.invoiceDate,
    ];
    return !known.includes(field.value);
  });
  return {
    ...base,
    notes: parsed.notes || base.notes,
    lineItems: parsed.lineItems.length ? parsed.lineItems : base.lineItems,
    extraFields,
    documentUrl:
      parsed.documentHref || base.documentUrl
        ? `/api/statistics/debtors/${encodeURIComponent(base.id)}/document`
        : null,
    documentLabel: parsed.documentLabel || base.documentLabel,
    source: "receivables-row+modal",
  };
}

export async function loadInvoiceModalHtml(
  target: CmsInvoiceModalTarget,
): Promise<string> {
  return fetchCmsModalHtml({
    view: target.view,
    display: target.display,
    modalId: target.modalId,
    fields: target.fields,
    referer: RECEIVABLES_REFERER,
    timeoutMs: REQUEST_TIMEOUT_MS,
    jarKey: CMS_DEEP_DESERT_RECEIVABLES_JAR,
  });
}

export async function readReceivablesPageHtml(): Promise<string> {
  return fetchCmsPageHtml(
    RECEIVABLES_PATH,
    true,
    REQUEST_TIMEOUT_MS,
    CMS_DEEP_DESERT_RECEIVABLES_JAR,
  );
}
