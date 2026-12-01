"use client";

import React, { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { addDays, addMonths, addWeeks, isSameMonth } from "date-fns";
import { ChevronRight, ChevronLeft, Plus, Users, Clock, Cloud, RefreshCw, UserRound } from "lucide-react";
import { toast } from "react-toastify";
import { cn } from "@/lib/utils";
import { CALENDAR_CATEGORIES } from "@/lib/utils/calendarEvent";
import EventSheet, { EventDraft, draftFromEvent, newDraft } from "./eventSheet";
import ScubaEventSheet from "./scubaEventSheet";
import {
  CalendarEventDto,
  CalendarView,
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

  useEffect(() => {
    try {
      if (localStorage.getItem(SCUBA_PREF_KEY) === "0") setShowScuba(false);
    } catch {}
  }, []);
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

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const res = await fetch(`/api/calendar-events?from=${fromKeyStr}&to=${toKeyStr}`, { cache: "no-store" });
      if (!res.ok) throw new Error(String(res.status));
      const json = await res.json();
      setEvents(json.events ?? []);
    } catch {
      toast.error("לא הצלחתי לטעון את היומן");
    } finally {
      setLoading(false);
    }
  }, [fromKeyStr, toKeyStr]);

  useEffect(() => {
    load();
  }, [load]);

  const chunks = useMemo(() => chunkRange(range.from, range.to, 7), [range]);

  const loadScuba = useCallback(
    async (force = false) => {
      const run = ++scubaRun.current;
      const todo = chunks.filter(c => force || !scubaChunks[`${c.from}|${c.to}`]);
      if (!todo.length) return;
      setScubaLoading(true);
      setScubaError(false);
      // Today's week first, so the part he looks at fills in first.
      const tk = toKey(new Date());
      todo.sort((a, b) => Number(!(a.from <= tk && tk <= a.to)) - Number(!(b.from <= tk && tk <= b.to)));
      for (const c of todo) {
        try {
          const res = await fetch(`/api/calendar-events/scubacloud?from=${c.from}&to=${c.to}`, { cache: "no-store" });
          if (!res.ok) throw new Error(String(res.status));
          const json = await res.json();
          if (run !== scubaRun.current) return;
          setScubaConfigured(json.configured !== false);
          const list: CalendarEventDto[] = (json.events ?? []).map((e: ScubaApiEvent) => fromScuba(e));
          setScubaChunks(prev => ({ ...prev, [`${c.from}|${c.to}`]: list }));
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
    if (showScuba) loadScuba();
    else {
      scubaRun.current++;
      setScubaLoading(false);
    }
  }, [loadScuba, showScuba]);

  const scubaEvents = useMemo(() => {
    if (!showScuba) return [];
    const seen = new Set<string>();
    const out: CalendarEventDto[] = [];
    for (const c of chunks) {
      for (const e of scubaChunks[`${c.from}|${c.to}`] ?? []) {
        if (seen.has(e.id) || e.date < fromKeyStr || e.date > toKeyStr) continue;
        seen.add(e.id);
        out.push(e);
      }
    }
    return out;
  }, [showScuba, chunks, scubaChunks, fromKeyStr, toKeyStr]);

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
    <div className="mx-auto flex w-full max-w-5xl flex-col gap-4 pb-28 font-heebo lg:pb-10" dir="rtl">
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
            <button
              onClick={goToday}
              className="shrink-0 rounded-full bg-white/10 px-4 py-2 text-sm font-extrabold text-white ring-1 ring-white/25 backdrop-blur transition hover:bg-white/20"
            >
              היום
            </button>
          </div>

          <div className="relative mt-4 flex items-center justify-between gap-3">
            <div className="flex rounded-full bg-white/10 p-1 ring-1 ring-white/15">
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
            <div className="flex items-center gap-1.5">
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
      ) : (
        <TimeGrid
          days={range.days}
          byDay={byDay}
          now={now}
          todayKey={todayKey}
          wide={view === "day"}
          onOpenDay={openDay}
          onOpenEvent={openEvent}
          onSlot={(k, t) => addNew(k, t)}
        />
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

      {/* FAB */}
      <button
        onClick={() => addNew()}
        aria-label="אירוע חדש"
        className="rgb-bg fixed bottom-24 left-5 z-[55] flex h-16 w-16 items-center justify-center rounded-full text-white shadow-[0_10px_30px_rgba(101,31,255,0.45)] transition active:scale-95 lg:bottom-10 lg:left-10"
      >
        <Plus className="h-8 w-8" strokeWidth={3} />
      </button>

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
                  "relative flex min-h-[4.25rem] flex-col items-stretch gap-1 border-b border-l border-[#EEF2F7] p-1 text-right transition md:min-h-[7.5rem] md:p-1.5",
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
                {/* mobile: dots */}
                <span className="flex flex-wrap justify-center gap-[3px] md:hidden">
                  {list.slice(0, 4).map(e => (
                    <span key={e.id} className="h-1.5 w-1.5 rounded-full" style={{ background: eventColor(e), boxShadow: `0 0 5px ${eventColor(e)}` }} />
                  ))}
                  {list.length > 4 && <span className="text-[9px] font-black leading-none text-[#64748B]">+</span>}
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
          <h2 className="text-lg font-extrabold text-[#0F172A]">
            יום {HE_WEEKDAYS_LONG[sel.getDay()]}, {sel.getDate()}/{sel.getMonth() + 1}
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

function AgendaCard({ e, onClick }: { e: CalendarEventDto; onClick: () => void }) {
  const c = eventColor(e);
  const cat = CALENDAR_CATEGORIES.find(x => x.key === e.category);
  return (
    <button
      onClick={onClick}
      className="flex items-stretch gap-3 overflow-hidden rounded-2xl bg-white p-3 text-right shadow-[0_4px_18px_rgba(15,23,42,0.06)] ring-1 ring-[#E2E8F0] transition active:scale-[0.99]"
    >
      <span className="w-1.5 shrink-0 rounded-full" style={{ background: c, boxShadow: `0 0 10px ${c}` }} />
      <span className="flex min-w-0 flex-1 flex-col gap-1">
        <span className="flex items-center gap-1.5 truncate text-base font-extrabold text-[#0F172A]">
          <span className="truncate">{e.title}</span>
          {isScuba(e) && (
            <span className="flex shrink-0 items-center gap-1 rounded-full bg-[#070B1A] px-2 py-0.5 text-[10px] font-extrabold text-white">
              <ScubaMark />
              SCUBACLOUD
            </span>
          )}
        </span>
        <span className="flex flex-wrap items-center gap-x-3 gap-y-1 text-sm font-semibold text-[#475569]">
          <span className="flex items-center gap-1 tabular-nums"><Clock className="h-3.5 w-3.5" />{timeLabel(e)}</span>
          {e.participants != null && (
            <span className="flex items-center gap-1"><Users className="h-3.5 w-3.5" />{e.participants} משתתפים</span>
          )}
          {e.instructors && e.instructors.length > 0 && (
            <span className="flex items-center gap-1"><UserRound className="h-3.5 w-3.5" />{e.instructors.join(", ")}</span>
          )}
          {cat && (
            <span className="rounded-full px-2 py-0.5 text-xs font-bold" style={{ background: `${cat.color}1f`, color: "#0F172A" }}>
              {cat.label}
            </span>
          )}
        </span>
        {e.notes && <span className="line-clamp-2 text-sm text-[#64748B]">{e.notes}</span>}
      </span>
    </button>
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
