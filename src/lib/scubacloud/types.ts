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

export type ScubacloudDashboard = {
  todayRevenue: TodayRevenue;
  period: PeriodRevenue;
  conversion: ConversionStats;
  /** Deep Desert terminal (SCUBACLOUD site deep_desert): year-to-date income by category; null if unavailable. */
  deepDesert?: { revenue: PeriodTotals; incomeCategories: CategoryComparison[]; range: DateRange } | null;
};

export type ScubacloudStatisticsResponse =
  | { configured: false; data: null; fetchedAt: string }
  | { configured: true; data: ScubacloudDashboard; fetchedAt: string };
