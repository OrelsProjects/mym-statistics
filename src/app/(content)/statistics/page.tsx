"use client";

import { useState, useEffect, useRef } from "react";
import {
  format,
  startOfWeek,
  endOfWeek,
  subMonths,
  startOfMonth,
  startOfDay,
} from "date-fns";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Calendar } from "@/components/ui/calendar";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import {
  DynamicChart,
  messagesSentCardFont,
} from "@/components/ui/messagesSentGraph";
import {
  MessagesSentCompare,
  MessagesSentPulseTable,
} from "@/components/ui/messagesSentExtras";
import useStatistics from "@/lib/hooks/useStatistics";
import {
  CallsStatistics,
  MessagesSentStatisticsResponse,
} from "@/lib/utils/statisticsUtils";
import moment from "moment";
import axios from "axios";
import { toast } from "react-toastify";
import { cn } from "@/lib/utils";
import { Loader2 } from "lucide-react";
import CustomPieChart from "@/components/ui/chart/pieChart";
import { UnhandledCallList } from "@/app/(content)/statistics/unhandledCallList";
import { ScubacloudStatisticsSections } from "@/app/(content)/statistics/scubacloudCards";
import { ActivitySpotBanners, useTodayActivitySpots } from "@/app/(content)/statistics/activitySpots";
import { CourseOrdersBanner, useSundayCourseOrders } from "@/app/(content)/statistics/courseOrders";
import type { ScubacloudStatisticsResponse } from "@/lib/scubacloud/types";
import { HANDLED_MARKS_UNAVAILABLE_MESSAGE } from "@/lib/utils/handledCallMarks";

type DateRange = "daily" | "weekly" | "monthly" | "custom";

const CALL_ACCENTS = {
  outgoing: {
    background: "#EFF6FF",
    border: "#BFDBFE",
    accent: "#2563EB",
    ink: "#1E3A8A",
  },
  incoming: {
    background: "#ECFDF5",
    border: "#A7F3D0",
    accent: "#059669",
    ink: "#064E3B",
  },
  tagged: {
    background: "#F5F3FF",
    border: "#DDD6FE",
    accent: "#7C3AED",
    ink: "#4C1D95",
  },
  unhandled: {
    background: "#FFF7ED",
    border: "#FED7AA",
    accent: "#EA580C",
    ink: "#9A3412",
  },
};

const messagesCardClass =
  "w-full rounded-2xl border border-[#E2E8F0] bg-white shadow-sm";

function markHandledErrorMessage(error: unknown): string {
  if (axios.isAxiosError(error) && error.response?.status === 503) {
    const data = error.response.data;
    if (typeof data === "string" && data.trim()) return data;
    if (data && typeof data === "object" && "error" in data) {
      const message = (data as { error?: unknown }).error;
      if (typeof message === "string" && message.trim()) return message;
    }
    return HANDLED_MARKS_UNAVAILABLE_MESSAGE;
  }
  return "שגיאה בסימון השיחות כטופלו";
}

function withoutHiddenMarks(
  data: CallsStatistics,
  hiddenIds: Set<string>,
): CallsStatistics {
  const unhandledCalls = (data.unhandledCalls || []).filter(
    call => !hiddenIds.has(call.id),
  );
  return {
    ...data,
    incoming: data.incoming || 0,
    outgoing: data.outgoing || 0,
    tagged: data.tagged || 0,
    unhandled: unhandledCalls.length,
    unhandledCalls,
  };
}

const CALLS_REFRESH_MS = 45_000;

