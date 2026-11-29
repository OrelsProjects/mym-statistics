"use client";

import { useMemo } from "react";
import { Rubik } from "next/font/google";
import { MessageSentStatistics } from "@/lib/utils/statisticsUtils";

export const messagesSentCardFont = Rubik({
  subsets: ["latin", "hebrew"],
  weight: ["400", "500", "600", "700"],
  display: "swap",
});

const WARM_COLORS = [
  "#E11D48",
  "#E07A5F",
  "#E9C46A",
  "#2A9D8F",
  "#C97C5D",
  "#9B6B6B",
];

const MAX_ITEMS = 12;

interface DynamicChartProps {
  data: MessageSentStatistics[];
  from?: string;
  to?: string;
}

type TemplateRow = { label: string; count: number; color: string };

function parseCount(count: string | number): number {
  const n = typeof count === "number" ? count : Number(String(count).replace(/,/g, ""));
  return Number.isFinite(n) ? n : 0;
}

function donutPaths(
  parts: TemplateRow[],
  cx: number,
  cy: number,
  r: number,
  r0: number,
): (TemplateRow & { d: string })[] {
  const total = parts.reduce((sum, part) => sum + part.count, 0) || 1;
  let angle = -Math.PI / 2;
  return parts.map(part => {
    const slice = (part.count / total) * Math.PI * 2;
    const next = angle + Math.max(slice, 0.001);
    const large = slice > Math.PI ? 1 : 0;
    const p1x = cx + r * Math.cos(angle);
    const p1y = cy + r * Math.sin(angle);
    const p2x = cx + r * Math.cos(next);
    const p2y = cy + r * Math.sin(next);
    const p3x = cx + r0 * Math.cos(next);
    const p3y = cy + r0 * Math.sin(next);
    const p4x = cx + r0 * Math.cos(angle);
    const p4y = cy + r0 * Math.sin(angle);
    const d = `M${p1x.toFixed(2)} ${p1y.toFixed(2)} A${r} ${r} 0 ${large} 1 ${p2x.toFixed(2)} ${p2y.toFixed(2)} L${p3x.toFixed(2)} ${p3y.toFixed(2)} A${r0} ${r0} 0 ${large} 0 ${p4x.toFixed(2)} ${p4y.toFixed(2)} Z`;
    angle = next;
    return { ...part, d };
  });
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
    const withOther =
      otherCount > 0 ? [...head, { label: "אחר", count: otherCount }] : head;
    const rows: TemplateRow[] = withOther.map((row, index) => ({
      ...row,
      color: WARM_COLORS[index % WARM_COLORS.length],
    }));
    const total = parsed.reduce((sum, row) => sum + row.count, 0);
    return { rows, total };
  }, [data]);

  const max = Math.max(...rows.map(row => row.count), 1);
  const rangeLabel =
    from && to ? (from === to ? from.replace(/-/g, "/") : `${from.replace(/-/g, "/")} – ${to.replace(/-/g, "/")}`) : "";
  const slices = useMemo(
    () =>
      total > 0
        ? donutPaths(
            rows.filter(row => row.count > 0),
            90,
            90,
            74,
            50,
          )
        : [],
    [rows, total],
  );

  return (
    <div className={`${messagesSentCardFont.className} w-full text-[#E2E8F0]`} dir="rtl">
      <style>{`
        @keyframes mymNightWarmPulse {
          0%, 100% { text-shadow: 0 0 8px rgba(225, 29, 72, 0.25); }
          50% { text-shadow: 0 0 22px rgba(225, 29, 72, 0.7), 0 0 4px rgba(225, 29, 72, 0.45); }
        }
        @media (prefers-reduced-motion: reduce) {
          .mym-night-warm-pulse {
            animation: none !important;
            text-shadow: 0 0 12px rgba(225, 29, 72, 0.4);
          }
        }
      `}</style>

      <div className="flex flex-col md:flex-row md:items-center gap-6 md:gap-10 w-full">
        <div className="min-w-0">
          <div className="text-sm 4k:text-2xl text-[#94A3B8]">סה״כ נשלחו</div>
          <div
            className="mym-night-warm-pulse mt-1 text-5xl 4k:text-8xl font-bold leading-none text-[#F8FAFC]"
            style={{ animation: "mymNightWarmPulse 2.8s ease-in-out infinite" }}
          >
            {total.toLocaleString("he-IL")}
          </div>
          {rangeLabel ? (
            <div className="mt-2 text-sm 4k:text-2xl text-[#94A3B8]">{rangeLabel}</div>
          ) : null}
        </div>

        {total > 0 && slices.length > 0 ? (
          <div className="w-36 h-36 4k:w-56 4k:h-56 shrink-0 mx-auto md:mx-0">
            <svg
              width="100%"
              height="100%"
              viewBox="0 0 180 180"
              role="img"
              aria-label="פירוט הודעות לפי תבנית"
            >
              {slices.map(slice => (
                <path key={slice.label} d={slice.d} fill={slice.color} />
              ))}
            </svg>
          </div>
        ) : (
          <div className="text-sm 4k:text-2xl text-[#94A3B8]">
            אין הודעות שנשלחו בתקופה זו
          </div>
        )}
      </div>

      {total > 0 && rows.length > 0 ? (
        <div className="mt-8 flex flex-col gap-3 w-full">
          {rows.map(row => (
            <div key={row.label}>
              <div className="mb-1.5 flex items-center justify-between gap-2 text-sm 4k:text-2xl">
                <span className="flex items-center gap-2 min-w-0">
                  <span
                    className="size-2.5 rounded-full shrink-0"
                    style={{ background: row.color }}
                    aria-hidden
                  />
                  <span className="truncate">{row.label}</span>
                </span>
                <span className="font-semibold tabular-nums text-[#F8FAFC] shrink-0">
                  {row.count.toLocaleString("he-IL")}
                  {` · ${Math.round((row.count / total) * 100)}%`}
                </span>
              </div>
              <div className="h-3.5 w-full rounded-full bg-[#121A2B] overflow-hidden">
                <div
                  className="h-full rounded-full"
                  style={{
                    width: `${Math.max((row.count / max) * 100, row.count > 0 ? 2 : 0)}%`,
                    background: "linear-gradient(to left, #22D3EE, #5B8CFF)",
                  }}
                />
              </div>
            </div>
          ))}
        </div>
      ) : null}
    </div>
  );
}
