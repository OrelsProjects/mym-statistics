"use client";

import { useMemo } from "react";
import {
  MessageSentStatistics,
  MessagesSentDayCount,
  MessagesSentPreviousPeriod,
} from "@/lib/utils/statisticsUtils";
import { messagesSentCardFont } from "@/components/ui/messagesSentGraph";

const ROSE = "#E11D48";
const MUTED = "#64748B";
const UP = "#0F766E";
const DOWN = "#BE123C";
const PREV_BAR = "#94A3B8";
const HEBREW_WEEKDAYS = ["א׳", "ב׳", "ג׳", "ד׳", "ה׳", "ו׳", "ש׳"];

function changeOf(
  total: number,
  prev: number,
): { text: string; up: boolean; known: boolean } {
  if (prev <= 0) return { text: "—", up: true, known: false };
  const pct = Math.round(((total - prev) / prev) * 100);
  return {
    text: `${pct > 0 ? "+" : ""}${pct}%`,
    up: pct >= 0,
    known: true,
  };
}

function formatRange(from?: string, to?: string): string {
  if (!from || !to) return "";
  const a = from.replace(/-/g, "/");
  const b = to.replace(/-/g, "/");
  return from === to ? a : `${a} – ${b}`;
}

function dayLabel(date: string, dayCount: number): string {
  const day = new Date(`${date}T00:00:00`).getDay();
  if (dayCount <= 7) return HEBREW_WEEKDAYS[day] || date;
  const [, month, d] = date.split("-");
  return `${Number(d)}/${Number(month)}`;
}

function sparkPath(
  values: number[],
  width: number,
  height: number,
  padX: number,
  padY: number,
): { line: string; dots: { x: number; y: number }[] } {
  const max = Math.max(...values, 1);
  const n = values.length;
  const innerW = width - padX * 2;
  const innerH = height - padY * 2;
  const dots = values.map((value, i) => {
    const x = padX + (n <= 1 ? innerW / 2 : (i / (n - 1)) * innerW);
    const y = padY + innerH - (value / max) * innerH;
    return { x, y };
  });
  const line = dots
    .map((p, i) => `${i === 0 ? "M" : "L"}${p.x.toFixed(1)},${p.y.toFixed(1)}`)
    .join(" ");
  return { line, dots };
}

function ChangeLine({
  change,
}: {
  change: { text: string; up: boolean; known: boolean };
}) {
  return (
    <div
      className="text-xs font-semibold md:text-sm"
      style={{ color: change.known ? (change.up ? UP : DOWN) : MUTED }}
    >
      {change.known ? (
        <>
          <span dir="ltr">{change.text}</span>
          {" מול התקופה הקודמת"}
        </>
      ) : (
        "אין השוואה לתקופה קודמת"
      )}
    </div>
  );
}

function EmptyState({ children }: { children: string }) {
  return (
    <div className="mt-4 rounded-xl border border-[#E2E8F0] bg-[#F8FAFC] px-3 py-3 text-center text-sm text-[#64748B]">
      {children}
    </div>
  );
}

