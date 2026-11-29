/**
 * Parse the HTML returned by SCUBACLOUD
 * POST /fetch  View=\_CMS\Finances\Summary  Display=ClientsideRequests
 * Action=UpdateSummaryReport  Payload={Site,Start,End,CompareTo}.
 *
 * Conversion rule (displayed "נתוני המרה"):
 * SCUBACLOUD attributes each tagged inbound call in the range to a campaign
 * tag (תג). "שיחות" is the number of those calls, "הזמנות" is the number of
 * orders the CMS tied to them, "הצלחה" is orders/calls, and "ערך ההזמנות"
 * is the value of those orders. Matching is performed inside the CMS; this
 * adapter only reads the summary table. We do not invent numbers, and we
 * do not write back to SCUBACLOUD.
 *
 * A separate join of MyMessages incoming phone_calls to CMS orders by
 * phone (order/payment created after the call, within 7 days) is not
 * implemented: the read-only summary endpoints do not expose order-level
 * phone numbers, and pulling itemized documents would be high volume.
 */

export type ParsedPaymentMethod = { name: string; amount: number };
export type ParsedTerminal = { name: string; amount: number };
export type ParsedConversionTag = {
  name: string;
  calls: number;
  orders: number;
  successRate: number;
  value: number;
};

export type ParsedCategory = {
  id: string;
  name: string;
  /** Realized amount ("נמכר בפועל"), the figure that corresponds to הכנסות. */
  sales: number;
  /** Reservations value ("סה״כ שווי ההזמנות"), when present. */
  reservations: number | null;
};

export type ParsedFinanceSummary = {
  income: number;
  receipts: number;
  receivables: number;
  paymentMethods: ParsedPaymentMethod[];
  terminals: ParsedTerminal[];
  categories: ParsedCategory[];
  conversion: {
    calls: number;
    orders: number;
    orderValue: number;
    tags: ParsedConversionTag[];
  };
};

/** Product categories Itzik asked to show on the statistics page, in this order. */
export const REQUESTED_INCOME_CATEGORIES = [
  "בית ספר לצלילה",
  "צלילות עם מדריך",
  "השכרת ציוד צלילה",
  "חנות צלילה",
  "שירותי מעבדה",
  "מועדוני צרכנות",
  "רופא צלילה",
] as const;

export type RequestedIncomeCategory = (typeof REQUESTED_INCOME_CATEGORIES)[number];

export function normalizeCategoryTitle(name: string): string {
  return name.replace(/\s+/g, " ").trim();
}

export type MappedRequestedCategory = {
  name: RequestedIncomeCategory;
  amount: number | null;
  sourceName: string | null;
  reservations: number | null;
  calls: number | null;
  orders: number | null;
  successRate: number | null;
};

export function mapRequestedIncomeCategories(
  categories: ParsedCategory[],
): MappedRequestedCategory[] {
  const byName = new Map<string, ParsedCategory>();
  for (const category of categories) {
    byName.set(normalizeCategoryTitle(category.name), category);
  }
  return REQUESTED_INCOME_CATEGORIES.map(name => {
    const found = byName.get(normalizeCategoryTitle(name));
    return {
      name,
      amount: found ? found.sales : null,
      sourceName: found ? found.name : null,
      reservations: found?.reservations ?? null,
      calls: null,
      orders: null,
      successRate: null,
    };
  });
}

export function mapRequestedConversionCategories(
  conversion: ParsedFinanceSummary["conversion"] | null | undefined,
): MappedRequestedCategory[] {
  const byName = new Map(
    (conversion?.tags || []).map(tag => [normalizeCategoryTitle(tag.name), tag] as const),
  );
  return REQUESTED_INCOME_CATEGORIES.map(name => {
    const found = byName.get(normalizeCategoryTitle(name));
    if (!found) {
      return {
        name,
        amount: null,
        sourceName: null,
        reservations: null,
        calls: null,
        orders: null,
        successRate: null,
      };
    }
    return {
      name,
      amount: found.value,
      sourceName: found.name,
      reservations: null,
      calls: found.calls,
      orders: found.orders,
      successRate: found.successRate,
    };
  });
}

