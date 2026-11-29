"use client";

import { useMemo } from "react";
import {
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
  const height = 80;
  const padX = 8;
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
      <div className="text-sm 4k:text-2xl text-[#64748B]">הודעות שנשלחו</div>
      <div className="mt-1 flex flex-wrap items-baseline gap-3">
        <div className="text-[32px] leading-9 font-bold tabular-nums 4k:text-8xl 4k:leading-none">
          {total.toLocaleString("he-IL")}
        </div>
        <div
          className="text-sm font-semibold 4k:text-2xl"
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
      </div>
      {rangeLabel ? (
        <div className="mt-1 text-xs 4k:text-xl text-[#64748B]">
          <span dir="ltr">{rangeLabel}</span>
        </div>
      ) : null}

      {daily.length === 0 ? (
        <div className="mt-3 text-sm 4k:text-2xl text-[#64748B]">
          אין הודעות שנשלחו בתקופה זו
        </div>
      ) : total === 0 ? (
        <div className="mt-3 text-sm 4k:text-2xl text-[#64748B]">
          אין הודעות שנשלחו בתקופה זו
        </div>
      ) : daily.length === 1 ? (
        <div className="mt-4 flex items-end gap-3" dir="ltr">
          <svg
            width="48"
            height="48"
            viewBox="0 0 48 48"
            className="shrink-0"
            role="img"
            aria-label="נקודת היום"
          >
            <circle cx="24" cy="24" r="6" fill={ROSE} />
          </svg>
          <div className="text-sm text-[#64748B]" dir="rtl">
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
      <div className="text-sm 4k:text-2xl text-[#64748B]">
        השוואה לתקופה הקודמת
      </div>
      <div className="mt-4 flex flex-col gap-4 sm:flex-row sm:gap-8">
        <div className="min-w-0 flex-1">
          <div className="text-xs 4k:text-xl text-[#64748B]">התקופה הזו</div>
          <div className="text-[32px] leading-9 font-bold tabular-nums 4k:text-8xl 4k:leading-none">
            {currentTotal.toLocaleString("he-IL")}
          </div>
          {currentRange ? (
            <div className="mt-1 text-xs 4k:text-xl text-[#64748B]">
              <span dir="ltr">{currentRange}</span>
            </div>
          ) : null}
        </div>
        <div className="min-w-0 flex-1">
          <div className="text-xs 4k:text-xl text-[#64748B]">התקופה הקודמת</div>
          <div className="text-[32px] leading-9 font-bold tabular-nums 4k:text-8xl 4k:leading-none">
            {previous.total.toLocaleString("he-IL")}
          </div>
          {previousRange ? (
            <div className="mt-1 text-xs 4k:text-xl text-[#64748B]">
              <span dir="ltr">{previousRange}</span>
            </div>
          ) : null}
        </div>
      </div>
      <div
        className="mt-3 text-sm font-semibold 4k:text-2xl"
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
      <div className="mt-4 flex flex-col gap-3">
        <div>
          <div className="mb-1 text-xs 4k:text-xl text-[#64748B]">התקופה הזו</div>
          <div className="h-2.5 w-full overflow-hidden rounded-full bg-[#F1F5F9]">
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
          <div className="mb-1 text-xs 4k:text-xl text-[#64748B]">
            התקופה הקודמת
          </div>
          <div className="h-2.5 w-full overflow-hidden rounded-full bg-[#F1F5F9]">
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
