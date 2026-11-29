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
  const rangeLabel =
    from && to
      ? from === to
        ? from.replace(/-/g, "/")
        : `${from.replace(/-/g, "/")} – ${to.replace(/-/g, "/")}`
      : "";

  return (
    <div className={`${messagesSentCardFont.className} w-full text-[#0F172A]`} dir="rtl">
      <div className="flex flex-wrap items-start justify-between gap-2">
        <div className="min-w-0">
          <div className="text-sm 4k:text-2xl text-[#64748B]">סה״כ נשלחו</div>
          <div className="mt-0.5 text-[32px] leading-9 font-bold tabular-nums 4k:text-8xl 4k:leading-none">
            {total.toLocaleString("he-IL")}
          </div>
        </div>
        {rangeLabel ? (
          <div className="text-xs 4k:text-xl text-[#64748B]">{rangeLabel}</div>
        ) : null}
      </div>

      {total > 0 && rows.length > 0 ? (
        <div className="mt-3 flex w-full flex-col gap-2">
          {rows.map(row => (
            <div key={row.label}>
              <div className="mb-1 flex items-center justify-between gap-2 text-sm 4k:text-2xl">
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
        <div className="mt-3 text-sm 4k:text-2xl text-[#64748B]">
          אין הודעות שנשלחו בתקופה זו
        </div>
      )}
    </div>
  );
}
