"use client";

import { useMemo } from "react";
import { Heebo } from "next/font/google";
import { MessageSentStatistics } from "@/lib/utils/statisticsUtils";

export const messagesSentCardFont = Heebo({
  subsets: ["latin", "hebrew"],
  weight: ["400", "500", "600", "700"],
  display: "swap",
});

const MAX_ITEMS = 12;

interface DynamicChartProps {
  data: MessageSentStatistics[];
  from?: string;
  to?: string;
}

type TemplateRow = { label: string; count: number };

function parseCount(count: string | number): number {
  const n = typeof count === "number" ? count : Number(String(count).replace(/,/g, ""));
  return Number.isFinite(n) ? n : 0;
}

function formatRange(from?: string, to?: string): string {
  if (!from || !to) return "";
  const a = from.replace(/-/g, "/");
  const b = to.replace(/-/g, "/");
  return from === to ? a : `${a} – ${b}`;
}

export function DynamicChart({ data, from, to }: DynamicChartProps) {
  const { rows, total } = useMemo(() => {
    const parsed = (data || []).map(item => ({
      label: item.title?.trim() || "ללא שם",
      count: parseCount(item.count),
    }));
    const sorted = [...parsed].sort((a, b) => b.count - a.count);
    const head = sorted.slice(0, MAX_ITEMS);
    const otherCount = sorted.slice(MAX_ITEMS).reduce((sum, row) => sum + row.count, 0);
    const rows: TemplateRow[] =
      otherCount > 0 ? [...head, { label: "אחר", count: otherCount }] : head;
    const total = parsed.reduce((sum, row) => sum + row.count, 0);
    return { rows, total };
  }, [data]);

  const max = Math.max(...rows.map(row => row.count), 1);
  const rangeLabel = formatRange(from, to);

  return (
    <div className={`${messagesSentCardFont.className} w-full text-[#0F172A]`} dir="rtl">
      <div className="flex flex-wrap items-start justify-between gap-2">
        <div className="min-w-0">
          <div className="text-xs font-medium text-[#64748B] md:text-sm">סה״כ נשלחו</div>
          <div className="mt-1 text-3xl font-bold leading-none tabular-nums md:text-4xl">
            {total.toLocaleString("he-IL")}
          </div>
        </div>
        {rangeLabel ? (
          <div className="text-xs text-[#64748B] md:text-sm">
            <span dir="ltr">{rangeLabel}</span>
          </div>
        ) : null}
      </div>

      {total > 0 && rows.length > 0 ? (
        <div className="mt-4 flex w-full flex-col gap-2.5">
          {rows.map(row => (
            <div key={row.label}>
              <div className="mb-1 flex items-center justify-between gap-2 text-sm">
                <span className="min-w-0 truncate">{row.label}</span>
                <span className="shrink-0 font-semibold tabular-nums">
                  {row.count.toLocaleString("he-IL")}
                </span>
              </div>
              <div className="h-2 w-full overflow-hidden rounded-full bg-[#F1F5F9]">
                <div
                  className="h-full rounded-full bg-[#E11D48]"
                  style={{
                    width: `${Math.max((row.count / max) * 100, row.count > 0 ? 2 : 0)}%`,
                  }}
                />
              </div>
            </div>
          ))}
        </div>
      ) : (
        <div className="mt-4 rounded-xl border border-[#E2E8F0] bg-[#F8FAFC] px-3 py-3 text-center text-sm text-[#64748B]">
          אין הודעות שנשלחו בתקופה זו
        </div>
      )}
    </div>
  );
}