const ENTITY_MAP: Record<string, string> = {
  "&nbsp;": " ",
  "&amp;": "&",
  "&quot;": '"',
  "&#039;": "'",
  "&#39;": "'",
  "&lt;": "<",
  "&gt;": ">",
  "&lrm;": "",
  "&rlm;": "",
};

function decodeEntities(text: string): string {
  return text
    .replace(/&[a-zA-Z#0-9]+;/g, match => ENTITY_MAP[match] ?? match)
    .replace(/&#(\d+);/g, (_, n) => String.fromCharCode(Number(n)))
    .replace(/&#x([0-9a-fA-F]+);/g, (_, n) => String.fromCharCode(parseInt(n, 16)));
}

export function stripTags(html: string): string {
  return decodeEntities(html.replace(/<script[\s\S]*?<\/script>/gi, " ").replace(/<[^>]+>/g, " ")).replace(
    /\s+/g,
    " ",
  ).trim();
}

/** Parse CMS amounts like "40,721", "₪0.00", "4,958". */
export function parseCmsNumber(text: string): number | null {
  const cleaned = decodeEntities(text)
    .replace(/[₪\s]/g, "")
    .replace(/,/g, "")
    .replace(/[^\d.+-]/g, "");
  if (!cleaned || cleaned === "-" || cleaned === "+" || cleaned === ".") return null;
  const value = Number(cleaned);
  return Number.isFinite(value) ? value : null;
}

/** "18%" → 0.18; already-fraction 0.18 stays 0.18; "18" → 0.18. */
export function parseSuccessRate(text: string): number | null {
  const raw = decodeEntities(text).trim();
  if (!raw) return null;
  const hasPercent = raw.includes("%");
  const value = parseCmsNumber(raw.replace(/%/g, ""));
  if (value === null) return null;
  if (hasPercent || value > 1) return value / 100;
  return value;
}

function sliceAfterHeading(html: string, heading: string): string {
  const idx = html.indexOf(heading);
  return idx === -1 ? "" : html.slice(idx);
}

function cutAtNextHeading(section: string, headings: string[]): string {
  let end = section.length;
  for (const heading of headings) {
    const idx = section.indexOf(heading, 1);
    if (idx > 0 && idx < end) end = idx;
  }
  return section.slice(0, end);
}

function extractTable(html: string): string | null {
  const match = html.match(/<table\b[\s\S]*?<\/table>/i);
  return match ? match[0] : null;
}

function tableRows(tableHtml: string): string[][] {
  const rows: string[][] = [];
  const trRe = /<tr\b[^>]*>([\s\S]*?)<\/tr>/gi;
  let tr: RegExpExecArray | null;
  while ((tr = trRe.exec(tableHtml))) {
    const cells: string[] = [];
    const cellRe = /<t[hd]\b[^>]*>([\s\S]*?)<\/t[hd]>/gi;
    let cell: RegExpExecArray | null;
    while ((cell = cellRe.exec(tr[1]))) {
      cells.push(stripTags(cell[1]));
    }
    if (cells.length) rows.push(cells);
  }
  return rows;
}

function kpiAmount(html: string, label: string): number | null {
  const re = new RegExp(
    `<h2>\\s*${label}\\s*</h2>\\s*<h3>\\s*<span\\b[^>]*>([\\s\\S]*?)</span>`,
    "i",
  );
  const match = html.match(re);
  if (!match) return null;
  return parseCmsNumber(stripTags(match[1]));
}

function parsePaymentMethods(html: string): ParsedPaymentMethod[] {
  const section = cutAtNextHeading(sliceAfterHeading(html, "תקבולים לפי שיטת תשלום"), [
    "תקבולים לפי מסוף",
    "פעילות דלפק רטוב",
    "נתוני המרה",
  ]);
  const table = extractTable(section);
  if (!table) return [];
  const titles = Array.from(table.matchAll(/<th\b[^>]*title="([^"]+)"/gi)).map(m =>
    decodeEntities(m[1]).trim(),
  );
  const rows = tableRows(table);
  const dataRow = rows.find(r => r.some(c => parseCmsNumber(c) !== null));
  if (!dataRow || !titles.length) return [];
  return titles
    .map((name, i) => {
      const amount = parseCmsNumber(dataRow[i] || "");
      if (!name || amount === null) return null;
      return { name, amount };
    })
    .filter((row): row is ParsedPaymentMethod => row !== null);
}

function parseTerminals(html: string): ParsedTerminal[] {
  const section = cutAtNextHeading(sliceAfterHeading(html, "תקבולים לפי מסוף"), [
    "פעילות דלפק רטוב",
    "נתוני המרה",
  ]);
  const terminals: ParsedTerminal[] = [];
  const re = /<h2>\s*([^<]+?)\s*<\/h2>\s*<h3>\s*<span\b[^>]*>([\s\S]*?)<\/span>/gi;
  let match: RegExpExecArray | null;
  while ((match = re.exec(section))) {
    const name = decodeEntities(match[1]).trim();
    const amount = parseCmsNumber(stripTags(match[2]));
    if (name && amount !== null) terminals.push({ name, amount });
  }
  return terminals;
}


function parseCategories(html: string): ParsedCategory[] {
  const categories: ParsedCategory[] = [];
  const re = /<div class="PCWrapper" id="parent_cat_(\d+)">([\s\S]*?)<div class="expandedCats"/gi;
  let match: RegExpExecArray | null;
  while ((match = re.exec(html))) {
    const id = match[1];
    const body = match[2];
    const titleMatch =
      body.match(/data-item="\d+"\s*>([^<]+)<\/span>/i) ||
      body.match(/<div class="PCTitle[^"]*"[^>]*>[\s\S]*?>([^<]+)<\/span>/i);
    const name = titleMatch ? decodeEntities(titleMatch[1]).replace(/\s+/g, " ").trim() : "";
    const salesMatch = body.match(/class="PCSalesAmount">([^<]*)<\/div>/i);
    const sales = salesMatch ? parseCmsNumber(salesMatch[1]) : null;
    if (!name || sales === null) continue;
    const reservationsMatch = body.match(
      /class="PCIncomeAmount"[^>]*>\s*\(?([\s\S]*?)\)?\s*<span class="PCCostsAmount"/i,
    );
    const reservations = reservationsMatch ? parseCmsNumber(stripTags(reservationsMatch[1])) : null;
    categories.push({ id, name, sales, reservations });
  }
  return categories;
}

function parseConversion(html: string): ParsedFinanceSummary["conversion"] | null {
  const section = sliceAfterHeading(html, "נתוני המרה");
  if (!section) {
    return { calls: 0, orders: 0, orderValue: 0, tags: [] };
  }
  const table = extractTable(section);
  if (!table) return { calls: 0, orders: 0, orderValue: 0, tags: [] };
  const rows = tableRows(table);
  const tags: ParsedConversionTag[] = [];
  let totals: ParsedFinanceSummary["conversion"] | null = null;
  for (const row of rows) {
    const label = (row[0] || "").replace(/\s+/g, " ").trim();
    if (!label || label === "תג") continue;
    const calls = parseCmsNumber(row[1] || "");
    const orders = parseCmsNumber(row[2] || "");
    const successRate = parseSuccessRate(row[3] || "");
    const value = parseCmsNumber(row[4] || "");
    if (calls === null || orders === null || successRate === null || value === null) continue;
    const entry = { name: label, calls, orders, successRate, value };
    const normalizedLabel = label.replace(/["'״]/g, "");
    if (normalizedLabel === "סהכ") {
      totals = { calls, orders, orderValue: value, tags };
      continue;
    }
    tags.push(entry);
  }
  if (totals) return { ...totals, tags };
  return {
    calls: tags.reduce((s, t) => s + t.calls, 0),
    orders: tags.reduce((s, t) => s + t.orders, 0),
    orderValue: tags.reduce((s, t) => s + t.value, 0),
    tags,
  };
}

export function parseFinanceSummaryHtml(html: string): ParsedFinanceSummary | null {
  if (!html || !html.includes("הכנסות")) return null;
  const income = kpiAmount(html, "הכנסות");
  const receipts = kpiAmount(html, "תקבולים");
  const receivables = kpiAmount(html, "חייבים");
  if (income === null || receipts === null || receivables === null) return null;
  const conversion = parseConversion(html);
  if (!conversion) return null;
  return {
    income,
    receipts,
    receivables,
    paymentMethods: parsePaymentMethods(html),
    terminals: parseTerminals(html),
    categories: parseCategories(html),
    conversion,
  };
}

const ISO_DATE = /^\d{4}-\d{2}-\d{2}$/;

export function parseIsoDate(value: string): Date | null {
  if (!ISO_DATE.test(value)) return null;
  const date = new Date(`${value}T00:00:00`);
  return Number.isNaN(date.getTime()) ? null : date;
}

function formatIso(date: Date): string {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, "0");
  const d = String(date.getDate()).padStart(2, "0");
  return `${y}-${m}-${d}`;
}

/** Inclusive previous window of the same length, ending the day before `from`. */
export function previousInclusiveRange(
  from: string,
  to: string,
): { from: string; to: string } | null {
  const start = parseIsoDate(from);
  const end = parseIsoDate(to);
  if (!start || !end || end < start) return null;
  const days = Math.round((end.getTime() - start.getTime()) / 86400000) + 1;
  const prevEnd = new Date(start);
  prevEnd.setDate(prevEnd.getDate() - 1);
  const prevStart = new Date(prevEnd);
  prevStart.setDate(prevStart.getDate() - (days - 1));
  return { from: formatIso(prevStart), to: formatIso(prevEnd) };
}

export function dateInTimeZone(date: Date, timeZone: string): string {
  return new Intl.DateTimeFormat("en-CA", {
    timeZone,
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).format(date);
}

export const JERUSALEM_TZ = "Asia/Jerusalem";

function isExistingIsoDate(value: string): boolean {
  if (!ISO_DATE.test(value)) return false;
  const [year, month, day] = value.split("-").map(Number);
  const utc = new Date(Date.UTC(year, month - 1, day));
  return (
    utc.getUTCFullYear() === year &&
    utc.getUTCMonth() === month - 1 &&
    utc.getUTCDate() === day
  );
}

/** Current year from 1 January through today, in the given timezone (Israel by default). */
export function yearToDateRange(
  now: Date = new Date(),
  timeZone: string = JERUSALEM_TZ,
): { from: string; to: string } {
  const today = dateInTimeZone(now, timeZone);
  return { from: `${today.slice(0, 4)}-01-01`, to: today };
}

/**
 * Same calendar span last year: 1 January last year through today's month/day
 * last year (28 February when last year has no 29 February).
 */
export function previousYearToDateRange(
  now: Date = new Date(),
  timeZone: string = JERUSALEM_TZ,
): { from: string; to: string } {
  const today = dateInTimeZone(now, timeZone);
  const previousYear = String(Number(today.slice(0, 4)) - 1);
  let to = `${previousYear}-${today.slice(5)}`;
  if (!isExistingIsoDate(to)) {
    to = `${previousYear}-02-28`;
  }
  return { from: `${previousYear}-01-01`, to };
}

/** Terminals that actually recorded an amount in the range (hide zeros). */
export function terminalsWithActivity<T extends { amount: number }>(terminals: T[]): T[] {
  return terminals.filter(terminal => terminal.amount !== 0);
}
