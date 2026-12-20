"use client";

import { useEffect, useState } from "react";
import axios from "axios";
import { ArrowDown, ArrowUp, Loader2 } from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import type {
  CategoryComparison,
  DeepDesertDebtor,
  DeepDesertDebtorsResponse,
  DeepDesertInvoice,
  DeepDesertInvoicesResponse,
  PeriodTotals,
  ScubacloudStatisticsResponse,
} from "@/lib/scubacloud/types";
import { cn } from "@/lib/utils";

const cardClass =
  "w-full rounded-2xl border border-[#E2E8F0] bg-white shadow-sm";

function formatIls(amount: number): string {
  const formatted = new Intl.NumberFormat("he-IL", {
    style: "currency",
    currency: "ILS",
    maximumFractionDigits: amount >= 1000 ? 0 : 2,
  }).format(amount);
  return formatted;
}

function formatInvoiceAmountIls(amount: number): string {
  return new Intl.NumberFormat("he-IL", {
    style: "currency",
    currency: "ILS",
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  }).format(amount);
}

function formatCompactIls(amount: number): string {
  const abs = Math.abs(amount);
  if (abs >= 1_000_000) {
    return `${(amount / 1_000_000).toLocaleString("he-IL", { maximumFractionDigits: 2 })} מיליון ₪`;
  }
  if (abs >= 1000) {
    return `${(amount / 1000).toLocaleString("he-IL", { maximumFractionDigits: 1 })} אלף ₪`;
  }
  return formatIls(amount);
}

function percentDelta(current: number, previous: number | null | undefined) {
  if (previous === null || previous === undefined || previous === 0) return null;
  return ((current - previous) / Math.abs(previous)) * 100;
}

function Delta({
  current,
  previous,
  invert = false,
}: {
  current: number;
  previous?: number | null;
  invert?: boolean;
}) {
  const value = percentDelta(current, previous);
  if (value === null) return null;
  const improved = invert ? value < 0 : value > 0;
  const label = `${value > 0 ? "+" : ""}${value.toLocaleString("he-IL", {
    maximumFractionDigits: 0,
  })}%`;
  return (
    <span
      dir="ltr"
      className={cn(
        "inline-flex rounded-full px-2 py-0.5 text-xs font-bold md:text-sm",
        improved ? "bg-[#ECFDF5] text-[#065F46]" : "bg-[#FFF1F2] text-[#9F1239]",
      )}
    >
      {label}
    </span>
  );
}

function YearDelta({
  current,
  previous,
  invert = false,
}: {
  current: number;
  previous?: number | null;
  invert?: boolean;
}) {
  const value = percentDelta(current, previous);
  if (value === null) return null;
  const up = value > 0;
  const down = value < 0;
  const improved = invert ? down : up;
  const worsened = invert ? up : down;
  const label = `${value > 0 ? "+" : ""}${value.toLocaleString("he-IL", {
    maximumFractionDigits: 0,
  })}%`;
  return (
    <span
      dir="ltr"
      className={cn(
        "inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-xs font-bold md:text-sm",
        improved ? "bg-[#ECFDF5] text-[#065F46]" : worsened ? "bg-[#FFF1F2] text-[#9F1239]" : "bg-[#F1F5F9] text-[#475569]",
      )}
    >
      {up ? <ArrowUp className="h-3.5 w-3.5" aria-hidden /> : null}
      {down ? <ArrowDown className="h-3.5 w-3.5" aria-hidden /> : null}
      {label}
    </span>
  );
}

function formatIsoHe(iso: string): string {
  const [year, month, day] = iso.split("-");
  if (!year || !month || !day) return iso;
  return `${day}.${month}.${year}`;
}