export default function StatisticsDashboard() {
  const {
    getMessagesSentStatistics,
    getCallsStatistics,
    getScubacloudStatistics,
    markCallsHandled,
  } = useStatistics();
  const activitySpots = useTodayActivitySpots();
  const courseOrders = useSundayCourseOrders();
  const [messagesSent, setMessagesSent] =
    useState<MessagesSentStatisticsResponse>({
      templates: [],
      daily: [],
      currentTotal: 0,
      previous: { from: "", to: "", total: 0 },
    });
  const [callsData, setCallsData] = useState<CallsStatistics>({
    incoming: 0,
    outgoing: 0,
    tagged: 0,
    unhandled: 0,
    unhandledCalls: [],
  });
  const [dateRangeType, setDateRangeType] = useState<DateRange>("daily");
  const [dateRange, setDateRange] = useState<{ from: Date; to?: Date }>({
    from: new Date(),
  });
  const hiddenIds = useRef(new Set<string>());
  const callsRef = useRef(callsData);
  const dateRangeRef = useRef(dateRange);
  const fetchDataRef = useRef<(from: Date, to: Date) => void>(() => {});
  callsRef.current = callsData;
  dateRangeRef.current = dateRange;

  const [loading, setLoading] = useState(false);
  const [calendarOpen, setCalendarOpen] = useState(false); // State to control Calendar visibility
  const [scubacloud, setScubacloud] =
    useState<ScubacloudStatisticsResponse | null>(null);
  const [scubacloudLoading, setScubacloudLoading] = useState(false);
  const [scubacloudError, setScubacloudError] = useState(false);


  const fetchData = async (from: Date, to: Date) => {
    try {
      const formattedFrom = format(from, "yyyy-MM-dd");
      const formattedTo = format(to, "yyyy-MM-dd");
      setLoading(true);
      setScubacloudLoading(true);
      const newMessagesSentDataPromise = getMessagesSentStatistics(
        formattedFrom,
        formattedTo,
      );

      const newCallsDataPromise = getCallsStatistics(
        formattedFrom,
        formattedTo,
      );

      const scubaPromise = getScubacloudStatistics(
        formattedFrom,
        formattedTo,
      )
        .then(data => {
          setScubacloudError(false);
          setScubacloud(data);
        })
        .catch(error => {
          if (!axios.isCancel(error)) {
            setScubacloudError(true);
            setScubacloud(null);
          }
        })
        .finally(() => {
          setScubacloudLoading(false);
        });

      const [newMessagesSentData, newCallsData] = await Promise.all([
        newMessagesSentDataPromise,
        newCallsDataPromise,
        scubaPromise,
      ]);

      setLoading(false);
      setMessagesSent(newMessagesSentData);
      const nextCalls = withoutHiddenMarks(
        {
          incoming: newCallsData.incoming || 0,
          outgoing: newCallsData.outgoing || 0,
          tagged: newCallsData.tagged || 0,
          unhandled: newCallsData.unhandled || 0,
          unhandledCalls: newCallsData.unhandledCalls || [],
        },
        hiddenIds.current,
      );
      callsRef.current = nextCalls;
      setCallsData(nextCalls);
    } catch (error) {
      if (!axios.isCancel(error)) {
        toast.error("שגיאה בטעינת הנתונים");
        setLoading(false);
      }
    }
  };
  fetchDataRef.current = fetchData;

  const handleMarkHandled = async (ids: string[]) => {
    const fresh = ids.filter(id => id && !hiddenIds.current.has(id));
    if (fresh.length === 0) return;

    const rangeAtClick = {
      from: dateRangeRef.current.from,
      to: dateRangeRef.current.to,
    };
    const idSet = new Set(fresh);
    const snapshot = callsRef.current;
    const removed = snapshot.unhandledCalls.filter(call => idSet.has(call.id));
    fresh.forEach(id => hiddenIds.current.add(id));

    const next = withoutHiddenMarks(snapshot, hiddenIds.current);
    callsRef.current = next;
    setCallsData(next);

    try {
      await markCallsHandled(fresh);
    } catch (error) {
      fresh.forEach(id => hiddenIds.current.delete(id));
      const active = dateRangeRef.current;
      const sameRange =
        active.from.getTime() === rangeAtClick.from.getTime() &&
        (active.to?.getTime() ?? null) === (rangeAtClick.to?.getTime() ?? null);
      if (sameRange && callsRef.current === next) {
        const merged = [...next.unhandledCalls, ...removed].sort((a, b) => {
          if (a.startDate === b.startDate) return 0;
          return a.startDate < b.startDate ? 1 : -1;
        });
        const rolled = withoutHiddenMarks(
          { ...next, unhandledCalls: merged, unhandled: merged.length },
          hiddenIds.current,
        );
        callsRef.current = rolled;
        setCallsData(rolled);
      } else if (active.to) {
        fetchDataRef.current(active.from, active.to);
      }
      if (!axios.isCancel(error)) {
        toast.error(markHandledErrorMessage(error));
      }
    }
  };

  useEffect(() => {
    const now = new Date();
    let from: Date, to: Date;
    switch (dateRangeType) {
      case "daily":
        from = startOfDay(now);
        to = now;
        break;
      case "weekly":
        from = startOfWeek(now);
        to = endOfWeek(now);
        break;
      case "monthly":
        from = startOfMonth(now);
        to = now;
        break;
      default:
        return;
    }
    setDateRange({ from, to });
    fetchData(from, to);
  }, [dateRangeType]);

  useEffect(() => {
    if (dateRangeType !== "custom") return;
    if (dateRange.from && dateRange.to) {
      fetchData(dateRange.from, dateRange.to);
    }
  }, [dateRange, dateRangeType]);


  useEffect(() => {
    const onVisible = () => {
      if (document.visibilityState !== "visible") return;
      const active = dateRangeRef.current;
      if (active.from && active.to) {
        fetchDataRef.current(active.from, active.to);
      }
    };
    document.addEventListener("visibilitychange", onVisible);
    return () => document.removeEventListener("visibilitychange", onVisible);
  }, []);

  // Keep call statistics live: quietly refresh calls and messages-sent every
  // CALLS_REFRESH_MS while the tab is visible (no spinners, SCUBACLOUD untouched).
  const loadingRef = useRef(loading);
  loadingRef.current = loading;
  useEffect(() => {
    const refreshCalls = async () => {
      if (document.visibilityState !== "visible" || loadingRef.current) return;
      const active = dateRangeRef.current;
      if (!active.from || !active.to) return;
      const from = format(active.from, "yyyy-MM-dd");
      const to = format(active.to, "yyyy-MM-dd");
      try {
        const [callsRes, messagesRes] = await Promise.all([
          axios.get<CallsStatistics>(
            `/api/statistics/calls?from=${from}&to=${to}`,
            { headers: { "Cache-Control": "no-store" } },
          ),
          axios.get<MessagesSentStatisticsResponse>(
            `/api/statistics/messages-sent?from=${from}&to=${to}`,
            { headers: { "Cache-Control": "no-store" } },
          ),
        ]);
        const stillSame = dateRangeRef.current === active;
        if (!stillSame || loadingRef.current) return;
        const newCallsData = callsRes.data;
        const nextCalls = withoutHiddenMarks(
          {
            incoming: newCallsData.incoming || 0,
            outgoing: newCallsData.outgoing || 0,
            tagged: newCallsData.tagged || 0,
            unhandled: newCallsData.unhandled || 0,
            unhandledCalls: newCallsData.unhandledCalls || [],
          },
          hiddenIds.current,
        );
        callsRef.current = nextCalls;
        setCallsData(nextCalls);
        setMessagesSent(messagesRes.data);
      } catch {
        // Silent background refresh; the next tick or a tab focus retries.
      }
    };
    const timer = setInterval(refreshCalls, CALLS_REFRESH_MS);
    window.addEventListener("focus", refreshCalls);
    return () => {
      clearInterval(timer);
      window.removeEventListener("focus", refreshCalls);
    };
  }, []);

  const handleDateChange = (key: "from" | "to", value: Date) => {
    setDateRange(prev => ({
      ...prev,
      [key]: value,
    }));
  };

  const tabsTriggerClassname =
    "text-lg py-0 4k:font-medium 4k:text-4xl 4k:px-8 4k:py-2";

  return (
    <div className="flex flex-col gap-10 items-center justify-start">
      <ActivitySpotBanners
        data={activitySpots.data}
        loading={activitySpots.loading}
        error={activitySpots.error}
      />
      <CourseOrdersBanner
        data={courseOrders.data}
        loading={courseOrders.loading}
        error={courseOrders.error}
      />
      {/* Date selection tabs and calendar */}
      <div className="w-full max-w-4xl 4k:max-w-screen-2xl flex mx-auto flex-col items-start gap-4">
        <Tabs
          value={dateRangeType}
          onValueChange={value => {
            setDateRangeType(value as DateRange);
          }}
        >
          <TabsList className="4k:h-fit 4k:p-3 flex w-fit ml-auto">
            <TabsTrigger
              className={tabsTriggerClassname}
              value="custom"
              onClick={() => {
                // Toggle calendar open/close if "custom" is already selected
                if (dateRangeType === "custom") {
                  setCalendarOpen(!calendarOpen);
                } else {
                  setCalendarOpen(true);
                }
                setDateRangeType("custom");
              }}
            >
              בחירה
            </TabsTrigger>
            <TabsTrigger value="monthly" className={tabsTriggerClassname}>
              החודש
            </TabsTrigger>
            <TabsTrigger value="weekly" className={tabsTriggerClassname}>
              השבוע
            </TabsTrigger>
            <TabsTrigger value="daily" className={tabsTriggerClassname}>
              היום
            </TabsTrigger>
          </TabsList>
          <TabsContent value="custom">
            {dateRangeType === "custom" && (
              <div className="flex flex-row gap-6" dir="rtl">
                <div>
                  <h3 className="text-lg font-bold ml-auto">מתאריך</h3>
                  <Calendar
                    mode="single"
                    selected={dateRange.from}
                    onSelect={date =>
                      handleDateChange("from", date || new Date())
                    }
                    className="rounded-md border bg-background"
                  />
                </div>
                <div>
                  <h3 className="text-lg font-bold">עד תאריך</h3>
                  <Calendar
                    mode="single"
                    selected={dateRange.to}
                    onSelect={date =>
                      handleDateChange("to", date || new Date())
                    }
                    className="rounded-md border bg-background"
                  />
                </div>
              </div>
            )}
          </TabsContent>
        </Tabs>
        <p className="text-lg 4k:text-4xl font-bold">
          {dateRange.from ? moment(dateRange.from).format("YYYY/MM/DD") : ""}
          {dateRange.to
            ? ` - ${moment(dateRange.to).format("YYYY/MM/DD")}`
            : ""}
        </p>
      </div>

      <ScubacloudStatisticsSections
        payload={scubacloud}
        loading={scubacloudLoading}
        error={scubacloudError}
      />

      {/* Messages Sent Statistics Section */}
      <section
        className={`${messagesSentCardFont.className} w-full max-w-4xl 4k:max-w-screen-2xl mx-auto flex flex-col gap-3`}
        dir="rtl"
      >
        <h2 className="px-0.5 text-base font-bold text-[#0F172A] md:text-lg">
          סטטיסטיקות הודעות שנשלחו
        </h2>

        <Card className={messagesCardClass}>
          <CardHeader className="p-4 pb-2 md:p-6 md:pb-3">
            <CardTitle className="text-[15px] font-semibold text-[#0F172A] md:text-base">
              לפי תבנית
            </CardTitle>
          </CardHeader>
          <CardContent className="p-4 pt-0 md:p-6 md:pt-0">
            <div className="relative z-10 w-full">
              <div
                className={cn(
                  "absolute inset-0 z-50 flex items-center justify-center bg-white/70",
                  { hidden: !loading },
                )}
              >
                <Loader2 className="h-10 w-10 animate-spin text-[#E11D48] md:h-16 md:w-16" />
              </div>
              <DynamicChart
                data={messagesSent.templates}
                from={
                  dateRange.from
                    ? moment(dateRange.from).format("YYYY-MM-DD")
                    : ""
                }
                to={
                  dateRange.to ? moment(dateRange.to).format("YYYY-MM-DD") : ""
                }
              />
            </div>
          </CardContent>
        </Card>

        <Card className={messagesCardClass}>
          <CardHeader className="p-4 pb-2 md:p-6 md:pb-3">
            <CardTitle className="text-[15px] font-semibold text-[#0F172A] md:text-base">
              טבלת דופק
            </CardTitle>
          </CardHeader>
          <CardContent className="p-4 pt-0 md:p-6 md:pt-0">
            <div className="relative z-10 w-full">
              <div
                className={cn(
                  "absolute inset-0 z-50 flex items-center justify-center bg-white/70",
                  { hidden: !loading },
                )}
              >
                <Loader2 className="h-10 w-10 animate-spin text-[#E11D48] md:h-16 md:w-16" />
              </div>
              <MessagesSentPulseTable
                templates={messagesSent.templates}
                total={messagesSent.currentTotal}
                previousTotal={messagesSent.previous.total}
                from={
                  dateRange.from
                    ? moment(dateRange.from).format("YYYY-MM-DD")
                    : ""
                }
                to={
                  dateRange.to ? moment(dateRange.to).format("YYYY-MM-DD") : ""
                }
              />
            </div>
          </CardContent>
        </Card>

        <Card className={messagesCardClass}>
          <CardHeader className="p-4 pb-2 md:p-6 md:pb-3">
            <CardTitle className="text-[15px] font-semibold text-[#0F172A] md:text-base">
              מול התקופה
            </CardTitle>
          </CardHeader>
          <CardContent className="p-4 pt-0 md:p-6 md:pt-0">
            <div className="relative z-10 w-full">
              <div
                className={cn(
                  "absolute inset-0 z-50 flex items-center justify-center bg-white/70",
                  { hidden: !loading },
                )}
              >
                <Loader2 className="h-10 w-10 animate-spin text-[#E11D48] md:h-16 md:w-16" />
              </div>
              <MessagesSentCompare
                currentTotal={messagesSent.currentTotal}
                previous={messagesSent.previous}
                currentFrom={
                  dateRange.from
                    ? moment(dateRange.from).format("YYYY-MM-DD")
                    : ""
                }
                currentTo={
                  dateRange.to ? moment(dateRange.to).format("YYYY-MM-DD") : ""
                }
              />
            </div>
          </CardContent>
        </Card>
      </section>

      {/* Calls Statistics Card */}
      <Card className="w-full max-w-4xl 4k:max-w-screen-2xl mx-auto 4k:space-y-6">
        <CardHeader>
          <CardTitle className="text-lg 4k:text-5xl">סטטיסטיקת שיחות</CardTitle>
        </CardHeader>
        <CardContent className="flex flex-col items-start p-3 md:p-6 4k:space-y-16">
          <div className="w-full h-full relative z-10">
            <div
              className={cn(
                "absolute inset-0 bg-background/60 z-50 flex justify-center items-center",
                {
                  hidden: !loading,
                },
              )}
            >
              <Loader2 className="h-10 w-10 animate-spin text-primary md:h-16 md:w-16" />
            </div>
            <div className="grid w-full grid-cols-4 gap-1.5 md:gap-3">
              <CustomPieChart
                loading={loading}
                title="שיחות יוצאות"
                shortTitle="יוצאות"
                totalItemsTitle="יוצאות"
                accent={CALL_ACCENTS.outgoing}
                items={[
                  {
                    label: "שיחות יוצאות",
                    value: callsData.outgoing || 0,
                    fill: CALL_ACCENTS.outgoing.accent,
                  },
                ]}
              />

              <CustomPieChart
                loading={loading}
                title="שיחות נכנסות"
                shortTitle="נכנסות"
                totalItemsTitle="נכנסות"
                accent={CALL_ACCENTS.incoming}
                items={[
                  {
                    label: "שיחות נכנסות",
                    value: callsData.incoming,
                    fill: CALL_ACCENTS.incoming.accent,
                  },
                ]}
              />

              <CustomPieChart
                loading={loading}
                title="שיחות מתוייגות"
                shortTitle="מתוייגות"
                totalItemsTitle="מתוייגות"
                accent={CALL_ACCENTS.tagged}
                items={[
                  {
                    label: "שיחות מתוייגות",
                    value: callsData.tagged || 0,
                    fill: CALL_ACCENTS.tagged.accent,
                  },
                ]}
              />

              <CustomPieChart
                loading={loading}
                title="שיחות שלא טופלו"
                shortTitle="לא טופלו"
                totalItemsTitle="לא טופלו"
                accent={CALL_ACCENTS.unhandled}
                items={[
                  {
                    label: "שיחות שלא טופלו",
                    value: callsData.unhandled || 0,
                    fill: CALL_ACCENTS.unhandled.accent,
                  },
                ]}
              />
            </div>
            <UnhandledCallList
              calls={callsData.unhandledCalls || []}
              onMarkHandled={handleMarkHandled}
            />
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