export function MessagesSentPulse({
  total,
  previousTotal,
  daily,
  from,
  to,
}: {
  total: number;
  previousTotal: number;
  daily: MessagesSentDayCount[];
  from?: string;
  to?: string;
}) {
  const change = changeOf(total, previousTotal);
  const width = 560;
  const height = 72;
  const padX = 10;
  const padY = 10;
  const chart = useMemo(
    () => sparkPath(daily.map(d => d.count), width, height, padX, padY),
    [daily],
  );
  const rangeLabel = formatRange(from, to);
  const labelEvery =
    daily.length <= 7 ? 1 : daily.length <= 16 ? 2 : Math.ceil(daily.length / 6);

  return (
    <div
      className={`${messagesSentCardFont.className} w-full text-[#0F172A]`}
      dir="rtl"
    >
      <div className="text-xs font-medium text-[#64748B] md:text-sm">
        הודעות שנשלחו
      </div>
      <div className="mt-1 flex flex-wrap items-baseline gap-x-3 gap-y-1">
        <div className="text-3xl font-bold leading-none tabular-nums md:text-4xl">
          {total.toLocaleString("he-IL")}
        </div>
        <ChangeLine change={change} />
      </div>
      {rangeLabel ? (
        <div className="mt-1 text-xs text-[#64748B] md:text-sm">
          <span dir="ltr">{rangeLabel}</span>
        </div>
      ) : null}

      {daily.length === 0 || total === 0 ? (
        <EmptyState>אין הודעות שנשלחו בתקופה זו</EmptyState>
      ) : daily.length === 1 ? (
        <div className="mt-4 flex items-center gap-3 rounded-xl border border-[#E2E8F0] bg-[#F8FAFC] px-3 py-3">
          <span
            className="size-3 shrink-0 rounded-full bg-[#E11D48]"
            aria-hidden
          />
          <div className="text-sm text-[#64748B]">
            יום אחד בתקופה · {daily[0].count.toLocaleString("he-IL")} הודעות
          </div>
        </div>
      ) : (
        <svg
          className="mt-4 w-full"
          viewBox={`0 0 ${width} ${height + 18}`}
          role="img"
          aria-label="קו מגמה של הודעות שנשלחו לפי יום"
        >
          <path
            d={chart.line}
            fill="none"
            stroke={ROSE}
            strokeWidth="2.4"
            strokeLinejoin="round"
            strokeLinecap="round"
          />
          {chart.dots.length > 0 ? (
            <circle
              cx={chart.dots[chart.dots.length - 1].x}
              cy={chart.dots[chart.dots.length - 1].y}
              r="4"
              fill={ROSE}
            />
          ) : null}
          {daily.map((point, i) => {
            const isEdge = i === 0 || i === daily.length - 1;
            if (!isEdge && i % labelEvery !== 0) return null;
            return (
              <text
                key={point.date}
                x={chart.dots[i].x}
                y={height + 16}
                textAnchor="middle"
                fill={MUTED}
                fontSize="11"
              >
                {dayLabel(point.date, daily.length)}
              </text>
            );
          })}
        </svg>
      )}
    </div>
  );
}

export function MessagesSentCompare({
  currentTotal,
  previous,
  currentFrom,
  currentTo,
}: {
  currentTotal: number;
  previous: MessagesSentPreviousPeriod;
  currentFrom?: string;
  currentTo?: string;
}) {
  const change = changeOf(currentTotal, previous.total);
  const max = Math.max(currentTotal, previous.total, 1);
  const currentRange = formatRange(currentFrom, currentTo);
  const previousRange = formatRange(previous.from, previous.to);

  return (
    <div
      className={`${messagesSentCardFont.className} w-full text-[#0F172A]`}
      dir="rtl"
    >
      <div className="text-xs font-medium text-[#64748B] md:text-sm">
        השוואה לתקופה הקודמת
      </div>
      <div className="mt-3 grid grid-cols-2 gap-3 md:gap-6">
        <div className="min-w-0">
          <div className="text-xs font-medium text-[#64748B]">התקופה הזו</div>
          <div className="mt-1 text-3xl font-bold leading-none tabular-nums md:text-4xl">
            {currentTotal.toLocaleString("he-IL")}
          </div>
          {currentRange ? (
            <div className="mt-1 text-xs text-[#64748B]">
              <span dir="ltr">{currentRange}</span>
            </div>
          ) : null}
        </div>
        <div className="min-w-0">
          <div className="text-xs font-medium text-[#64748B]">התקופה הקודמת</div>
          <div className="mt-1 text-3xl font-bold leading-none tabular-nums text-[#475569] md:text-4xl">
            {previous.total.toLocaleString("he-IL")}
          </div>
          {previousRange ? (
            <div className="mt-1 text-xs text-[#64748B]">
              <span dir="ltr">{previousRange}</span>
            </div>
          ) : null}
        </div>
      </div>
      <div className="mt-3">
        <ChangeLine change={change} />
      </div>
      <div className="mt-4 flex flex-col gap-2.5">
        <div>
          <div className="mb-1 text-xs font-medium text-[#64748B]">התקופה הזו</div>
          <div className="h-2 w-full overflow-hidden rounded-full bg-[#F1F5F9] md:h-2.5">
            <div
              className="h-full rounded-full"
              style={{
                width: `${Math.max((currentTotal / max) * 100, currentTotal > 0 ? 2 : 0)}%`,
                background: ROSE,
              }}
            />
          </div>
        </div>
        <div>
          <div className="mb-1 text-xs font-medium text-[#64748B]">
            התקופה הקודמת
          </div>
          <div className="h-2 w-full overflow-hidden rounded-full bg-[#F1F5F9] md:h-2.5">
            <div
              className="h-full rounded-full"
              style={{
                width: `${Math.max((previous.total / max) * 100, previous.total > 0 ? 2 : 0)}%`,
                background: PREV_BAR,
              }}
            />
          </div>
        </div>
      </div>
    </div>
  );
}


const SPARK_COLOR = "#4F46E5";

