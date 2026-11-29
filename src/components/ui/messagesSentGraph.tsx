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
const DONUT_R = 62;
const DONUT_CX = 90;
const DONUT_CY = 90;
const DONUT_STROKE = 24;
const DONUT_CIRC = 2 * Math.PI * DONUT_R;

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

function TemplateDonut({ rows, total }: { rows: TemplateRow[]; total: number }) {
  const filled = total > 0 ? rows.filter(row => row.count > 0) : [];
  let offset = 0;

  return (
    <svg
      width="100%"
      height="100%"
      viewBox="0 0 180 180"
      overflow="visible"
      role="img"
      aria-label={
        total > 0 ? "פירוט הודעות לפי תבנית" : "אין הודעות שנשלחו בתקופה זו"
      }
    >
      <circle
        cx={DONUT_CX}
        cy={DONUT_CY}
        r={DONUT_R}
        fill="none"
        stroke="#1E293B"
        strokeWidth={DONUT_STROKE}
      />
      {filled.map(row => {
        const length = (row.count / total) * DONUT_CIRC;
        const circle = (
          <circle
            key={row.label}
            cx={DONUT_CX}
            cy={DONUT_CY}
            r={DONUT_R}
            fill="none"
            stroke={row.color}
            strokeWidth={DONUT_STROKE}
            strokeDasharray={`${length} ${Math.max(DONUT_CIRC - length, 0)}`}
            strokeDashoffset={-offset}
            transform={`rotate(-90 ${DONUT_CX} ${DONUT_CY})`}
          />
        );
        offset += length;
        return circle;
      })}
    </svg>
  );
}

export function DynamicChart({ data, from, to }: DynamicChartProps) {
  const { rows, total } = useMemo(() => {
    const parsed = (data || []).map(item => ({
      label: item.title?.trim() || "ללא שם",
      count: parseCount(item.count),
    }));
    const sorted = [...parsed].sort((a, b) => b.count - a.count);
    const head = sorted.slice(0, MAX_ITEMS);
    const otherCount = sorted
      .slice(MAX_ITEMS)
      .reduce((sum, row) => sum + row.count, 0);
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
    from && to
      ? from === to
        ? from.replace(/-/g, "/")
        : `${from.replace(/-/g, "/")} – ${to.replace(/-/g, "/")}`
      : "";

  return (
    <div
      className={`${messagesSentCardFont.className} w-full overflow-visible text-[#E2E8F0]`}
      dir="rtl"
    >
      <style>{`
        @keyframes mymNightWarmPulse {
          0%, 100% {
            color: #E11D48;
            text-shadow: 0 0 12px rgba(225, 29, 72, 0.7), 0 0 28px rgba(225, 29, 72, 0.45);
          }
          50% {
            color: #FB7185;
            text-shadow: 0 0 22px rgba(225, 29, 72, 1), 0 0 48px rgba(225, 29, 72, 0.75);
          }
        }
        @keyframes mymNightWarmHalo {
          0%, 100% { transform: translate(-50%, -50%) scale(1); opacity: 0.5; }
          50% { transform: translate(-50%, -50%) scale(1.18); opacity: 0.9; }
        }
        .mym-night-warm-pulse {
          color: #E11D48;
          animation: mymNightWarmPulse 2.2s ease-in-out infinite;
        }
        .mym-night-warm-halo {
          animation: mymNightWarmHalo 2.2s ease-in-out infinite;
        }
        @media (prefers-reduced-motion: reduce) {
          .mym-night-warm-pulse {
            animation: none !important;
            color: #E11D48;
            text-shadow: 0 0 16px rgba(225, 29, 72, 0.85), 0 0 32px rgba(225, 29, 72, 0.5);
          }
          .mym-night-warm-halo {
            animation: none !important;
            opacity: 0.7;
            transform: translate(-50%, -50%) scale(1.05);
          }
        }
      `}</style>

      <div className="flex w-full flex-col items-center gap-6 overflow-visible md:flex-row md:items-center md:gap-10">
        <div className="min-w-0 overflow-visible text-center md:text-right">
          <div className="text-sm text-[#94A3B8] 4k:text-2xl">סה״כ נשלחו</div>
          <div className="relative mt-2 inline-flex items-center justify-center overflow-visible px-6 py-3">
            <span
              aria-hidden
              className="mym-night-warm-halo pointer-events-none absolute left-1/2 top-1/2 -z-0 h-[160%] w-[160%] rounded-full"
              style={{
                background:
                  "radial-gradient(circle, rgba(225,29,72,0.55) 0%, rgba(225,29,72,0.15) 45%, rgba(225,29,72,0) 70%)",
              }}
            />
            <div className="mym-night-warm-pulse relative z-10 text-5xl font-bold leading-none tabular-nums 4k:text-8xl">
              {total.toLocaleString("he-IL")}
            </div>
          </div>
          {rangeLabel ? (
            <div className="mt-2 text-sm text-[#94A3B8] 4k:text-2xl">{rangeLabel}</div>
          ) : null}
        </div>

        <div className="flex w-full max-w-[220px] shrink-0 flex-col items-center gap-2 md:max-w-[240px]">
          <div className="h-44 w-44 4k:h-56 4k:w-56">
            <TemplateDonut rows={rows} total={total} />
          </div>
          <div className="text-center text-sm font-medium text-[#E07A5F] 4k:text-2xl">
            {total > 0 ? "פירוט לפי תבנית" : "אין הודעות שנשלחו בתקופה זו"}
          </div>
        </div>
      </div>

      {rows.length > 0 ? (
        <div className="mt-8 flex w-full flex-col gap-3">
          {rows.map(row => (
            <div key={row.label}>
              <div className="mb-1.5 flex items-center justify-between gap-2 text-sm 4k:text-2xl">
                <span className="flex min-w-0 items-center gap-2">
                  <span
                    className="size-2.5 shrink-0 rounded-full"
                    style={{ background: row.color }}
                    aria-hidden
                  />
                  <span className="truncate">{row.label}</span>
                </span>
                <span className="shrink-0 font-semibold tabular-nums text-[#F8FAFC]">
                  {row.count.toLocaleString("he-IL")}
                  {total > 0 ? ` · ${Math.round((row.count / total) * 100)}%` : ""}
                </span>
              </div>
              <div className="h-3.5 w-full overflow-hidden rounded-full bg-[#121A2B]">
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
