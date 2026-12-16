"use client";

import { useCallback, useMemo, useState } from "react";
import { ChevronLeft, ChevronRight } from "lucide-react";
import { ActivitySpotBanners, useTodayActivitySpots } from "@/app/(content)/statistics/activitySpots";
import ActivityDaySwipe from "./ActivityDaySwipe";

const JERUSALEM_TZ = "Asia/Jerusalem";

function israelTodayKey(): string {
  return new Intl.DateTimeFormat("en-CA", {
    timeZone: JERUSALEM_TZ,
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).format(new Date());
}

function addDays(key: string, days: number): string {
  const [y, m, d] = key.split("-").map(Number);
  return new Date(Date.UTC(y, m - 1, d + days)).toISOString().slice(0, 10);
}

function weekdayHe(key: string): string {
  const [y, m, d] = key.split("-").map(Number);
  return new Intl.DateTimeFormat("he-IL", { weekday: "long", timeZone: "UTC" }).format(new Date(Date.UTC(y, m - 1, d)));
}

function formatHe(key: string): string {
  const [y, m, d] = key.split("-");
  return [d, m, y].join(".");
}

export default function ActivityPage() {
  const [today] = useState(israelTodayKey);
  const [offset, setOffset] = useState(0);
  const date = useMemo(() => addDays(today, offset), [today, offset]);
  const { data, loading, error } = useTodayActivitySpots(offset === 0 ? null : date);

  // Swipe right → next day, swipe left → previous day (same as the calendar on phones).
  const step = useCallback((dir: 1 | -1) => setOffset(o => o + dir), []);

  const rel = offset === 0 ? "היום" : offset === 1 ? "מחר" : offset === -1 ? "אתמול" : null;

  const navBtn =
    "flex h-11 w-11 shrink-0 items-center justify-center rounded-full border border-[#B7E4E4] bg-white/80 text-[#0F5F66] shadow-sm transition hover:bg-white active:scale-95";

  return (
    <div className="flex flex-col gap-5 pb-8" dir="rtl">
      <div className="mx-auto w-full max-w-4xl 4k:max-w-screen-2xl">
        <h1 className="text-2xl font-extrabold text-[#0F172A] md:text-3xl">פעילות</h1>
        <p className="mt-1 text-sm font-medium text-[#64748B] md:text-base">
          כמה מקומות נשארו בצלילות היכרות, מודרכות ורענון, לפי שעה.
        </p>
      </div>

      <ActivityDaySwipe dayKey={date} onStep={step}>
        <div className="flex flex-col gap-4">
          <div
            className="mx-auto flex w-full max-w-4xl items-center gap-3 rounded-2xl border border-[#CDEEEE] bg-[#F0FBFA] px-3 py-2.5 shadow-sm 4k:max-w-screen-2xl"
            data-testid="activity-day-bar"
          >
            {/* RTL: previous day on the right, next day on the left */}
            <button type="button" className={navBtn} onClick={() => step(-1)} aria-label="היום הקודם" title="היום הקודם">
              <ChevronRight className="h-5 w-5" />
            </button>
            <div className="min-w-0 flex-1 text-center" aria-live="polite">
              <p className="text-lg font-extrabold leading-tight text-[#0B4F56] md:text-xl" data-testid="activity-day-title">
                {weekdayHe(date)}
                {rel ? <span className="font-bold text-[#0F766E]"> · {rel}</span> : null}
              </p>
              <p className="text-sm font-semibold tabular-nums text-[#0F5F66] md:text-base" dir="ltr" data-testid="activity-day-date">
                {formatHe(date)}
              </p>
            </div>
            <button type="button" className={navBtn} onClick={() => step(1)} aria-label="היום הבא" title="היום הבא">
              <ChevronLeft className="h-5 w-5" />
            </button>
          </div>

          <p className="mx-auto -mt-2 w-full max-w-4xl px-1 text-center text-xs font-medium text-[#5B8A8F] 4k:max-w-screen-2xl">
            החלק ימינה ליום הבא · שמאלה ליום הקודם
            {offset !== 0 ? (
              <>
                {" · "}
                <button type="button" className="font-bold text-[#0F766E] underline underline-offset-2" onClick={() => setOffset(0)}>
                  חזרה להיום
                </button>
              </>
            ) : null}
          </p>

          <ActivitySpotBanners data={data} loading={loading} error={error} dayOffset={offset} date={date} />
        </div>
      </ActivityDaySwipe>
    </div>
  );
}
