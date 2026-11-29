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

export type PeriodRevenue = {
  revenue: PeriodTotals;
  receipts: PeriodTotals;
  receivables: PeriodTotals;
  paymentMethods: PaymentMethod[];
  terminals: PeriodTerminal[];
  /** Year-to-date range used for the income totals (Israel time). */
  range?: DateRange;
  /** Date range used for the by-terminal list (the range selected on the page). */
  terminalsRange?: DateRange;
};

export type ScubacloudDashboard = {
  todayRevenue: TodayRevenue;
  period: PeriodRevenue;
  conversion: ConversionStats;
};

export type ScubacloudStatisticsResponse =
  | { configured: false; data: null; fetchedAt: string }
  | { configured: true; data: ScubacloudDashboard; fetchedAt: string };