function miniSpark(values: number[]): string {
  if (!values.length) return "";
  return sparkPath(values, 72, 24, 2, 3).line;
}

export function MessagesSentPulseTable({
  templates,
  total,
  previousTotal,
  from,
  to,
}: {
  templates: MessageSentStatistics[];
  total: number;
  previousTotal: number;
  from?: string;
  to?: string;
}) {
  const change = changeOf(total, previousTotal);
  const rangeLabel = formatRange(from, to);
  const rows = templates
    .map(item => ({
      label: item.title?.trim() || "ללא שם",
      count: Number(String(item.count).replace(/,/g, "")) || 0,
      daily: item.daily || [],
      previousCount: item.previousCount ?? 0,
    }))
    .sort((a, b) => b.count - a.count);

  return (
    <div
      className={`${messagesSentCardFont.className} w-full text-[#0F172A]`}
      dir="rtl"
    >
      <div className="text-xs font-medium text-[#64748B] md:text-sm">
        פירוט הודעות לפי תבנית
      </div>
      <div className="mt-1 flex flex-wrap items-baseline gap-x-2 gap-y-0.5 text-xs text-[#64748B] md:text-sm">
        <span>סה״כ {total.toLocaleString("he-IL")}</span>
        <span aria-hidden>·</span>
        {change.known ? (
          <span style={{ color: change.up ? UP : DOWN, fontWeight: 600 }}>
            <span dir="ltr">{change.text}</span>
          </span>
        ) : (
          <span>אין השוואה</span>
        )}
        {rangeLabel ? (
          <>
            <span aria-hidden>·</span>
            <span dir="ltr">{rangeLabel}</span>
          </>
        ) : null}
      </div>

      {rows.length === 0 || total === 0 ? (
        <div className="mt-4 rounded-xl border border-[#E2E8F0] bg-[#F8FAFC] px-3 py-3 text-center text-sm text-[#64748B]">
          אין הודעות שנשלחו בתקופה זו
        </div>
      ) : (
        <div className="mt-3">
          <div className="hidden grid-cols-[minmax(0,1.4fr)_3.5rem_3rem_4.5rem_3.25rem] gap-1 border-b border-[#E5E7EB] px-1 pb-1.5 text-[11px] text-[#6B7280] md:grid">
            <div>תבנית</div>
            <div className="text-left">נשלחו</div>
            <div className="text-left">חלק</div>
            <div>מגמה</div>
            <div className="text-left">שינוי</div>
          </div>
          {rows.map((row, index) => {
            const share = total > 0 ? Math.round((row.count / total) * 100) : 0;
            const rowChange = changeOf(row.count, row.previousCount);
            const path = miniSpark(row.daily);
            const sparkOk = row.daily.length > 1;
            return (
              <div
                key={row.label}
                className="grid grid-cols-[minmax(0,1fr)_auto_3.5rem_auto] items-center gap-x-2 border-b border-[#E5E7EB] px-1 py-2 md:grid-cols-[minmax(0,1.4fr)_3.5rem_3rem_4.5rem_3.25rem] md:gap-1"
                style={{ background: index % 2 === 0 ? "#FFFFFF" : "#F9FAFB" }}
              >
                <div className="min-w-0 truncate text-sm font-semibold">
                  {row.label}
                </div>
                <div className="text-left text-sm tabular-nums">
                  {row.count.toLocaleString("he-IL")}
                  <span className="mt-0.5 block text-[11px] font-normal text-[#6B7280] md:hidden">
                    {share}%
                  </span>
                </div>
                <div className="hidden text-left text-sm text-[#6B7280] md:block">
                  {share}%
                </div>
                <div className="h-6 w-14 justify-self-center md:w-[4.5rem]">
                  {sparkOk ? (
                    <svg
                      width="100%"
                      height="24"
                      viewBox="0 0 72 24"
                      aria-hidden
                    >
                      <path
                        d={path}
                        fill="none"
                        stroke={SPARK_COLOR}
                        strokeWidth="1.8"
                        strokeLinejoin="round"
                        strokeLinecap="round"
                      />
                    </svg>
                  ) : (
                    <div className="text-center text-[11px] text-[#94A3B8]">
                      —
                    </div>
                  )}
                </div>
                <div
                  className="text-left text-sm font-semibold tabular-nums"
                  style={{
                    color: rowChange.known
                      ? rowChange.up
                        ? UP
                        : DOWN
                      : MUTED,
                  }}
                >
                  {rowChange.known ? (
                    <span dir="ltr">{rowChange.text}</span>
                  ) : (
                    "—"
                  )}
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
