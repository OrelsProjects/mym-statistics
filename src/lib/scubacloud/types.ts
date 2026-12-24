export type MoneyAmount = {
  amount: number;
  currency?: string;
};

export type TodayTerminal = {
  name: string;
  amount: number;
};

export type TodayRevenue = {
  amount: number;
  currency?: string;
  updatedAt: string;
  previousSameTime?: number | null;
  dailyAverage?: number | null;
  terminals: TodayTerminal[];
};

export type PeriodTotals = {
  amount: number;
  previous?: number | null;
};

export type PaymentMethod = {
  name: string;
  amount: number;
};

export type PeriodTerminal = {
  name: string;
  amount: number;
  previous?: number | null;
};

export type ConversionTag = {
  name: string;
  calls: number;
  orders: number;
  successRate: number;
  value: number;
};

export type ConversionStats = {
  calls: number;
  orders: number;
  orderValue: number;
  tags: ConversionTag[];
};

export type DateRange = {
  from: string;
  to: string;
};

export type CategoryComparison = {
  name: string;
  /** Year-to-date amount, or null when the category is not in SCUBACLOUD. */
  amount: number | null;
  previous?: number | null;
  calls?: number | null;
  previousCalls?: number | null;
  orders?: number | null;
  previousOrders?: number | null;
};

export type PeriodRevenue = {
  revenue: PeriodTotals;
  receipts: PeriodTotals;
  receivables: PeriodTotals;
  paymentMethods: PaymentMethod[];
  terminals: PeriodTerminal[];
  /** Year-to-date income by the requested product categories. */
  incomeCategories?: CategoryComparison[];
  /** Year-to-date range used for the income totals (Israel time). */
  range?: DateRange;
  /** Date range used for the by-terminal list (the range selected on the page). */
  terminalsRange?: DateRange;
};

/** One Deep Desert invoice row for the statistics page (name, items, amount to pay). */
export type DeepDesertInvoice = {
  id: string;
  customerName: string;
  items: string;
  amountToPay: number;
  /** Invoice date as shown by SCUBACLOUD, when available. */
  date?: string | null;
};

export type DeepDesertDashboard = {
  revenue: PeriodTotals;
  receipts: PeriodTotals;
  receivables: PeriodTotals;
  incomeCategories: CategoryComparison[];
  range: DateRange;
};

export type DeepDesertInvoicesResponse = {
  invoices: DeepDesertInvoice[];
  error?: string;
  fetchedAt: string;
};

/** One open Deep Desert debtor: full name, invoice date, remaining balance. */
export type DeepDesertDebtor = {
  id: string;
  customerName: string;
  invoiceDate: string;
  amountToPay: number;
  invoiceNumber?: string | null;
};

export type DeepDesertDebtorsResponse = {
  debtors: DeepDesertDebtor[];
  totalCount: number;
  totalOpenBalance: number;
  error?: string;
  fetchedAt: string;
};

export type DeepDesertInvoiceLineItem = {
  description: string;
  quantity?: string | null;
  unitPrice?: string | null;
  amount?: string | null;
};

export type DeepDesertInvoiceField = {
  label: string;
  value: string;
};

/** Read-only details for one open Deep Desert invoice / receivable. */
export type DeepDesertDebtorDetails = {
  id: string;
  customerName: string;
  invoiceDate: string;
  amountToPay: number;
  invoiceNumber: string | null;
  accountNumber: string | null;
  items: string | null;
  customerArrived: string | null;
  agent: string | null;
  lastUpdated: string | null;
  gross: string | null;
  discounts: string | null;
  vat: string | null;
  paid: string | null;
  notes: string | null;
  balance: string | null;
  status: string | null;
  lineItems: DeepDesertInvoiceLineItem[];
  extraFields: DeepDesertInvoiceField[];
  /** Authenticated app URL for a CMS PDF/view, when the source provided one. */
  documentUrl: string | null;
  documentLabel: string | null;
  source: "receivables-row" | "receivables-row+modal";
};

export type DeepDesertDebtorDetailsResponse = {
  details: DeepDesertDebtorDetails | null;
  error?: string;
  fetchedAt: string;
};

export type ScubacloudDashboard = {
  todayRevenue: TodayRevenue;
  period: PeriodRevenue;
  conversion: ConversionStats;
  /** Deep Desert terminal (SCUBACLOUD site deep_desert): year-to-date income by category; null if unavailable. */
  deepDesert?: DeepDesertDashboard | null;
};

export type ScubacloudStatisticsResponse =
  | { configured: false; data: null; fetchedAt: string }
  | { configured: true; data: ScubacloudDashboard; fetchedAt: string };