function CategoryRows({
  rows,
  emptyHint,
}: {
  rows: CategoryComparison[];
  emptyHint?: string;
}) {
  if (!rows.length) return null;
  const noneMapped = rows.every(row => row.amount === null);
  return (
    <div>
      {noneMapped && emptyHint ? (
        <p className="mb-2 text-xs font-medium text-[#64748B] md:text-sm">{emptyHint}</p>
      ) : null}
      <div className="space-y-1">
        {rows.map(row => (
          <div
            key={row.name}
            className="flex items-center justify-between gap-3 border-b border-[#E2E8F0] py-2 last:border-0"
          >
            <div className="min-w-0">
              <p className="truncate text-sm font-extrabold md:text-base">{row.name}</p>
              {row.amount != null && row.previous != null ? (
                <p className="text-xs font-medium text-[#64748B]">
                  בשנה שעברה <span dir="ltr">{formatCompactIls(row.previous)}</span>
                </p>
              ) : null}
              {row.calls != null && row.orders != null ? (
                <p className="text-xs font-medium text-[#64748B]" dir="ltr">
                  {row.calls.toLocaleString("he-IL")} / {row.orders.toLocaleString("he-IL")}
                </p>
              ) : null}
            </div>
            <div className="flex shrink-0 flex-col items-end gap-1">
              {row.amount == null ? (
                <span className="text-sm font-bold text-[#94A3B8]">—</span>
              ) : (
                <>
                  <span className="text-sm font-bold md:text-base" dir="ltr">
                    {formatCompactIls(row.amount)}
                  </span>
                  <YearDelta current={row.amount} previous={row.previous} />
                </>
              )}
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}

function EmptyState({ title, hint }: { title: string; hint?: string }) {
  return (
    <div className="flex min-h-[140px] flex-col items-center justify-center gap-2 px-4 py-10 text-center md:min-h-[180px]">
      <p className="text-xl font-extrabold text-[#0F172A] md:text-2xl">
        אין נתונים עדיין
      </p>
      <p className="max-w-sm text-sm font-medium text-[#64748B] md:text-base">
        {hint || "הנתונים יופיעו כאן אחרי חיבור לחשבון הניהול, ויתעדכנו בכל כניסה לעמוד."}
      </p>
      <p className="sr-only">{title}</p>
    </div>
  );
}

function LoadingMask({ loading }: { loading: boolean }) {
  return (
    <div
      className={cn(
        "absolute inset-0 z-50 flex items-center justify-center rounded-2xl bg-white/70",
        { hidden: !loading },
      )}
    >
      <Loader2 className="h-10 w-10 animate-spin text-[#E11D48] md:h-16 md:w-16" />
    </div>
  );
}

export function ScubacloudStatisticsSections({
  payload,
  loading,
  error,
}: {
  payload: ScubacloudStatisticsResponse | null;
  loading: boolean;
  error: boolean;
}) {
  const data = payload?.configured ? payload.data : null;
  const emptyHint = error
    ? "לא ניתן לטעון את הנתונים כרגע. נסו לרענן את העמוד."
    : undefined;

  return (
    <section
      className="mx-auto flex w-full max-w-4xl flex-col gap-4 4k:max-w-screen-2xl md:gap-6"
      dir="rtl"
    >
      <Card className={cn(cardClass, "overflow-hidden")}>
        <div className="relative">
          <LoadingMask loading={loading} />
          <div className="bg-gradient-to-b from-[#ECFDF5] to-white p-4 md:p-6">
            <div className="flex items-center gap-2 text-sm font-extrabold text-[#065F46] md:text-base">
              <span className="inline-block h-2.5 w-2.5 rounded-full bg-[#059669] shadow-[0_0_0_4px_rgba(5,150,105,0.22)]" />
              הכנסות היום מכל המסופים
            </div>
            {data ? (
              <>
                <p className="mt-2 text-xs font-medium text-[#64748B] md:text-sm">
                  עודכן{" "}
                  {new Date(data.todayRevenue.updatedAt).toLocaleString("he-IL", {
                    timeZone: "Asia/Jerusalem",
                    hour: "2-digit",
                    minute: "2-digit",
                    day: "2-digit",
                    month: "2-digit",
                  })}{" "}
                  שעון ישראל
                </p>
                <p
                  className="mt-2 text-5xl font-extrabold leading-none tracking-tight text-[#064E3B] md:text-7xl"
                  dir="ltr"
                >
                  {formatIls(data.todayRevenue.amount)}
                </p>
                <div className="mt-4 grid grid-cols-1 gap-2 sm:grid-cols-2">
                  {data.todayRevenue.previousSameTime != null && (
                    <div className="rounded-2xl border border-[#E2E8F0] bg-white p-3">
                      <p className="text-xs font-medium text-[#64748B] md:text-sm">
                        באותה שעה אתמול
                      </p>
                      <p className="mt-1 text-2xl font-extrabold md:text-3xl" dir="ltr">
                        {formatIls(data.todayRevenue.previousSameTime)}
                      </p>
                      <div className="mt-2">
                        <Delta
                          current={data.todayRevenue.amount}
                          previous={data.todayRevenue.previousSameTime}
                        />
                      </div>
                    </div>
                  )}
                  {data.todayRevenue.dailyAverage != null && (
                    <div className="rounded-2xl border border-[#E2E8F0] bg-white p-3">
                      <p className="text-xs font-medium text-[#64748B] md:text-sm">
                        ממוצע יומי בתקופה
                      </p>
                      <p className="mt-1 text-2xl font-extrabold md:text-3xl" dir="ltr">
                        {formatIls(data.todayRevenue.dailyAverage)}
                      </p>
                      <div className="mt-2">
                        <Delta
                          current={data.todayRevenue.amount}
                          previous={data.todayRevenue.dailyAverage}
                        />
                      </div>
                    </div>
                  )}
                </div>
                {data.todayRevenue.terminals.filter(t => t.amount !== 0).length > 0 && (
                  <div className="mt-4 space-y-2">
                    <p className="text-sm font-extrabold text-[#064E3B]">
                      פירוט לפי מסוף
                    </p>
                    {data.todayRevenue.terminals.filter(t => t.amount !== 0).map(terminal => {
                      const max = Math.max(
                        ...data.todayRevenue.terminals.filter(t => t.amount !== 0).map(item => item.amount),
                        1,
                      );
                      const width = Math.max(0, (terminal.amount / max) * 100);
                      return (
                        <div key={terminal.name}>
                          <div className="mb-1 flex justify-between gap-3 text-sm font-bold md:text-base">
                            <span>{terminal.name}</span>
                            <span dir="ltr">{formatIls(terminal.amount)}</span>
                          </div>
                          <div className="h-2.5 overflow-hidden rounded-full bg-[#F1F5F9]">
                            <i
                              className="block h-full rounded-full bg-[#059669]"
                              style={{ width: `${width}%` }}
                            />
                          </div>
                        </div>
                      );
                    })}
                  </div>
                )}
              </>
            ) : (
              <EmptyState title="הכנסות היום" hint={emptyHint} />
            )}
          </div>
        </div>
      </Card>

      <Card className={cardClass}>
        <CardHeader className="p-4 pb-2 md:p-6 md:pb-3">
          <CardTitle className="text-lg font-extrabold text-[#0F172A] md:text-xl">
            הכנסות
          </CardTitle>
          <p className="text-sm font-medium text-[#64748B]">
            מתחילת השנה (1 בינואר) עד עכשיו, בהשוואה לאותה תקופה אשתקד
          </p>
        </CardHeader>
        <CardContent className="relative p-4 pt-0 md:p-6 md:pt-0">
          <LoadingMask loading={loading} />
          {data ? (
            <div className="space-y-4">
              <div className="relative overflow-hidden rounded-2xl border border-[#A7F3D0] bg-[#ECFDF5] p-3 md:p-4">
                <div className="absolute inset-x-0 top-0 h-1.5 bg-[#059669]" />
                <p className="text-sm font-bold text-[#064E3B] md:text-base">הכנסות מתחילת השנה</p>
                <p
                  className="mt-1 text-3xl font-extrabold leading-none text-[#059669] md:text-4xl"
                  dir="ltr"
                >
                  {formatIls(data.period.revenue.amount)}
                </p>
                {data.period.revenue.previous != null && (
                  <div className="mt-3 flex flex-wrap items-center gap-2 text-sm font-semibold text-[#64748B]">
                    <span>
                      בשנה שעברה{" "}
                      <span dir="ltr">{formatIls(data.period.revenue.previous)}</span>
                    </span>
                    <YearDelta
                      current={data.period.revenue.amount}
                      previous={data.period.revenue.previous}
                    />
                  </div>
                )}
              </div>

              {data.period.incomeCategories && data.period.incomeCategories.length > 0 && (
                <div>
                  <h3 className="mb-2 text-base font-extrabold md:text-lg">לפי קטגוריה</h3>
                  <CategoryRows rows={data.period.incomeCategories} />
                </div>
              )}


              {data.period.terminals.filter(t => t.amount !== 0).length > 0 && (
                <div>
                  <h3 className="mb-2 text-base font-extrabold md:text-lg">
                    לפי מסוף
                    {data.period.terminalsRange
                      ? ` · ${
                          data.period.terminalsRange.from === data.period.terminalsRange.to
                            ? formatIsoHe(data.period.terminalsRange.from)
                            : `${formatIsoHe(data.period.terminalsRange.from)}–${formatIsoHe(data.period.terminalsRange.to)}`
                        }`
                      : ""}
                  </h3>
                  <div className="space-y-2">
                    {data.period.terminals.filter(t => t.amount !== 0).map(terminal => (
                      <div
                        key={terminal.name}
                        className="flex items-center justify-between gap-3 border-b border-[#E2E8F0] py-2 last:border-0"
                      >
                        <div className="min-w-0">
                          <p className="truncate text-sm font-extrabold md:text-base">
                            {terminal.name}
                          </p>
                          {terminal.previous != null && (
                            <p className="text-xs font-medium text-[#64748B]">
                              קודם{" "}
                              <span dir="ltr">{formatCompactIls(terminal.previous)}</span>
                            </p>
                          )}
                        </div>
                        <div className="flex shrink-0 flex-col items-end gap-1">
                          <span className="text-sm font-bold md:text-base" dir="ltr">
                            {formatCompactIls(terminal.amount)}
                          </span>
                          <Delta current={terminal.amount} previous={terminal.previous} />
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>
          ) : (
            <EmptyState title="הכנסות" hint={emptyHint} />
          )}
        </CardContent>
      </Card>

      <DeepDesertRevenueCard
        dd={data?.deepDesert ?? null}
        loading={loading}
        error={error}
      />

      <DeepDesertDebtorsCard />

      <Card className={cardClass}>
        <CardHeader className="p-4 pb-2 md:p-6 md:pb-3">
          <CardTitle className="text-lg font-extrabold text-[#0F172A] md:text-xl">
            נתוני המרה משיחות
          </CardTitle>
          <p className="text-sm font-medium text-[#64748B]">
            האם משיחה נכנסת נוצרה הזמנה ותשלום בחשבון הניהול
          </p>
        </CardHeader>
        <CardContent className="relative p-4 pt-0 md:p-6 md:pt-0">
          <LoadingMask loading={loading} />
          {data ? (
            <div className="space-y-4">
              <div className="grid grid-cols-1 gap-2 sm:grid-cols-3">
                <div className="rounded-2xl border border-[#BFDBFE] bg-[#EFF6FF] p-3">
                  <p className="text-sm font-bold text-[#1E3A8A]">שיחות</p>
                  <p className="mt-1 text-3xl font-extrabold text-[#2563EB] md:text-4xl" dir="ltr">
                    {data.conversion.calls.toLocaleString("he-IL")}
                  </p>
                </div>
                <div className="rounded-2xl border border-[#DDD6FE] bg-[#F5F3FF] p-3">
                  <p className="text-sm font-bold text-[#4C1D95]">הזמנות</p>
                  <p className="mt-1 text-3xl font-extrabold text-[#7C3AED] md:text-4xl" dir="ltr">
                    {data.conversion.orders.toLocaleString("he-IL")}
                  </p>
                </div>
                <div className="rounded-2xl border border-[#A7F3D0] bg-[#ECFDF5] p-3">
                  <p className="text-sm font-bold text-[#064E3B]">שווי הזמנות</p>
                  <p className="mt-1 text-3xl font-extrabold text-[#059669] md:text-4xl" dir="ltr">
                    {formatCompactIls(data.conversion.orderValue)}
                  </p>
                </div>
              </div>
              {data.conversion.tags.length > 0 && (
                <div className="space-y-2">
                  <h3 className="text-base font-extrabold md:text-lg">לפי תגית</h3>
                  {data.conversion.tags
                    .slice()
                    .sort((a, b) => b.successRate - a.successRate)
                    .map(tag => (
                      <div
                        key={tag.name}
                        className="border-b border-[#E2E8F0] py-2 last:border-0"
                      >
                        <div className="flex items-start justify-between gap-3">
                          <div className="min-w-0">
                            <p className="text-sm font-extrabold md:text-base">{tag.name}</p>
                            <p className="text-xs font-medium text-[#64748B]" dir="ltr">
                              {tag.calls} / {tag.orders}
                            </p>
                          </div>
                          <div className="text-left">
                            <p
                              className={cn(
                                "text-sm font-extrabold md:text-base",
                                tag.successRate > 0 ? "text-[#059669]" : "text-[#E11D48]",
                              )}
                              dir="ltr"
                            >
                              {(tag.successRate <= 1
                                ? tag.successRate * 100
                                : tag.successRate
                              ).toLocaleString("he-IL", {
                                maximumFractionDigits: 0,
                              })}
                              %
                            </p>
                            <p className="text-xs font-medium text-[#64748B]" dir="ltr">
                              {formatCompactIls(tag.value)}
                            </p>
                          </div>
                        </div>
                      </div>
                    ))}
                </div>
              )}
            </div>
          ) : (
            <EmptyState title="נתוני המרה" hint={emptyHint} />
          )}
        </CardContent>
      </Card>
    </section>
  );
}

/** Deep Desert terminal (SCUBACLOUD site deep_desert): same layout as the Deep Siam income card, in desert colours. */
function DeepDesertRevenueCard({
  dd,
  loading,
  error,
}: {
  dd: NonNullable<ScubacloudStatisticsResponse["data"]>["deepDesert"] | null;
  loading: boolean;
  error: boolean;
}) {
  return (
    <Card className="w-full rounded-2xl border border-[#EBD3AE] bg-[#FFFBF5] shadow-sm">
      <CardHeader className="p-4 pb-2 md:p-6 md:pb-3">
        <CardTitle className="text-lg font-extrabold text-[#7C2D12] md:text-xl">הכנסות דיפ דזרט</CardTitle>
        <p className="text-sm font-medium text-[#8A6A4F]">
          מסוף deepdesert · מתחילת השנה (1 בינואר) עד עכשיו, בהשוואה לאותה תקופה אשתקד
        </p>
      </CardHeader>
      <CardContent className="relative p-4 pt-0 md:p-6 md:pt-0">
        <div className="space-y-4">
          {dd ? (
            <>
              <div className="grid grid-cols-1 gap-2 sm:grid-cols-3">
                <DeepDesertKpiTile
                  label="הכנסות מתחילת השנה"
                  totals={dd.revenue}
                  featured
                />
                <DeepDesertKpiTile label="תקבולים" totals={dd.receipts} />
                <DeepDesertKpiTile label="חייבים" totals={dd.receivables} invertDelta />
              </div>
              {dd.incomeCategories.length > 0 && (
                <div>
                  <h3 className="mb-2 text-base font-extrabold text-[#7C2D12] md:text-lg">לפי קטגוריה</h3>
                  <div className="[&_.border-b]:border-[#F1DDBF]">
                    <CategoryRows rows={dd.incomeCategories} />
                  </div>
                </div>
              )}
            </>
          ) : (
            <p className="rounded-2xl border border-[#F1DDBF] bg-white px-3 py-4 text-sm font-medium text-[#8A6A4F]">
              {loading
                ? "סיכום ההכנסות של דיפ דזרט עדיין נטען."
                : error
                  ? "לא ניתן לטעון את סיכום ההכנסות של דיפ דזרט כרגע. החשבוניות למטה עדיין מוצגות."
                  : "אין סיכום הכנסות לדיפ דזרט כרגע. החשבוניות למטה עדיין מוצגות."}
            </p>
          )}
          <DeepDesertRecentInvoices />
        </div>
      </CardContent>
    </Card>
  );
}

function DeepDesertKpiTile({
  label,
  totals,
  featured = false,
  invertDelta = false,
}: {
  label: string;
  totals?: PeriodTotals | null;
  featured?: boolean;
  invertDelta?: boolean;
}) {
  if (!totals) return null;
  return (
    <div
      className={cn(
        "relative min-w-0 overflow-hidden rounded-2xl border p-3 md:p-4",
        featured
          ? "border-[#E9C38F] bg-gradient-to-br from-[#FDF1DC] to-[#F8E1C0]"
          : "border-[#F1DDBF] bg-white",
      )}
    >
      {featured ? (
        <div className="absolute inset-x-0 top-0 h-1.5 bg-gradient-to-l from-[#D97706] via-[#C2410C] to-[#9A3412]" />
      ) : null}
      <p className="text-sm font-bold text-[#7C2D12] md:text-base">{label}</p>
      <p
        className={cn(
          "mt-1 font-extrabold leading-none text-[#B45309]",
          featured ? "text-3xl md:text-4xl" : "text-2xl md:text-3xl",
        )}
        dir="ltr"
      >
        {formatIls(totals.amount)}
      </p>
      {totals.previous != null && (
        <div className="mt-3 flex flex-wrap items-center gap-2 text-xs font-semibold text-[#8A6A4F] md:text-sm">
          <span>
            בשנה שעברה <span dir="ltr">{formatIls(totals.previous)}</span>
          </span>
          <YearDelta current={totals.amount} previous={totals.previous} invert={invertDelta} />
        </div>
      )}
    </div>
  );
}

function DeepDesertDebtorsCard() {
  const [payload, setPayload] = useState<DeepDesertDebtorsResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let cancelled = false;
    const load = async () => {
      try {
        const res = await axios.get<DeepDesertDebtorsResponse>(
          `/api/statistics/debtors?_ts=${Date.now()}`,
          { headers: { "Cache-Control": "no-store", Pragma: "no-cache" }, timeout: 55_000 },
        );
        if (cancelled) return;
        if (res.data.error) {
          setError(res.data.error);
          setPayload(null);
        } else {
          setError(null);
          setPayload(res.data);
        }
      } catch {
        if (!cancelled) {
          setError("לא ניתן לטעון את רשימת החייבים של דיפ דזרט כרגע. נסו לרענן את העמוד.");
          setPayload(null);
        }
      } finally {
        if (!cancelled) setLoading(false);
      }
    };
    void load();
    return () => {
      cancelled = true;
    };
  }, []);

  const debtors = payload?.debtors || [];

  return (
    <Card className="w-full rounded-2xl border border-[#EBD3AE] bg-[#FFFBF5] shadow-sm">
      <CardHeader className="p-4 pb-2 md:p-6 md:pb-3">
        <CardTitle className="text-lg font-extrabold text-[#7C2D12] md:text-xl">חייבים</CardTitle>
        <p className="text-sm font-medium text-[#8A6A4F]">
          דיפ דזרט · חשבונות פתוחים עם יתרה לתשלום
        </p>
      </CardHeader>
      <CardContent className="relative p-4 pt-0 md:p-6 md:pt-0">
        {loading ? (
          <div className="flex items-center gap-2 rounded-2xl border border-[#F1DDBF] bg-white px-3 py-4 text-sm font-medium text-[#8A6A4F]">
            <Loader2 className="h-4 w-4 animate-spin text-[#B45309]" />
            טוען חייבים…
          </div>
        ) : error || payload == null ? (
          <p className="rounded-2xl border border-[#F1DDBF] bg-white px-3 py-4 text-sm font-medium text-[#8A6A4F]">
            {error || "לא ניתן לטעון את רשימת החייבים של דיפ דזרט כרגע. נסו לרענן את העמוד."}
          </p>
        ) : (
          <div className="space-y-3">
            <div className="grid grid-cols-2 gap-2">
              <div className="rounded-2xl border border-[#F1DDBF] bg-white p-3">
                <p className="text-xs font-bold text-[#8A6A4F] md:text-sm">חייבים פתוחים</p>
                <p className="mt-1 text-2xl font-extrabold text-[#B45309] md:text-3xl" dir="ltr">
                  {payload.totalCount.toLocaleString("he-IL")}
                </p>
              </div>
              <div className="rounded-2xl border border-[#E9C38F] bg-gradient-to-br from-[#FDF1DC] to-[#F8E1C0] p-3">
                <p className="text-xs font-bold text-[#7C2D12] md:text-sm">סה״כ יתרה פתוחה</p>
                <p className="mt-1 text-2xl font-extrabold text-[#B45309] md:text-3xl" dir="ltr">
                  {formatInvoiceAmountIls(payload.totalOpenBalance)}
                </p>
              </div>
            </div>
            {debtors.length === 0 ? (
              <p className="rounded-2xl border border-[#F1DDBF] bg-white px-3 py-4 text-sm font-medium text-[#8A6A4F]">
                אין חייבים פתוחים בדיפ דזרט כרגע.
              </p>
            ) : (
              <DeepDesertDebtorsTable debtors={debtors} />
            )}
          </div>
        )}
      </CardContent>
    </Card>
  );
}

function DeepDesertDebtorsTable({ debtors }: { debtors: DeepDesertDebtor[] }) {
  return (
    <>
      <div className="hidden overflow-hidden rounded-2xl border border-[#F1DDBF] bg-white md:block">
        <table className="w-full table-fixed border-collapse text-right">
          <thead>
            <tr className="border-b border-[#F1DDBF] bg-[#FDF1DC] text-xs font-extrabold text-[#7C2D12] md:text-sm">
              <th className="w-[46%] px-3 py-2">שם מלא</th>
              <th className="w-[27%] px-3 py-2">תאריך חשבונית</th>
              <th className="w-[27%] px-3 py-2">סכום לתשלום</th>
            </tr>
          </thead>
          <tbody>
            {debtors.map(debtor => (
              <tr key={debtor.id} className="border-b border-[#F1DDBF] last:border-0">
                <td className="px-3 py-2 align-top">
                  <p className="break-words text-sm font-extrabold text-[#0F172A]">{debtor.customerName}</p>
                </td>
                <td className="px-3 py-2 align-top text-sm font-medium text-[#3F2A1D]">
                  {debtor.invoiceDate}
                </td>
                <td className="px-3 py-2 align-top text-sm font-bold text-[#B45309]" dir="ltr">
                  {formatInvoiceAmountIls(debtor.amountToPay)}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <div className="space-y-2 md:hidden">
        {debtors.map(debtor => (
          <article
            key={debtor.id}
            className="min-w-0 rounded-2xl border border-[#F1DDBF] bg-white p-3"
          >
            <p className="text-xs font-bold text-[#8A6A4F]">שם מלא</p>
            <p className="break-words text-sm font-extrabold text-[#0F172A]">{debtor.customerName}</p>
            <div className="mt-2 flex items-start justify-between gap-3">
              <div className="min-w-0">
                <p className="text-xs font-bold text-[#8A6A4F]">תאריך חשבונית</p>
                <p className="text-sm font-medium text-[#3F2A1D]">{debtor.invoiceDate}</p>
              </div>
              <div className="shrink-0 text-left">
                <p className="text-xs font-bold text-[#8A6A4F]">סכום לתשלום</p>
                <p className="text-sm font-bold text-[#B45309]" dir="ltr">
                  {formatInvoiceAmountIls(debtor.amountToPay)}
                </p>
              </div>
            </div>
          </article>
        ))}
      </div>
    </>
  );
}

function DeepDesertRecentInvoices() {
  const [invoices, setInvoices] = useState<DeepDesertInvoice[] | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let cancelled = false;
    const load = async () => {
      try {
        const res = await axios.get<DeepDesertInvoicesResponse>(
          `/api/statistics/deep-desert-invoices?_ts=${Date.now()}`,
          { headers: { "Cache-Control": "no-store", Pragma: "no-cache" }, timeout: 25_000 },
        );
        if (cancelled) return;
        if (res.data.error) {
          setError(res.data.error);
          setInvoices(null);
        } else {
          setError(null);
          setInvoices(res.data.invoices || []);
        }
      } catch {
        if (!cancelled) {
          setError("לא ניתן לטעון את החשבוניות כרגע. נתוני ההכנסות למעלה עדיין מעודכנים.");
          setInvoices(null);
        }
      } finally {
        if (!cancelled) setLoading(false);
      }
    };
    void load();
    return () => {
      cancelled = true;
    };
  }, []);

  return (
    <div className="relative min-w-0">
      <h3 className="mb-2 text-base font-extrabold text-[#7C2D12] md:text-lg">10 חשבוניות אחרונות</h3>
      {loading ? (
        <div className="flex items-center gap-2 rounded-2xl border border-[#F1DDBF] bg-white px-3 py-4 text-sm font-medium text-[#8A6A4F]">
          <Loader2 className="h-4 w-4 animate-spin text-[#B45309]" />
          טוען חשבוניות…
        </div>
      ) : error || invoices == null ? (
        <p className="rounded-2xl border border-[#F1DDBF] bg-white px-3 py-4 text-sm font-medium text-[#8A6A4F]">
          {error || "לא ניתן לטעון את החשבוניות כרגע. נתוני ההכנסות למעלה עדיין מעודכנים."}
        </p>
      ) : invoices.length === 0 ? (
        <p className="rounded-2xl border border-[#F1DDBF] bg-white px-3 py-4 text-sm font-medium text-[#8A6A4F]">
          אין חשבוניות להצגה כרגע.
        </p>
      ) : (
        <>
          <div className="hidden overflow-hidden rounded-2xl border border-[#F1DDBF] bg-white md:block">
            <table className="w-full table-fixed border-collapse text-right">
              <thead>
                <tr className="border-b border-[#F1DDBF] bg-[#FDF1DC] text-xs font-extrabold text-[#7C2D12] md:text-sm">
                  <th className="w-[28%] px-3 py-2">שם</th>
                  <th className="w-[50%] px-3 py-2">פריטים</th>
                  <th className="w-[22%] px-3 py-2">סכום לתשלום</th>
                </tr>
              </thead>
              <tbody>
                {invoices.map(invoice => (
                  <tr key={invoice.id} className="border-b border-[#F1DDBF] last:border-0">
                    <td className="px-3 py-2 align-top">
                      <p className="break-words text-sm font-extrabold text-[#0F172A]">{invoice.customerName}</p>
                      {invoice.date ? (
                        <p className="mt-0.5 text-xs font-medium text-[#8A6A4F]">{invoice.date}</p>
                      ) : null}
                    </td>
                    <td className="px-3 py-2 align-top text-sm font-medium text-[#3F2A1D] break-words">
                      {invoice.items || "—"}
                    </td>
                    <td className="px-3 py-2 align-top text-sm font-bold text-[#B45309]" dir="ltr">
                      {formatInvoiceAmountIls(invoice.amountToPay)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <div className="space-y-2 md:hidden">
            {invoices.map(invoice => (
              <article
                key={invoice.id}
                className="min-w-0 rounded-2xl border border-[#F1DDBF] bg-white p-3"
              >
                <div className="flex items-start justify-between gap-3">
                  <div className="min-w-0">
                    <p className="text-xs font-bold text-[#8A6A4F]">שם</p>
                    <p className="break-words text-sm font-extrabold text-[#0F172A]">{invoice.customerName}</p>
                    {invoice.date ? (
                      <p className="mt-0.5 text-xs font-medium text-[#8A6A4F]">{invoice.date}</p>
                    ) : null}
                  </div>
                  <div className="shrink-0 text-left">
                    <p className="text-xs font-bold text-[#8A6A4F]">סכום לתשלום</p>
                    <p className="text-sm font-bold text-[#B45309]" dir="ltr">
                      {formatInvoiceAmountIls(invoice.amountToPay)}
                    </p>
                  </div>
                </div>
                <p className="mt-2 text-xs font-bold text-[#8A6A4F]">פריטים</p>
                <p className="break-words text-sm font-medium text-[#3F2A1D]">{invoice.items || "—"}</p>
              </article>
            ))}
          </div>
        </>
      )}
    </div>
  );
}
