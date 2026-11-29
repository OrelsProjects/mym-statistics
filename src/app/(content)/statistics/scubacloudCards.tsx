"use client";

import { Loader2 } from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import type { ScubacloudStatisticsResponse } from "@/lib/scubacloud/types";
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
                {data.todayRevenue.terminals.length > 0 && (
                  <div className="mt-4 space-y-2">
                    <p className="text-sm font-extrabold text-[#064E3B]">
                      פירוט לפי מסוף
                    </p>
                    {data.todayRevenue.terminals.map(terminal => {
                      const max = Math.max(
                        ...data.todayRevenue.terminals.map(item => item.amount),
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
            הכנסות ותקבולים
          </CardTitle>
          <p className="text-sm font-medium text-[#64748B]">
            סיכום התקופה שנבחרה, לפי שיטת תשלום ולפי מסוף
          </p>
        </CardHeader>
        <CardContent className="relative p-4 pt-0 md:p-6 md:pt-0">
          <LoadingMask loading={loading} />
          {data ? (
            <div className="space-y-4">
              <div className="grid grid-cols-1 gap-2 sm:grid-cols-3">
                {[
                  {
                    title: "הכנסות",
                    amount: data.period.revenue.amount,
                    previous: data.period.revenue.previous,
                    bg: "bg-[#ECFDF5]",
                    border: "border-[#A7F3D0]",
                    bar: "bg-[#059669]",
                    ink: "text-[#064E3B]",
                    num: "text-[#059669]",
                  },
                  {
                    title: "תקבולים",
                    amount: data.period.receipts.amount,
                    previous: data.period.receipts.previous,
                    bg: "bg-[#EFF6FF]",
                    border: "border-[#BFDBFE]",
                    bar: "bg-[#2563EB]",
                    ink: "text-[#1E3A8A]",
                    num: "text-[#2563EB]",
                  },
                  {
                    title: "חייבים",
                    amount: data.period.receivables.amount,
                    previous: data.period.receivables.previous,
                    bg: "bg-[#FFF1F2]",
                    border: "border-[#FECDD3]",
                    bar: "bg-[#E11D48]",
                    ink: "text-[#9F1239]",
                    num: "text-[#E11D48]",
                    invert: true,
                  },
                ].map(tile => (
                  <div
                    key={tile.title}
                    className={cn(
                      "relative overflow-hidden rounded-2xl border p-3 md:p-4",
                      tile.bg,
                      tile.border,
                    )}
                  >
                    <div className={cn("absolute inset-x-0 top-0 h-1.5", tile.bar)} />
                    <p className={cn("text-sm font-bold md:text-base", tile.ink)}>
                      {tile.title}
                    </p>
                    <p
                      className={cn(
                        "mt-1 text-3xl font-extrabold leading-none md:text-4xl",
                        tile.num,
                      )}
                      dir="ltr"
                    >
                      {formatCompactIls(tile.amount)}
                    </p>
                    {tile.previous != null && (
                      <div className="mt-2 flex flex-wrap items-center gap-2 text-xs font-semibold text-[#64748B] md:text-sm">
                        <span>
                          לעומת <span dir="ltr">{formatCompactIls(tile.previous)}</span>
                        </span>
                        <Delta
                          current={tile.amount}
                          previous={tile.previous}
                          invert={Boolean(tile.invert)}
                        />
                      </div>
                    )}
                  </div>
                ))}
              </div>

              {data.period.paymentMethods.length > 0 && (
                <div>
                  <h3 className="mb-2 text-base font-extrabold md:text-lg">
                    תקבולים לפי שיטת תשלום
                  </h3>
                  <div className="grid grid-cols-2 gap-2 md:grid-cols-4">
                    {data.period.paymentMethods.map(method => (
                      <div
                        key={method.name}
                        className="rounded-2xl border border-[#E2E8F0] bg-[#F8FAFC] p-3"
                      >
                        <p className="text-sm font-bold text-[#334155]">{method.name}</p>
                        <p className="mt-1 text-xl font-extrabold md:text-2xl" dir="ltr">
                          {formatCompactIls(method.amount)}
                        </p>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {data.period.terminals.length > 0 && (
                <div>
                  <h3 className="mb-2 text-base font-extrabold md:text-lg">
                    תקבולים לפי מסוף
                  </h3>
                  <div className="space-y-2">
                    {data.period.terminals.map(terminal => (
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
            <EmptyState title="הכנסות ותקבולים" hint={emptyHint} />
          )}
        </CardContent>
      </Card>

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
