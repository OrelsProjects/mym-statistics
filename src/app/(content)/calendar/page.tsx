"use client";

import React, { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { addDays, addMonths, addWeeks, isSameMonth, startOfMonth, startOfWeek } from "date-fns";
import { ChevronRight, ChevronLeft, Plus, Users, Clock, Cloud, RefreshCw, UserRound, CalendarDays } from "lucide-react";
import { toast } from "react-toastify";
import { cn } from "@/lib/utils";
import { CALENDAR_CATEGORIES } from "@/lib/utils/calendarEvent";
import EventSheet, { EventDraft, draftFromEvent, newDraft } from "./eventSheet";
import ScubaEventSheet from "./scubaEventSheet";
import {
  CalendarEventDto,
  CalendarView,
  HE_MONTHS,
  HE_WEEKDAYS_LONG,
  HE_WEEKDAYS_SHORT,
  ScubaApiEvent,
  chunkRange,
  eventColor,
  fromKey,
  fromScuba,
  isScuba,
  layoutDay,
  minutesToTime,
  rangeTitle,
  toKey,
  visibleRange,
} from "./calendarUtils";

const HOUR_PX = 56;
const VIEWS: { key: CalendarView; label: string }[] = [
  { key: "day", label: "יום" },
  { key: "week", label: "שבוע" },
  { key: "month", label: "חודש" },
];

function useNow() {
  const [now, setNow] = useState(() => new Date());
  useEffect(() => {
    const t = setInterval(() => setNow(new Date()), 30_000);
    return () => clearInterval(t);
  }, []);
  return now;
}

const timeLabel = (e: CalendarEventDto) =>
  e.startTime ? (e.endTime ? `${e.startTime}–${e.endTime}` : e.startTime) : "כל היום";

const SCUBA_PREF_KEY = "calendar.showScubacloud";
const VIEW_PREF_KEY = "calendar.view";

function ScubaMark({ className }: { className?: string }) {
  return <Cloud aria-label="SCUBACLOUD" className={cn("inline h-3 w-3 shrink-0 align-[-2px]", className)} strokeWidth={2.75} />;
}

export default function CalendarPage() {
  const now = useNow();
  const todayKey = toKey(now);
  const [view, setView] = useState<CalendarView>("month");
  const [anchor, setAnchor] = useState<Date>(() => new Date());
  const [selectedKey, setSelectedKey] = useState<string>(() => toKey(new Date()));
  const [events, setEvents] = useState<CalendarEventDto[]>([]);
  const [loading, setLoading] = useState(true);
  const [draft, setDraft] = useState<EventDraft | null>(null);
  const [saving, setSaving] = useState(false);
  const [scubaDetail, setScubaDetail] = useState<CalendarEventDto | null>(null);
  const [showScuba, setShowScuba] = useState(true);
  const [scubaChunks, setScubaChunks] = useState<Record<string, CalendarEventDto[]>>({});
  const [scubaLoading, setScubaLoading] = useState(false);
  const [scubaError, setScubaError] = useState(false);
  const [scubaConfigured, setScubaConfigured] = useState(true);
  const scubaRun = useRef(0);
  // Wait for the phone/desktop view choice before loading anything.
  const [ready, setReady] = useState(false);

  useEffect(() => {
    try {
      if (localStorage.getItem(SCUBA_PREF_KEY) === "0") setShowScuba(false);
      const saved = localStorage.getItem(VIEW_PREF_KEY) as CalendarView | null;
      // Phones always open on today's day view (swipe for the next/previous day).
      if (window.matchMedia("(max-width: 767px)").matches) {
        setView("day");
        setAnchor(new Date());
        setSelectedKey(toKey(new Date()));
      } else if (saved === "day" || saved === "week" || saved === "month") setView(saved);
    } catch {}
    setReady(true);
  }, []);
  useEffect(() => {
    if (!ready) return;
    try {
      localStorage.setItem(VIEW_PREF_KEY, view);
    } catch {}
  }, [view, ready]);
  const toggleScuba = () => {
    setShowScuba(v => {
      try {
        localStorage.setItem(SCUBA_PREF_KEY, v ? "0" : "1");
      } catch {}
      return !v;
    });
  };

  const range = useMemo(() => visibleRange(view, anchor), [view, anchor]);
  const fromKeyStr = toKey(range.from);
  const toKeyStr = toKey(range.to);

  // Day view loads the surrounding weeks (Sunday-aligned) so swiping between days is instant.
  const dayWeekStart = view === "day" ? toKey(visibleRange("week", anchor).from) : "";
  const fetchWindow = useMemo(() => {
    if (view !== "day") return { from: range.from, to: range.to };
    const ws = fromKey(dayWeekStart);
    return { from: addDays(ws, -7), to: addDays(ws, 13) };
  }, [view, dayWeekStart, range]);
  const fetchFrom = toKey(fetchWindow.from);
  const fetchTo = toKey(fetchWindow.to);
  const loadRun = useRef(0);

  const load = useCallback(async () => {
    const run = ++loadRun.current;
    setLoading(true);
    try {
      const res = await fetch(`/api/calendar-events?from=${fetchFrom}&to=${fetchTo}`, { cache: "no-store" });
      if (!res.ok) throw new Error(String(res.status));
      const json = await res.json();
      if (run === loadRun.current) setEvents(json.events ?? []);
    } catch {
      if (run === loadRun.current) toast.error("לא הצלחתי לטעון את היומן");
    } finally {
      if (run === loadRun.current) setLoading(false);
    }
  }, [fetchFrom, fetchTo]);

  useEffect(() => {
    if (ready) load();
  }, [load, ready]);

  const chunks = useMemo(() => {
    if (view !== "day") return chunkRange(range.from, range.to, 7);
    // Current week first, then the next and previous weeks (prefetch for swiping).
    const all = chunkRange(fetchWindow.from, fetchWindow.to, 7);
    return [all[1], all[2], all[0]].filter(Boolean);
  }, [view, range, fetchWindow]);

  const loadScuba = useCallback(
    async (force = false) => {
      const run = ++scubaRun.current;
      const todo = chunks.filter(c => force || !scubaChunks[`${c.from}|${c.to}`]);
      if (!todo.length) return;
      setScubaLoading(true);
      setScubaError(false);
      // The week on screen first, so the part he looks at fills in first.
      const tk = view === "day" ? toKey(anchor) : toKey(new Date());
      todo.sort((a, b) => Number(!(a.from <= tk && tk <= a.to)) - Number(!(b.from <= tk && tk <= b.to)));
      for (const c of todo) {
        try {
          const res = await fetch(`/api/calendar-events/scubacloud?from=${c.from}&to=${c.to}`, { cache: "no-store" });
          if (!res.ok) throw new Error(String(res.status));
          const json = await res.json();
          const list: CalendarEventDto[] = (json.events ?? []).map((e: ScubaApiEvent) => fromScuba(e));
          // Keep results even if the view moved on: they are cached for swiping back.
          setScubaChunks(prev => ({ ...prev, [`${c.from}|${c.to}`]: list }));
          if (run !== scubaRun.current) return;
          setScubaConfigured(json.configured !== false);
        } catch {
          if (run !== scubaRun.current) return;
          setScubaError(true);
        }
      }
      if (run === scubaRun.current) setScubaLoading(false);
    },
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [chunks],
  );

  useEffect(() => {
    if (!ready) return;
    if (showScuba) loadScuba();
    else {
      scubaRun.current++;
      setScubaLoading(false);
    }
  }, [loadScuba, showScuba, ready]);

  const scubaEvents = useMemo(() => {
    if (!showScuba) return [];
    const seen = new Set<string>();
    const out: CalendarEventDto[] = [];
    for (const list of Object.values(scubaChunks)) {
      for (const e of list) {
        if (seen.has(e.id) || e.date < fromKeyStr || e.date > toKeyStr) continue;
        seen.add(e.id);
        out.push(e);
      }
    }
    return out;
  }, [showScuba, scubaChunks, fromKeyStr, toKeyStr]);

  const byDay = useMemo(() => {
    const m = new Map<string, CalendarEventDto[]>();
    for (const e of [...events, ...scubaEvents]) {
      if (!m.has(e.date)) m.set(e.date, []);
      m.get(e.date)!.push(e);
    }
    m.forEach(list =>
      list.sort((a, b) => (a.startTime ?? "") .localeCompare(b.startTime ?? "")),
    );
    return m;
  }, [events, scubaEvents]);

  const move = (dir: 1 | -1) => {
    const next =
      view === "month" ? addMonths(anchor, dir) : view === "week" ? addWeeks(anchor, dir) : addDays(anchor, dir);
    setAnchor(next);
    if (view !== "month") setSelectedKey(toKey(next));
    else setSelectedKey(toKey(new Date(next.getFullYear(), next.getMonth(), 1)));
  };
  const goToday = () => {
    const t = new Date();
    setAnchor(t);
    setSelectedKey(toKey(t));
  };
  const jumpTo = (key: string) => {
    if (!/^\d{4}-\d{2}-\d{2}$/.test(key)) return;
    const d = fromKey(key);
    if (Number.isNaN(d.getTime())) return;
    setAnchor(d);
    setSelectedKey(key);
  };
  const openDay = (key: string) => {
    setSelectedKey(key);
    setAnchor(fromKey(key));
    setView("day");
  };

  const save = async (d: EventDraft) => {
    setSaving(true);
    const body = {
      title: d.title,
      date: d.date,
      startTime: d.allDay ? null : d.startTime || null,
      endTime: d.allDay ? null : d.endTime || null,
      notes: d.notes,
      category: d.category,
      color: d.color,
      participants: d.participants === "" ? null : d.participants,
    };
    try {
      const res = await fetch(d.id ? `/api/calendar-events/${d.id}` : "/api/calendar-events", {
        method: d.id ? "PATCH" : "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(body),
      });
      const json = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(json.error || "שגיאה");
      setDraft(null);
      setSelectedKey(d.date);
      toast.success(d.id ? "האירוע עודכן" : "האירוע נוסף ליומן");
      await load();
    } catch (e: any) {
      toast.error(e?.message && e.message !== "שגיאה" ? e.message : "השמירה נכשלה");
    } finally {
      setSaving(false);
    }
  };

  const remove = async (id: string) => {
    setSaving(true);
    try {
      const res = await fetch(`/api/calendar-events/${id}`, { method: "DELETE" });
      if (!res.ok) throw new Error();
      setDraft(null);
      toast.success("האירוע נמחק");
      await load();
    } catch {
      toast.error("המחיקה נכשלה");
    } finally {
      setSaving(false);
    }
  };

  const openEvent = (e: CalendarEventDto) => (isScuba(e) ? setScubaDetail(e) : setDraft(draftFromEvent(e)));

  const addNew = (key?: string, start?: string) => {
    const k = key ?? (view === "month" ? selectedKey : view === "day" ? toKey(anchor) : selectedKey);
    if (start) {
      const [h] = start.split(":").map(Number);
      setDraft(newDraft(k, start, minutesToTime((h + 1) * 60)));
    } else setDraft(newDraft(k));
  };

  return (
    <div className="mx-auto flex w-full max-w-5xl flex-col gap-4 pb-8 font-heebo" dir="rtl">
      {/* Header */}
      <header className="rgb-ring rounded-[1.75rem]">
        <div className="relative overflow-hidden rounded-[1.75rem] bg-[#070B1A] px-4 pb-4 pt-5 text-white md:px-6">
          <div className="pointer-events-none absolute -left-16 -top-20 h-52 w-52 rounded-full bg-[#FF1744] opacity-30 blur-3xl" />
          <div className="pointer-events-none absolute -right-10 top-6 h-44 w-44 rounded-full bg-[#00E676] opacity-20 blur-3xl" />
          <div className="pointer-events-none absolute bottom-[-5rem] left-1/3 h-52 w-52 rounded-full bg-[#2979FF] opacity-30 blur-3xl" />

          <div className="relative flex items-start justify-between gap-3">
            <div>
              <p className="text-xs font-bold tracking-[0.25em] text-white/60">יומן פעילות</p>
              <h1 className="rgb-text mt-1 text-[1.7rem] font-black leading-tight md:text-4xl">{rangeTitle(view, anchor)}</h1>
            </div>
            <div className="flex shrink-0 items-center gap-2">
              <button
                onClick={() => addNew()}
                aria-label="הוספת פעילות"
                className="rgb-bg flex items-center gap-1 rounded-full px-3.5 py-2 text-sm font-extrabold text-white shadow-[0_0_16px_rgba(101,31,255,0.55)]"
              >
                <Plus className="h-4 w-4" strokeWidth={3} />
                חדש
              </button>
              <button
                onClick={goToday}
                className="rounded-full bg-white/10 px-4 py-2 text-sm font-extrabold text-white ring-1 ring-white/25 backdrop-blur transition hover:bg-white/20"
              >
                היום
              </button>
            </div>
          </div>

          <div className="relative mt-4 flex flex-wrap items-center justify-between gap-2">
            <div className="flex shrink-0 rounded-full bg-white/10 p-1 ring-1 ring-white/15">
              {VIEWS.map(v => (
                <button
                  key={v.key}
                  onClick={() => {
                    setView(v.key);
                    if (v.key !== "month") setAnchor(fromKey(selectedKey));
                  }}
                  className={cn(
                    "rounded-full px-4 py-1.5 text-sm font-extrabold transition",
                    view === v.key ? "rgb-bg text-white shadow-[0_0_18px_rgba(41,121,255,0.6)]" : "text-white/70 hover:text-white",
                  )}
                >
                  {v.label}
                </button>
              ))}
            </div>
            <div className="flex shrink-0 items-center gap-1.5 ms-auto">
              <DateJump value={toKey(anchor)} todayKey={todayKey} onPick={jumpTo} />
              <button onClick={() => move(-1)} aria-label="הקודם" className="rounded-full bg-white/10 p-2 ring-1 ring-white/15 hover:bg-white/20">
                <ChevronRight className="h-5 w-5" />
              </button>
              <button onClick={() => move(1)} aria-label="הבא" className="rounded-full bg-white/10 p-2 ring-1 ring-white/15 hover:bg-white/20">
                <ChevronLeft className="h-5 w-5" />
              </button>
            </div>
          </div>
          <div className="relative mt-3 flex flex-wrap items-center gap-2">
            <button
              onClick={toggleScuba}
              aria-pressed={showScuba}
              className={cn(
                "flex items-center gap-1.5 rounded-full px-3 py-1.5 text-xs font-extrabold ring-1 transition",
                showScuba ? "bg-white text-[#070B1A] ring-white" : "bg-white/5 text-white/60 ring-white/20",
              )}
            >
              <Cloud className="h-3.5 w-3.5" strokeWidth={2.75} />
              SCUBACLOUD {showScuba ? "מוצג" : "מוסתר"}
            </button>
            {showScuba && (
              <button
                onClick={() => loadScuba(true)}
                disabled={scubaLoading}
                className="flex items-center gap-1.5 rounded-full bg-white/10 px-3 py-1.5 text-xs font-bold text-white/80 ring-1 ring-white/15 disabled:opacity-70"
              >
                <RefreshCw className={cn("h-3.5 w-3.5", scubaLoading && "animate-spin")} />
                {scubaLoading ? "טוען מ-SCUBACLOUD…" : scubaError ? "שגיאה בטעינה, לנסות שוב" : !scubaConfigured ? "SCUBACLOUD לא מחובר" : "רענון"}
              </button>
            )}
          </div>
          {(loading || (showScuba && scubaLoading)) && <div className="rgb-bar absolute inset-x-0 bottom-0 h-0.5" />}
        </div>
      </header>

      {view === "month" ? (
        <SwipeDays stretch={false} dayKey={`m:${toKey(anchor)}`} onSwipe={move}>
          <p className="mb-2 px-1 text-center text-xs font-bold text-[#94A3B8] md:hidden">החלק ימינה לחודש הבא · שמאלה לחודש הקודם</p>
          <MonthView
            anchor={anchor}
            days={range.days}
            byDay={byDay}
            todayKey={todayKey}
            selectedKey={selectedKey}
            onSelect={setSelectedKey}
            onOpenDay={openDay}
            onOpenEvent={openEvent}
            onAdd={k => addNew(k)}
          />
        </SwipeDays>
      ) : view === "week" ? (
        <>
          {/* Phone: the same horizontal swipe as day view, one week at a time. */}
          <SwipeDays className="md:hidden" stretch={false} dayKey={`w:${toKey(anchor)}`} onSwipe={move}>
            <p className="px-1 text-center text-xs font-bold text-[#94A3B8]">החלק ימינה לשבוע הבא · שמאלה לשבוע הקודם</p>
            <div className="mt-2 flex flex-col gap-5">
              {range.days.map(d => (
                <DayList
                  key={toKey(d)}
                  day={d}
                  events={byDay.get(toKey(d)) ?? []}
                  now={now}
                  todayKey={todayKey}
                  showHeader
                  onOpenDay={openDay}
                  onOpenEvent={openEvent}
                  onAdd={k => addNew(k)}
                />
              ))}
            </div>
          </SwipeDays>
          <div className="hidden md:block">
            <SwipeDays stretch={false} dayKey={`w:${toKey(anchor)}`} onSwipe={move}>
              <TimeGrid
                days={range.days}
                byDay={byDay}
                now={now}
                todayKey={todayKey}
                wide={false}
                onOpenDay={openDay}
                onOpenEvent={openEvent}
                onSlot={(k, t) => addNew(k, t)}
              />
            </SwipeDays>
          </div>
        </>
      ) : (
        <>
          {/* Phone: full readable lists, nothing clipped. Day view swipes day by day. */}
          <SwipeDays className="md:hidden" dayKey={toKey(anchor)} onSwipe={move}>
            <DayList
              key={toKey(anchor)}
              day={anchor}
              events={byDay.get(toKey(anchor)) ?? []}
              now={now}
              todayKey={todayKey}
              showHeader
              big
              onOpenDay={openDay}
              onOpenEvent={openEvent}
              onAdd={k => addNew(k)}
            />
          </SwipeDays>
          {/* Tablet / desktop: time grid */}
          <div className="hidden md:block">
            <TimeGrid
              days={range.days}
              byDay={byDay}
              now={now}
              todayKey={todayKey}
              wide
              onOpenDay={openDay}
              onOpenEvent={openEvent}
              onSlot={(k, t) => addNew(k, t)}
            />
          </div>
        </>
      )}

      {/* Legend */}
      <div className="flex flex-wrap gap-x-4 gap-y-2 px-1">
        {CALENDAR_CATEGORIES.map(c => (
          <span key={c.key} className="flex items-center gap-1.5 text-xs font-bold text-[#475569]">
            <span className="h-2.5 w-2.5 rounded-full" style={{ background: c.color, boxShadow: `0 0 8px ${c.color}` }} />
            {c.label}
          </span>
        ))}
      </div>


      <ScubaEventSheet event={scubaDetail} onClose={() => setScubaDetail(null)} />
      <EventSheet draft={draft} saving={saving} onClose={() => setDraft(null)} onSave={save} onDelete={remove} />
    </div>
  );
}

/* ---------------- Month ---------------- */

function MonthView({
  anchor, days, byDay, todayKey, selectedKey, onSelect, onOpenDay, onOpenEvent, onAdd,
}: {
  anchor: Date;
  days: Date[];
  byDay: Map<string, CalendarEventDto[]>;
  todayKey: string;
  selectedKey: string;
  onSelect: (k: string) => void;
  onOpenDay: (k: string) => void;
  onOpenEvent: (e: CalendarEventDto) => void;
  onAdd: (k: string) => void;
}) {
  const selectedEvents = byDay.get(selectedKey) ?? [];
  const sel = fromKey(selectedKey);
  return (
    <>
      <section className="overflow-hidden rounded-[1.5rem] bg-white shadow-[0_8px_30px_rgba(15,23,42,0.08)] ring-1 ring-[#E2E8F0]">
        <div className="grid grid-cols-7 border-b border-[#EEF2F7] bg-[#F8FAFF]">
          {HE_WEEKDAYS_SHORT.map((w, i) => (
            <div key={w} className={cn("py-2.5 text-center text-xs font-extrabold", i === 6 ? "text-[#2979FF]" : "text-[#64748B]")}>
              {w}
            </div>
          ))}
        </div>
        <div className="grid grid-cols-7">
          {days.map(day => {
            const k = toKey(day);
            const list = byDay.get(k) ?? [];
            const inMonth = isSameMonth(day, anchor);
            const isToday = k === todayKey;
            const isSel = k === selectedKey;
            return (
              <button
                key={k}
                onClick={() => (isSel ? onOpenDay(k) : onSelect(k))}
                onDoubleClick={() => onOpenDay(k)}
                className={cn(
                  "relative flex min-h-[4.5rem] flex-col items-stretch gap-1 border-b border-l border-[#EEF2F7] p-1 text-right transition md:min-h-[7.5rem] md:p-1.5",
                  !inMonth && "bg-[#FAFBFD]",
                  isSel && "bg-[#EEF4FF]",
                )}
              >
                <span className="flex justify-center md:justify-start">
                  <span
                    className={cn(
                      "flex h-7 w-7 items-center justify-center rounded-full text-sm font-extrabold tabular-nums",
                      isToday ? "rgb-bg text-white shadow-[0_0_12px_rgba(255,23,68,0.45)]" : inMonth ? "text-[#0F172A]" : "text-[#CBD5E1]",
                      isSel && !isToday && "ring-2 ring-[#2979FF]",
                    )}
                  >
                    {day.getDate()}
                  </span>
                </span>
                {/* mobile: one colored count per activity type */}
                <span className="flex flex-col items-stretch gap-[3px] md:hidden">
                  {typeCounts(list).map(t => (
                    <span
                      key={t.color}
                      className="flex h-[14px] items-center justify-center rounded-full text-[10px] font-black leading-none tabular-nums text-white"
                      style={{ background: t.color, boxShadow: `0 0 6px ${t.color}88` }}
                    >
                      {t.count}
                    </span>
                  ))}
                </span>
                {/* desktop: chips */}
                <span className="hidden flex-col gap-1 md:flex">
                  {list.slice(0, 3).map(e => (
                    <span
                      key={e.id}
                      role="button"
                      onClick={ev => {
                        ev.stopPropagation();
                        onOpenEvent(e);
                      }}
                      className="truncate rounded-md px-1.5 py-0.5 text-[11px] font-bold text-[#0F172A]"
                      style={{ background: `${eventColor(e)}22`, borderRight: `3px solid ${eventColor(e)}` }}
                    >
                      {isScuba(e) && <ScubaMark className="ml-0.5 text-[#475569]" />}
                      {e.startTime && <span className="tabular-nums text-[#475569]">{e.startTime} </span>}
                      {e.title}
                      {isScuba(e) && e.participants ? <span className="text-[#475569]"> · {e.participants}</span> : null}
                    </span>
                  ))}
                  {list.length > 3 && <span className="px-1 text-[11px] font-bold text-[#64748B]">+{list.length - 3} נוספים</span>}
                </span>
              </button>
            );
          })}
        </div>
      </section>

      {/* Agenda for selected day */}
      <section className="flex flex-col gap-2.5">
        <div className="flex items-center justify-between px-1">
          <h2 className="flex items-center gap-2 text-lg font-extrabold text-[#0F172A]">
            <span>יום {HE_WEEKDAYS_LONG[sel.getDay()]}, {sel.getDate()}/{sel.getMonth() + 1}</span>
            {selectedEvents.length > 0 && (
              <span className="rounded-full bg-[#0F172A] px-2 py-0.5 align-middle text-xs font-extrabold text-white">
                {selectedEvents.length}
              </span>
            )}
          </h2>
          <button onClick={() => onOpenDay(selectedKey)} className="text-sm font-bold text-[#2979FF]">
            לתצוגת יום
          </button>
        </div>
        {selectedEvents.length === 0 ? (
          <button
            onClick={() => onAdd(selectedKey)}
            className="rounded-2xl border-2 border-dashed border-[#CBD5E1] bg-white/60 px-4 py-6 text-center text-sm font-bold text-[#64748B]"
          >
            אין פעילויות ביום הזה. הקש כדי להוסיף
          </button>
        ) : (
          selectedEvents.map(e => <AgendaCard key={e.id} e={e} onClick={() => onOpenEvent(e)} />)
        )}
      </section>
    </>
  );
}

function typeCounts(list: CalendarEventDto[]): Array<{ color: string; count: number }> {
  const order: string[] = CALENDAR_CATEGORIES.map(c => c.color);
  const rank = (c: string) => (order.indexOf(c) < 0 ? 99 : order.indexOf(c));
  const m = new Map<string, number>();
  for (const e of list) m.set(eventColor(e), (m.get(eventColor(e)) || 0) + 1);
  return Array.from(m.entries())
    .map(([color, count]) => ({ color, count }))
    .sort((a, b) => rank(a.color) - rank(b.color));
}

function AgendaCard({ e, onClick }: { e: CalendarEventDto; onClick: () => void }) {
  const c = eventColor(e);
  const cat = CALENDAR_CATEGORIES.find(x => x.key === e.category);
  const [showNames, setShowNames] = useState(false);
  const names = e.names ?? [];
  return (
    <div
      role="button"
      tabIndex={0}
      onClick={onClick}
      onKeyDown={ev => (ev.key === "Enter" || ev.key === " ") && onClick()}
      className="flex cursor-pointer items-stretch gap-3 rounded-2xl bg-white p-3 text-right shadow-[0_4px_18px_rgba(15,23,42,0.06)] ring-1 ring-[#E2E8F0] transition active:scale-[0.99]"
      style={{ background: `linear-gradient(270deg, ${c}14, #ffffff 55%)` }}
    >
      <span className="flex w-[3.25rem] shrink-0 flex-col items-center justify-start gap-1 border-l border-[#EEF2F7] pl-2.5">
        <span className="text-base font-black leading-none tabular-nums text-[#0F172A]">{e.startTime ?? "כל"}</span>
        <span className="text-[11px] font-bold leading-none tabular-nums text-[#94A3B8]">{e.startTime ? e.endTime ?? "" : "היום"}</span>
        <span className="mt-1 h-full min-h-[1.5rem] w-1.5 rounded-full" style={{ background: c, boxShadow: `0 0 10px ${c}` }} />
      </span>
      <span className="flex min-w-0 flex-1 flex-col gap-1.5">
        <span className="flex flex-wrap items-center gap-1.5">
          <span className="break-words text-[1.05rem] font-extrabold leading-snug text-[#0F172A]">{e.title}</span>
          {isScuba(e) && (
            <span className="flex shrink-0 items-center gap-1 rounded-full bg-[#070B1A] px-2 py-0.5 text-[10px] font-extrabold text-white">
              <ScubaMark />
              SCUBACLOUD
            </span>
          )}
        </span>
        <span className="flex flex-wrap items-center gap-1.5 text-[13px] font-bold text-[#334155]">
          {cat && (
            <span className="rounded-full px-2 py-0.5 text-xs font-extrabold" style={{ background: `${cat.color}26`, color: "#0F172A" }}>
              {cat.label}
            </span>
          )}
          {e.participants != null && (
            <span className="flex items-center gap-1 rounded-full bg-[#F1F5F9] px-2 py-0.5"><Users className="h-3.5 w-3.5" />{e.participants} משתתפים</span>
          )}
        </span>
        {e.instructors && e.instructors.length > 0 && (
          <span className="flex items-start gap-1 text-[13px] font-semibold leading-snug text-[#475569]">
            <UserRound className="mt-0.5 h-3.5 w-3.5 shrink-0" />
            <span className="break-words">{e.instructors.join(" · ")}</span>
          </span>
        )}
        {e.notes && <span className="whitespace-pre-wrap break-words text-sm text-[#64748B]">{e.notes}</span>}
        {names.length > 0 && (
          <span className="flex flex-col gap-1.5">
            <button
              type="button"
              onClick={ev => {
                ev.stopPropagation();
                setShowNames(v => !v);
              }}
              className="self-start text-[13px] font-extrabold text-[#2979FF]"
            >
              {showNames ? "הסתר שמות" : `הצג שמות (${names.length})`}
            </button>
            {showNames && (
              <span className="flex flex-wrap gap-1">
                {names.map(n => (
                  <span key={n} className="rounded-full bg-[#F1F5F9] px-2 py-0.5 text-xs font-semibold text-[#0F172A]">{n}</span>
                ))}
              </span>
            )}
          </span>
        )}
      </span>
    </div>
  );
}

/**
 * Horizontal swipe between periods. Same direction as day view, on every
 * screen: finger moving right = next period, left = previous period.
 * Mostly-vertical gestures are ignored so the page still scrolls
 * (touch-action: pan-y). The content follows the finger, slides out, and the
 * new period slides in from the other side.
 */
function SwipeDays({
  children, dayKey, onSwipe, className, stretch = true,
}: {
  children: React.ReactNode;
  dayKey: string;
  onSwipe: (dir: 1 | -1) => void;
  className?: string;
  /** Day view fills the phone screen. Week and month are already as tall as their content. */
  stretch?: boolean;
}) {
  const [dx, setDx] = useState(0);
  const [anim, setAnim] = useState(false);
  const dxRef = useRef(0);
  const g = useRef<{ x: number; y: number; t: number; lock: "h" | "v" | null } | null>(null);
  const pending = useRef<number | null>(null);
  const busy = useRef(false);
  const suppressClick = useRef(false);
  const fill = stretch ? "min-h-[calc(100dvh-22rem)]" : "";

  const setOff = (v: number) => {
    dxRef.current = v;
    setDx(v);
  };

  useEffect(() => {
    // After the period changed: enter from the opposite side, then settle at 0.
    if (pending.current === null) return;
    const from = pending.current;
    pending.current = null;
    setAnim(false);
    setOff(from);
    const id = requestAnimationFrame(() =>
      requestAnimationFrame(() => {
        setAnim(true);
        setOff(0);
        setTimeout(() => (busy.current = false), 200);
      }),
    );
    return () => cancelAnimationFrame(id);
  }, [dayKey]);

  const width = () => (typeof window !== "undefined" ? window.innerWidth : 400);

  const onStart = (e: React.TouchEvent) => {
    if (busy.current || e.touches.length !== 1) return;
    const t = e.touches[0];
    g.current = { x: t.clientX, y: t.clientY, t: Date.now(), lock: null };
    setAnim(false);
  };
  const onMove = (e: React.TouchEvent) => {
    const s = g.current;
    if (!s) return;
    const t = e.touches[0];
    const mx = t.clientX - s.x;
    const my = t.clientY - s.y;
    if (!s.lock && (Math.abs(mx) > 10 || Math.abs(my) > 10)) s.lock = Math.abs(mx) > Math.abs(my) * 1.3 ? "h" : "v";
    if (s.lock === "h") setOff(mx);
  };
  const onEnd = () => {
    const s = g.current;
    g.current = null;
    const mx = dxRef.current;
    if (!s || s.lock !== "h") return;
    const v = Math.abs(mx) / Math.max(1, Date.now() - s.t);
    if (Math.abs(mx) > 70 || (Math.abs(mx) > 30 && v > 0.45)) {
      const right = mx > 0;
      const w = width();
      busy.current = true;
      // A swipe that ends on a day cell must not also select or open it.
      suppressClick.current = true;
      window.setTimeout(() => (suppressClick.current = false), 450);
      setAnim(true);
      setOff(right ? w : -w);
      setTimeout(() => {
        pending.current = right ? -w * 0.6 : w * 0.6;
        onSwipe(right ? 1 : -1);
      }, 170);
    } else {
      setAnim(true);
      setOff(0);
    }
  };
  const onClickCapture = (e: React.MouseEvent) => {
    if (!suppressClick.current) return;
    suppressClick.current = false;
    e.preventDefault();
    e.stopPropagation();
  };

  return (
    <div className={cn(fill, "overflow-x-clip", className)}>
      <div
        data-testid="swipe-days"
        onTouchStart={onStart}
        onTouchMove={onMove}
        onTouchEnd={onEnd}
        onTouchCancel={onEnd}
        onClickCapture={onClickCapture}
        className={fill}
        style={{
          transform: `translate3d(${dx}px,0,0)`,
          opacity: 1 - Math.min(0.5, Math.abs(dx) / (width() * 1.6)),
          transition: anim ? "transform 180ms cubic-bezier(.2,.8,.2,1), opacity 180ms" : "none",
          touchAction: "pan-y",
          willChange: "transform",
        }}
      >
        {children}
      </div>
    </div>
  );
}

/** Header control: pick any date and jump the current day, week, or month to it. */
function DateJump({ value, todayKey, onPick }: { value: string; todayKey: string; onPick: (key: string) => void }) {
  const [open, setOpen] = useState(false);
  const [cursor, setCursor] = useState(() => startOfMonth(fromKey(value)));
  const [box, setBox] = useState<{ top: number; left: number; width: number } | null>(null);
  const btnRef = useRef<HTMLButtonElement>(null);
  const panelRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (open) setCursor(startOfMonth(fromKey(value)));
  }, [open, value]);

  useLayoutEffect(() => {
    if (!open) return;
    const place = () => {
      const btn = btnRef.current;
      if (!btn) return;
      const r = btn.getBoundingClientRect();
      const pad = 8;
      // Tablets keep a fixed rail on the physical right. Phones use the bottom footer.
      const rail = window.innerWidth >= 768 && window.innerWidth < 1024 ? 88 : 0;
      const width = Math.min(320, window.innerWidth - rail - pad * 2);
      let left = r.right - width;
      left = Math.max(pad, Math.min(left, window.innerWidth - rail - pad - width));
      const est = 420;
      let top = r.bottom + 8;
      if (top + est > window.innerHeight - pad) top = Math.max(pad, r.top - est - 8);
      setBox({ top, left, width });
    };
    place();
    window.addEventListener("resize", place);
    window.addEventListener("scroll", place, true);
    return () => {
      window.removeEventListener("resize", place);
      window.removeEventListener("scroll", place, true);
    };
  }, [open]);

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") setOpen(false);
    };
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, [open]);

  const pick = (key: string) => {
    onPick(key);
    setOpen(false);
  };
  const y0 = new Date().getFullYear();
  const years = Array.from(new Set([cursor.getFullYear(), ...Array.from({ length: 21 }, (_, i) => y0 - 10 + i)])).sort((a, b) => a - b);
  const gridStart = startOfWeek(startOfMonth(cursor), { weekStartsOn: 0 });
  const cells = Array.from({ length: 42 }, (_, i) => addDays(gridStart, i));
  const selectCls = "h-9 min-w-0 flex-1 rounded-full bg-[#F1F5F9] px-2 text-sm font-extrabold text-[#0F172A] outline-none ring-1 ring-[#E2E8F0]";

  return (
    <>
      <button
        ref={btnRef}
        type="button"
        onClick={() => setOpen(o => !o)}
        aria-label="בחירת תאריך"
        aria-expanded={open}
        aria-haspopup="dialog"
        data-testid="calendar-date-picker"
        className={cn(
          "flex h-9 w-9 items-center justify-center rounded-full ring-1 ring-white/15 hover:bg-white/20",
          open ? "bg-white text-[#070B1A]" : "bg-white/10",
        )}
      >
        <CalendarDays className="h-5 w-5" />
      </button>
      {open && box && typeof document !== "undefined" && createPortal(
        <>
          <div className="fixed inset-0 z-[80] bg-[#070B1A]/35" onMouseDown={() => setOpen(false)} onTouchStart={() => setOpen(false)} />
          <div
            ref={panelRef}
            role="dialog"
            aria-label="בחירת תאריך"
            data-testid="calendar-date-panel"
            dir="rtl"
            className="fixed z-[81] max-h-[calc(100dvh-1rem)] overflow-y-auto rounded-2xl bg-white p-3 font-heebo text-[#0F172A] shadow-[0_16px_50px_rgba(15,23,42,0.28)] ring-1 ring-[#E2E8F0]"
            style={{ top: box.top, left: box.left, width: box.width }}
            onMouseDown={e => e.stopPropagation()}
            onTouchStart={e => e.stopPropagation()}
          >
            <div className="mb-2 text-center text-sm font-black">בחירת תאריך</div>
            <div className="flex items-center gap-1.5">
              <button type="button" aria-label="חודש קודם" onClick={() => setCursor(c => addMonths(c, -1))} className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-[#F1F5F9] text-[#0F172A]">
                <ChevronRight className="h-4 w-4" />
              </button>
              <select aria-label="חודש" value={cursor.getMonth()} onChange={e => setCursor(new Date(cursor.getFullYear(), Number(e.target.value), 1))} className={selectCls}>
                {HE_MONTHS.map((m, i) => <option key={m} value={i}>{m}</option>)}
              </select>
              <select aria-label="שנה" value={cursor.getFullYear()} onChange={e => setCursor(new Date(Number(e.target.value), cursor.getMonth(), 1))} className={cn(selectCls, "max-w-[5.5rem] flex-none")}>
                {years.map(y => <option key={y} value={y}>{y}</option>)}
              </select>
              <button type="button" aria-label="חודש הבא" onClick={() => setCursor(c => addMonths(c, 1))} className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-[#F1F5F9] text-[#0F172A]">
                <ChevronLeft className="h-4 w-4" />
              </button>
            </div>
            <div className="mt-2 grid grid-cols-7 text-center text-[11px] font-extrabold text-[#64748B]">
              {HE_WEEKDAYS_SHORT.map(w => <span key={w} className="py-1">{w}</span>)}
            </div>
            <div className="grid grid-cols-7">
              {cells.map(d => {
                const k = toKey(d);
                const inMonth = isSameMonth(d, cursor);
                const isSel = k === value;
                const isToday = k === todayKey;
                return (
                  <button
                    key={k}
                    type="button"
                    onClick={() => pick(k)}
                    aria-label={`${d.getDate()} ב${HE_MONTHS[d.getMonth()]} ${d.getFullYear()}`}
                    aria-pressed={isSel}
                    data-testid={`calendar-pick-${k}`}
                    className="flex items-center justify-center py-0.5"
                  >
                    <span
                      className={cn(
                        "flex h-9 w-9 items-center justify-center rounded-full text-sm font-extrabold tabular-nums",
                        isSel && "rgb-bg text-white shadow-[0_0_12px_rgba(255,23,68,0.4)]",
                        !isSel && isToday && "text-[#0F172A] ring-2 ring-[#2979FF]",
                        !isSel && !isToday && inMonth && "text-[#0F172A] hover:bg-[#F1F5F9]",
                        !isSel && !inMonth && "text-[#CBD5E1]",
                      )}
                    >
                      {d.getDate()}
                    </span>
                  </button>
                );
              })}
            </div>
            <button
              type="button"
              onClick={() => pick(todayKey)}
              data-testid="calendar-date-today"
              className="mt-2 h-10 w-full rounded-full bg-[#070B1A] text-sm font-extrabold text-white"
            >
              היום
            </button>
          </div>
        </>,
        document.body,
      )}
    </>
  );
}

/** Phone day list: every event as a full card, ordered by time, with a "now" marker for today. */
function DayList({
  day, events, now, todayKey, showHeader, big = false, onOpenDay, onOpenEvent, onAdd,
}: {
  day: Date;
  events: CalendarEventDto[];
  now: Date;
  todayKey: string;
  showHeader: boolean;
  big?: boolean;
  onOpenDay: (k: string) => void;
  onOpenEvent: (e: CalendarEventDto) => void;
  onAdd: (k: string) => void;
}) {
  const k = toKey(day);
  const isToday = k === todayKey;
  const ref = useRef<HTMLElement>(null);
  const sorted = useMemo(
    () => events.slice().sort((a, b) => (a.startTime ?? "").localeCompare(b.startTime ?? "") || a.title.localeCompare(b.title, "he")),
    [events],
  );
  const nowStr = `${String(now.getHours()).padStart(2, "0")}:${String(now.getMinutes()).padStart(2, "0")}`;
  const nowIndex = isToday ? sorted.findIndex(e => e.startTime && e.startTime > nowStr) : -1;
  const nowAt = isToday ? (nowIndex === -1 ? sorted.length : nowIndex) : -1;

  useEffect(() => {
    if (!ref.current) return;
    if (big) {
      // New day after a swipe: start from its top if the old day was scrolled down.
      if (ref.current.getBoundingClientRect().top < 0) ref.current.scrollIntoView({ block: "start", behavior: "auto" });
    } else if (isToday && showHeader) ref.current.scrollIntoView({ block: "start", behavior: "auto" });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isToday, showHeader]);

  const NowLine = () => (
    <div className="flex items-center gap-2 py-0.5" aria-label="עכשיו">
      <span className="rounded-full bg-[#FF1744] px-2 py-0.5 text-[11px] font-black tabular-nums text-white shadow-[0_0_10px_#FF1744]">{nowStr}</span>
      <span className="rgb-bar h-[3px] flex-1 rounded-full shadow-[0_0_8px_rgba(255,23,68,0.6)]" />
    </div>
  );

  return (
    <section ref={ref} className="flex scroll-mt-4 flex-col gap-2.5">
      {showHeader && big && (
        <div className="rgb-ring rounded-[1.4rem]">
          <div className="flex items-center gap-3 rounded-[1.4rem] bg-white px-3 py-3">
            <span
              className={cn(
                "flex h-14 w-14 shrink-0 flex-col items-center justify-center rounded-2xl leading-none",
                isToday ? "rgb-bg text-white shadow-[0_0_16px_rgba(255,23,68,0.45)]" : "bg-[#070B1A] text-white",
              )}
            >
              <span className="text-2xl font-black tabular-nums">{day.getDate()}</span>
              <span className="mt-0.5 text-[10px] font-bold opacity-90">{HE_MONTHS[day.getMonth()]}</span>
            </span>
            <span className="flex min-w-0 flex-col gap-0.5">
              <span className="flex items-center gap-1.5 text-lg font-black text-[#0F172A]">
                {isToday && <span className="rgb-bg rounded-full px-2 py-0.5 text-[11px] font-black text-white">היום</span>}
                יום {HE_WEEKDAYS_LONG[day.getDay()]}
              </span>
              <span className="text-sm font-bold text-[#475569]">
                {day.getDate()} ב{HE_MONTHS[day.getMonth()]} {day.getFullYear()} · {sorted.length ? `${sorted.length} פעילויות` : "אין פעילויות"}
              </span>
            </span>
            <span className="mr-auto flex flex-wrap justify-end gap-1">
              {typeCounts(sorted).map(t => (
                <span key={t.color} className="flex h-6 min-w-[1.5rem] items-center justify-center rounded-full px-1.5 text-xs font-black text-white" style={{ background: t.color, boxShadow: `0 0 8px ${t.color}88` }}>
                  {t.count}
                </span>
              ))}
            </span>
          </div>
        </div>
      )}
      {showHeader && big && (
        <p className="flex items-center justify-center gap-1.5 text-xs font-bold text-[#94A3B8]">
          החלק ימינה ליום הבא · שמאלה ליום הקודם
        </p>
      )}
      {showHeader && !big && (
        <button onClick={() => onOpenDay(k)} className="flex items-center gap-2.5 px-1 text-right">
          <span
            className={cn(
              "flex h-10 w-10 shrink-0 items-center justify-center rounded-2xl text-lg font-black tabular-nums",
              isToday ? "rgb-bg text-white shadow-[0_0_14px_rgba(255,23,68,0.45)]" : "bg-white text-[#0F172A] ring-1 ring-[#E2E8F0]",
            )}
          >
            {day.getDate()}
          </span>
          <span className="flex flex-col">
            <span className="text-base font-extrabold text-[#0F172A]">
              {isToday ? "היום, " : ""}יום {HE_WEEKDAYS_LONG[day.getDay()]}
            </span>
            <span className="text-xs font-bold text-[#64748B]">
              {day.getDate()}/{day.getMonth() + 1} · {sorted.length ? `${sorted.length} פעילויות` : "אין פעילויות"}
            </span>
          </span>
          <span className="mr-auto flex gap-1">
            {typeCounts(sorted).map(t => (
              <span key={t.color} className="flex h-5 min-w-[1.25rem] items-center justify-center rounded-full px-1.5 text-[11px] font-black text-white" style={{ background: t.color }}>
                {t.count}
              </span>
            ))}
          </span>
        </button>
      )}
      {sorted.length === 0 ? (
        <>
          {isToday && <NowLine />}
          <button
            onClick={() => onAdd(k)}
            className={cn(
              "rounded-2xl border-2 border-dashed border-[#CBD5E1] bg-white/60 px-4 text-center text-sm font-bold text-[#94A3B8]",
              showHeader ? "py-3" : "py-6",
            )}
          >
            + הוספת פעילות
          </button>
        </>
      ) : (
        sorted.map((e, i) => (
          <React.Fragment key={e.id}>
            {i === nowAt && <NowLine />}
            <AgendaCard e={e} onClick={() => onOpenEvent(e)} />
          </React.Fragment>
        ))
      )}
      {sorted.length > 0 && nowAt === sorted.length && <NowLine />}
    </section>
  );
}

/* ---------------- Day / Week ---------------- */

function TimeGrid({
  days, byDay, now, todayKey, wide, onOpenDay, onOpenEvent, onSlot,
}: {
  days: Date[];
  byDay: Map<string, CalendarEventDto[]>;
  now: Date;
  todayKey: string;
  wide: boolean;
  onOpenDay: (k: string) => void;
  onOpenEvent: (e: CalendarEventDto) => void;
  onSlot: (k: string, time: string) => void;
}) {
  const scrollRef = useRef<HTMLDivElement>(null);
  const nowMin = now.getHours() * 60 + now.getMinutes();
  const showsToday = days.some(d => toKey(d) === todayKey);

  useEffect(() => {
    const el = scrollRef.current;
    if (!el) return;
    const target = showsToday ? Math.max(0, nowMin - 90) : 7 * 60;
    el.scrollTop = (target / 60) * HOUR_PX;
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [days.length, days[0] && toKey(days[0])]);

  const allDay = days.map(d => (byDay.get(toKey(d)) ?? []).filter(e => !e.startTime));
  const hasAllDay = allDay.some(l => l.length > 0);

  return (
    <section className="overflow-hidden rounded-[1.5rem] bg-white shadow-[0_8px_30px_rgba(15,23,42,0.08)] ring-1 ring-[#E2E8F0]">
      {/* day headers */}
      <div className="flex border-b border-[#EEF2F7] bg-[#F8FAFF]">
        <div className="w-11 shrink-0 md:w-14" />
        {days.map(d => {
          const k = toKey(d);
          const isToday = k === todayKey;
          return (
            <button key={k} onClick={() => onOpenDay(k)} className="flex flex-1 flex-col items-center gap-0.5 py-2">
              <span className="text-[11px] font-extrabold text-[#64748B]">{wide ? HE_WEEKDAYS_LONG[d.getDay()] : HE_WEEKDAYS_SHORT[d.getDay()]}</span>
              <span className={cn("flex h-8 w-8 items-center justify-center rounded-full text-sm font-black tabular-nums", isToday ? "rgb-bg text-white" : "text-[#0F172A]")}>
                {d.getDate()}
              </span>
            </button>
          );
        })}
      </div>

      {hasAllDay && (
        <div className="flex border-b border-[#EEF2F7]">
          <div className="flex w-11 shrink-0 items-center justify-center text-[10px] font-bold text-[#94A3B8] md:w-14">כל היום</div>
          {allDay.map((list, i) => (
            <div key={i} className="flex min-w-0 flex-1 flex-col gap-1 border-r border-[#EEF2F7] p-1">
              {list.map(e => (
                <button
                  key={e.id}
                  onClick={() => onOpenEvent(e)}
                  className="truncate rounded-md px-1.5 py-1 text-right text-[11px] font-bold text-white"
                  style={{ background: eventColor(e) }}
                >
                  {isScuba(e) && <ScubaMark className="ml-0.5" />}
                  {e.title}
                </button>
              ))}
            </div>
          ))}
        </div>
      )}

      <div ref={scrollRef} className="relative max-h-[62vh] overflow-y-auto">
        <div className="relative flex" style={{ height: 24 * HOUR_PX }}>
          {/* hours column */}
          <div className="relative w-11 shrink-0 md:w-14">
            {Array.from({ length: 24 }, (_, h) => (
              <span key={h} className="absolute right-1.5 -translate-y-1/2 text-[10px] font-bold tabular-nums text-[#94A3B8] md:text-xs" style={{ top: h * HOUR_PX }}>
                {h === 0 ? "" : `${String(h).padStart(2, "0")}:00`}
              </span>
            ))}
          </div>
          {days.map(d => {
            const k = toKey(d);
            const placed = layoutDay(byDay.get(k) ?? []);
            const isToday = k === todayKey;
            return (
              <div key={k} className={cn("relative min-w-0 flex-1 border-r border-[#EEF2F7]", isToday && "bg-[#F5F8FF]")}>
                {Array.from({ length: 24 }, (_, h) => (
                  <button
                    key={h}
                    aria-label={`הוספה ב-${h}:00`}
                    onClick={() => onSlot(k, `${String(h).padStart(2, "0")}:00`)}
                    className="absolute inset-x-0 border-t border-[#EEF2F7] hover:bg-[#2979FF]/5"
                    style={{ top: h * HOUR_PX, height: HOUR_PX }}
                  />
                ))}
                {placed.map(p => {
                  const c = eventColor(p.event);
                  const top = (p.start / 60) * HOUR_PX;
                  const height = Math.max(22, ((p.end - p.start) / 60) * HOUR_PX - 2);
                  const width = 100 / p.lanes;
                  return (
                    <button
                      key={p.event.id}
                      onClick={() => onOpenEvent(p.event)}
                      className={cn("absolute z-10 overflow-hidden rounded-lg py-1 text-right text-[#0F172A] transition hover:z-20 hover:brightness-95", wide ? "px-2" : "px-1")}
                      style={{
                        top,
                        height,
                        right: `calc(${p.lane * width}% + 2px)`,
                        width: `calc(${width}% - 4px)`,
                        background: `linear-gradient(160deg, ${c}38, ${c}1c)`,
                        borderRight: `4px solid ${c}`,
                        boxShadow: `0 2px 10px ${c}33`,
                      }}
                    >
                      <span
                        className={cn(
                          "block font-extrabold leading-tight md:text-xs",
                          wide || p.lanes === 1 ? "text-[11px]" : "text-[10px]",
                          wide ? "truncate" : "line-clamp-3 break-words md:line-clamp-2",
                        )}
                      >
                        {isScuba(p.event) && <ScubaMark className="ml-0.5" />}
                        {p.event.title}
                      </span>
                      {(wide ? height > 34 : height > 64 && p.lanes === 1) && (
                        <span className="block truncate text-[10px] font-semibold tabular-nums text-[#475569] md:text-[11px]">
                          {timeLabel(p.event)}
                          {wide && p.event.participants != null ? ` · ${p.event.participants} משתתפים` : ""}
                          {wide && p.event.instructors?.length ? ` · ${p.event.instructors.join(", ")}` : ""}
                        </span>
                      )}
                      {wide && height > 70 && p.event.notes && (
                        <span className="mt-0.5 line-clamp-2 block text-[11px] text-[#64748B]">{p.event.notes}</span>
                      )}
                    </button>
                  );
                })}
                {isToday && (
                  <div className="pointer-events-none absolute inset-x-0 z-30" style={{ top: (nowMin / 60) * HOUR_PX }}>
                    <div className="rgb-bar h-[3px] w-full shadow-[0_0_10px_rgba(255,23,68,0.7)]" />
                    <span className="absolute -right-1.5 -top-[5px] h-3 w-3 rounded-full bg-[#FF1744] shadow-[0_0_10px_#FF1744]" />
                  </div>
                )}
              </div>
            );
          })}
        </div>
      </div>
    </section>
  );
}
