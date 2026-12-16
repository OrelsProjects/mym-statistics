"use client";

import { useEffect, useRef, useState } from "react";
import axios from "axios";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Loader2 } from "lucide-react";
import { cn } from "@/lib/utils";
import { DESK_ACTIVITY_TYPES, type TodayActivity, type TodayActivitiesData, type TodayActivitiesResponse } from "@/lib/scubacloud/deskActivities";

const cardClass = "w-full rounded-2xl border border-[#E2E8F0] bg-white shadow-sm";

const ACCENTS: Record<string, { border: string; bg: string; ink: string; accent: string }> = {
  intro: { border: "#BFDBFE", bg: "#EFF6FF", ink: "#1E3A8A", accent: "#2563EB" },
  guided: { border: "#A7F3D0", bg: "#ECFDF5", ink: "#064E3B", accent: "#059669" },
  refresher: { border: "#FDE68A", bg: "#FFFBEB", ink: "#92400E", accent: "#D97706" },
};

function formatIsoHe(iso: string): string {
  const [year, month, day] = iso.split("-");
  if (!year || !month || !day) return iso;
  return `${day}.${month}.${year}`;
}

function SlotList({ activity, isToday = true }: { activity: TodayActivity; isToday?: boolean }) {
  if (!activity.slots.length) {
    return (
      <p className="text-sm font-medium text-[#64748B]">
        {activity.passedSlots ? (isToday ? "אין עוד שעות היום" : "אין עוד שעות ביום הזה") : isToday ? "אין חלונות לפעילות הזו היום" : "אין חלונות לפעילות הזו ביום הזה"}
      </p>
    );
  }
  return (
    <div className="space-y-1">
      {activity.slots.map(slot => (
        <div
          key={`${activity.key}-${slot.start}`}
          className="flex items-center justify-between gap-3 py-1"
        >
          <span className="text-sm font-extrabold tabular-nums md:text-base" dir="ltr">
            {slot.time}
          </span>
          <span
            className={cn(
              "text-sm font-bold md:text-base",
              slot.free > 0 ? "text-[#0F172A]" : "text-[#94A3B8]",
            )}
          >
            {slot.free > 0 ? `${slot.free} מקומות` : "אין מקומות"}
          </span>
        </div>
      ))}
    </div>
  );
}

export function ActivitySpotBanners({
  data,
  loading,
  error,
  dayOffset = 0,
  date,
}: {
  data: TodayActivitiesData | null;
  loading: boolean;
  error: boolean;
  /** 0 = today, 1 = tomorrow, -1 = yesterday ... */
  dayOffset?: number;
  /** Requested day (YYYY-MM-DD), used for the label while loading. */
  date?: string;
}) {
  const shownDate = data?.date || date || "";
  const dateLabel = shownDate ? formatIsoHe(shownDate) : "";
  const isToday = dayOffset === 0;
  const dayWord = dayOffset === 0 ? "היום" : dayOffset === 1 ? "מחר" : dayOffset === -1 ? "אתמול" : "ביום הזה";
  const deskMismatch = Boolean(data && !data.sourceDateMatchesToday);

  return (
    <section className="mx-auto flex w-full max-w-4xl flex-col gap-3 4k:max-w-screen-2xl" dir="rtl">
      <div className="px-0.5">
        <h2 className="text-base font-bold text-[#0F172A] md:text-lg">{isToday ? "מקומות פנויים היום" : `מקומות פנויים ${dayWord}`}</h2>
        <p className="text-sm font-medium text-[#64748B]">
          {dateLabel ? `${dateLabel}, שעון ישראל` : "היום, שעון ישראל"}
        </p>
      </div>
      {error ? (
        <p className="rounded-2xl border border-[#E2E8F0] bg-white px-4 py-6 text-center text-sm font-medium text-[#64748B]">
          לא ניתן לטעון את המקומות הפנויים כרגע. נסו לרענן את העמוד.
        </p>
      ) : deskMismatch && data && data.activities.every(a => a.slots.length === 0) ? (
        <p className="rounded-2xl border border-[#E2E8F0] bg-white px-4 py-6 text-center text-sm font-medium text-[#64748B]">
          {isToday
            ? "אין נתונים ליום הזה ביומן. היומן ב-SCUBACLOUD מציג כרגע יום אחר, ולא שינינו אותו."
            : `אין כרגע נתוני מקומות פנויים ל-${dateLabel} ב-SCUBACLOUD.`}
        </p>
      ) : (
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
          {(data?.activities || DESK_ACTIVITY_TYPES.map(type => ({
            key: type.key,
            name: type.name,
            sourceCode: type.codes[0],
            slots: [],
            totalFree: 0,
          }))).map(activity => {
            const accent = ACCENTS[activity.key] || ACCENTS.intro;
            return (
              <Card
                key={activity.key}
                className={cn(cardClass, "overflow-hidden")}
                style={{ borderColor: accent.border, background: accent.bg }}
              >
                <CardHeader className="p-3 pb-1 md:p-4 md:pb-2">
                  <CardTitle className="text-base font-extrabold md:text-lg" style={{ color: accent.ink }}>
                    {activity.name}
                  </CardTitle>
                  {activity.slots.length > 0 ? (
                    <p className="text-xs font-medium md:text-sm" style={{ color: accent.ink }}>
                      {activity.totalFree} פנויים {dayWord}
                    </p>
                  ) : null}
                </CardHeader>
                <CardContent className="relative p-3 pt-0 md:p-4 md:pt-0">
                  {loading && !data ? (
                    <div className="flex min-h-[88px] items-center justify-center">
                      <Loader2 className="h-8 w-8 animate-spin" style={{ color: accent.accent }} />
                    </div>
                  ) : (
                    <SlotList activity={activity} isToday={isToday} />
                  )}
                </CardContent>
              </Card>
            );
          })}
        </div>
      )}
    </section>
  );
}

export function useTodayActivitySpots(date?: string | null) {
  const [data, setData] = useState<TodayActivitiesData | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(false);
  const cache = useRef<Record<string, TodayActivitiesData>>({});

  useEffect(() => {
    let cancelled = false;
    const key = date || "today";
    const cached = cache.current[key];
    if (cached) {
      setData(cached);
      setLoading(false);
    } else {
      setData(null);
      setLoading(true);
    }
    const load = async () => {
      try {
        const res = await axios.get<TodayActivitiesResponse>(
          `/api/statistics/scubacloud/activities?_ts=${Date.now()}${date ? `&date=${date}` : ""}`,
          { headers: { "Cache-Control": "no-store", Pragma: "no-cache" } },
        );
        if (cancelled) return;
        if (res.data.configured && res.data.data) {
          cache.current[key] = res.data.data;
          setData(res.data.data);
          setError(false);
        } else {
          setData(null);
          setError(false);
        }
      } catch {
        if (!cancelled) {
          setError(true);
        }
      } finally {
        if (!cancelled) setLoading(false);
      }
    };
    void load();
    const onVisible = () => {
      if (document.visibilityState === "visible") void load();
    };
    document.addEventListener("visibilitychange", onVisible);
    return () => {
      cancelled = true;
      document.removeEventListener("visibilitychange", onVisible);
    };
  }, [date]);

  return { data, loading, error };
}
