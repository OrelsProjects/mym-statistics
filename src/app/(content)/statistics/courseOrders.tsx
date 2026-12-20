"use client";

import { useEffect, useState } from "react";
import axios from "axios";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Loader2 } from "lucide-react";
import type {
  SundayCourseOrdersData,
  SundayCourseOrdersResponse,
} from "@/lib/scubacloud/courseOrders";

const ACCENT = { border: "#DDD6FE", bg: "#F5F3FF", ink: "#4C1D95", accent: "#7C3AED" };

function formatShort(iso: string): string {
  const [, month, day] = iso.split("-");
  return `${Number(day)}.${Number(month)}`;
}

export function CourseOrdersBanner({
  data,
  loading,
  error,
}: {
  data: SundayCourseOrdersData | null;
  loading: boolean;
  error: boolean;
}) {
  const total = data ? data.sundays.reduce((sum, s) => sum + s.count, 0) : 0;
  return (
    <section className="mx-auto flex w-full max-w-4xl flex-col gap-3 4k:max-w-screen-2xl" dir="rtl">
      <div className="px-0.5">
        <h2 className="text-base font-bold text-[#0F172A] md:text-lg">הזמנות קורסים</h2>
        <p className="text-sm font-medium text-[#64748B]">ימי ראשון, שבועיים קדימה (14 ימים, ללא מבוטלות)</p>
      </div>
      {error ? (
        <p className="rounded-2xl border border-[#E2E8F0] bg-white px-4 py-6 text-center text-sm font-medium text-[#64748B]">
          לא ניתן לטעון את הזמנות הקורסים כרגע. נסו לרענן את העמוד.
        </p>
      ) : (
        <Card
          className="w-full overflow-hidden rounded-2xl border shadow-sm"
          style={{ borderColor: ACCENT.border, background: ACCENT.bg }}
        >
          <CardHeader className="p-3 pb-1 md:p-4 md:pb-2">
            <CardTitle className="text-base font-extrabold md:text-lg" style={{ color: ACCENT.ink }}>
              קורסים בימי ראשון
            </CardTitle>
            {data ? (
              <p className="text-xs font-medium md:text-sm" style={{ color: ACCENT.ink }}>
                {total} הזמנות בסך הכול
              </p>
            ) : null}
          </CardHeader>
          <CardContent className="p-3 pt-0 md:p-4 md:pt-0">
            {loading && !data ? (
              <div className="flex min-h-[88px] items-center justify-center">
                <Loader2 className="h-8 w-8 animate-spin" style={{ color: ACCENT.accent }} />
              </div>
            ) : !data ? (
              <p className="text-sm font-medium text-[#64748B]">אין נתונים</p>
            ) : (
              <div className="divide-y divide-[#DDD6FE]">
                {data.sundays.map(sunday => (
                  <div key={sunday.date} className="py-2">
                    <div className="flex items-center justify-between gap-3">
                      <span className="text-sm font-extrabold md:text-base" style={{ color: ACCENT.ink }}>
                        ראשון {formatShort(sunday.date)}
                      </span>
                      <span
                        className="min-w-[2.5rem] rounded-full px-2.5 py-0.5 text-center text-sm font-extrabold tabular-nums md:text-base"
                        style={{
                          background: sunday.count > 0 ? ACCENT.accent : "#E2E8F0",
                          color: sunday.count > 0 ? "#FFFFFF" : "#64748B",
                        }}
                      >
                        {sunday.count}
                      </span>
                    </div>
                    {sunday.courses.length > 0 ? (
                      <div className="mt-1 flex flex-wrap gap-1.5">
                        {sunday.courses.map(c => (
                          <span
                            key={c.name}
                            className="inline-flex items-center gap-1 rounded-full bg-white/80 px-2 py-0.5 text-xs font-medium text-[#475569] md:text-sm"
                          >
                            <bdi>{c.name}</bdi>
                            <span className="font-extrabold tabular-nums" style={{ color: ACCENT.ink }}>
                              {c.count}
                            </span>
                          </span>
                        ))}
                      </div>
                    ) : null}
                  </div>
                ))}
              </div>
            )}
          </CardContent>
        </Card>
      )}
    </section>
  );
}

export function useSundayCourseOrders() {
  const [data, setData] = useState<SundayCourseOrdersData | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(false);

  useEffect(() => {
    let cancelled = false;
    const load = async () => {
      try {
        const res = await axios.get<SundayCourseOrdersResponse>(
          `/api/statistics/scubacloud/course-orders?_ts=${Date.now()}`,
          { headers: { "Cache-Control": "no-store", Pragma: "no-cache" } },
        );
        if (cancelled) return;
        setData(res.data.configured ? res.data.data : null);
        setError(false);
      } catch {
        if (!cancelled) setError(true);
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
  }, []);

  return { data, loading, error };
}
