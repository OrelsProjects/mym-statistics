"use client";

import React from "react";
import Link from "next/link";
import { Bell, Check, ChevronLeft, ChevronRight, CalendarDays, Pencil, Plus } from "lucide-react";
import { DIARY_TYPES, TYPE_COLOR, TYPE_LABEL, type DiaryItemDto, type DiaryType } from "@/lib/diary/types";
import { addDays, fromStr, startOfWeek } from "@/lib/diary/tz";
import DiaryDaySwipe from "./DiaryDaySwipe";

/**
 * Wide desktop layout of the tasks diary (screens ≥ 1024px). All state and actions live in DiaryClient;
 * this file only lays the same data out on a large screen. The phone layout is not touched.
 */

type View = "day" | "week" | "month";

const HERO = "linear-gradient(135deg, #1b1140 0%, #3a1780 45%, #07a0c6 100%)";
const ACCENT = "linear-gradient(135deg, #7b5cff, #2fe0a8)";
const grad = (t: DiaryType) => `linear-gradient(135deg, ${TYPE_COLOR[t].from}, ${TYPE_COLOR[t].to})`;
const WD_SHORT = ["א", "ב", "ג", "ד", "ה", "ו", "ש"];
const WD_LONG = ["ראשון", "שני", "שלישי", "רביעי", "חמישי", "שישי", "שבת"];
const MONTHS = ["ינואר", "פברואר", "מרץ", "אפריל", "מאי", "יוני", "יולי", "אוגוסט", "ספטמבר", "אוקטובר", "נובמבר", "דצמבר"];
const MONTHS_SHORT = ["ינו׳", "פבר׳", "מרץ", "אפר׳", "מאי", "יוני", "יולי", "אוג׳", "ספט׳", "אוק׳", "נוב׳", "דצמ׳"];

const dayNum = (s: string) => Number(s.slice(8, 10));
const monthIdx = (s: string) => Number(s.slice(5, 7)) - 1;
const yearOf = (s: string) => s.slice(0, 4);
const wdOf = (s: string) => fromStr(s).getUTCDay();
const humanDate = (s: string) => `יום ${WD_LONG[wdOf(s)]}, ${dayNum(s)} ב${MONTHS[monthIdx(s)]}`;
const monthStart = (s: string) => `${s.slice(0, 7)}-01`;

const Ltr = ({ children }: { children: React.ReactNode }) => <span dir="ltr" className="inline-block">{children}</span>;

/** Notes in full, with links made clickable (e.g. a Meet link). */
function Notes({ text, className = "" }: { text: string; className?: string }) {
  const parts = text.split(/(https?:\/\/[^\s]+)/g);
  return (
    <div className={`whitespace-pre-wrap break-words ${className}`} data-testid="diary-desk-notes">
      {parts.map((p, i) =>
        /^https?:\/\//.test(p) ? (
          <a key={i} href={p} target="_blank" rel="noreferrer" dir="ltr" onClick={e => e.stopPropagation()} className="inline-block max-w-full break-all underline decoration-1 underline-offset-2">{p}</a>
        ) : (
          <React.Fragment key={i}>{p}</React.Fragment>
        ),
      )}
    </div>
  );
}

function DoneBtn({ done, onClick, light }: { done: boolean; onClick: () => void; light?: boolean }) {
  return (
    <button type="button" onClick={e => { e.stopPropagation(); onClick(); }} aria-label={done ? "סימון כלא הושלם" : "סימון כהושלם"} aria-pressed={done} data-testid="diary-done"
      className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-full ${done ? "bg-[#2fe0a8] text-[#06281d]" : light ? "bg-white/25 text-transparent ring-2 ring-white/70" : "bg-white text-transparent ring-2 ring-[#CBD0E8] hover:ring-[#7b5cff]"}`}>
      <Check className="h-4 w-4" strokeWidth={3.2} />
    </button>
  );
}

function Legend() {
  return (
    <div className="flex flex-wrap gap-x-4 gap-y-1 text-xs font-bold text-[#6a7090]">
      {DIARY_TYPES.map(t => (
        <span key={t}><b className="ml-1.5 inline-block h-2 w-2 rounded-full align-middle" style={{ background: TYPE_COLOR[t].solid }} />{TYPE_LABEL[t]}</span>
      ))}
    </div>
  );
}

/** One task, wide: every detail on the row (time, type, title, notes, reminder). */
function DeskRow({ item, onOpen, onToggle }: { item: DiaryItemDto; onOpen: () => void; onToggle: () => void }) {
  const done = item.done;
  return (
    <div role="button" tabIndex={0} onClick={onOpen} onKeyDown={e => { if (e.key === "Enter") onOpen(); }} data-testid="diary-card"
      className="group flex cursor-pointer items-stretch gap-4 rounded-2xl bg-white p-4 shadow-[0_6px_18px_rgba(30,20,60,0.08)] ring-1 ring-[#E4E6F5] transition hover:shadow-[0_8px_24px_rgba(30,20,60,0.14)]">
      <div className="w-24 shrink-0 text-center">
        <div className={`text-2xl font-black tabular-nums ${done ? "text-[#9aa0bc]" : "text-[#1a1a32]"}`}>{item.time ? <Ltr>{item.time}</Ltr> : <span className="text-base">כל היום</span>}</div>
        <span className="mt-1.5 inline-block rounded-full px-2.5 py-0.5 text-[0.7rem] font-extrabold text-white" style={{ background: done ? "#b8bdd6" : grad(item.type) }}>{TYPE_LABEL[item.type]}</span>
      </div>
      <span className="w-1.5 shrink-0 rounded-full" style={{ background: grad(item.type), opacity: done ? 0.4 : 1 }} />
      <div className="min-w-0 flex-1">
        <div className={`break-words text-lg font-extrabold leading-snug ${done ? "text-[#9aa0bc] line-through decoration-2" : "text-[#1a1a32]"}`} data-testid="diary-desk-title">{item.title}</div>
        {item.notes && <Notes text={item.notes} className={`mt-1 text-sm font-semibold leading-relaxed ${done ? "text-[#9aa0bc]" : "text-[#4a5068]"}`} />}
        {item.remindDate && (
          <div className="mt-1.5 inline-flex items-center gap-1.5 rounded-full bg-[#FFF7E0] px-2.5 py-0.5 text-xs font-extrabold text-[#8a6d00]">
            <Bell className="h-3.5 w-3.5" /> תזכורת{item.remindDate !== item.date ? ` ${dayNum(item.remindDate)}/${monthIdx(item.remindDate) + 1}` : ""} <Ltr>{item.remindTime}</Ltr>
          </div>
        )}
      </div>
      <div className="flex shrink-0 items-start gap-2">
        <span aria-hidden className="flex h-8 w-8 items-center justify-center rounded-full bg-[#F5F7FF] text-[#5b4ad6] opacity-0 transition group-hover:opacity-100"><Pencil className="h-4 w-4" /></span>
        <DoneBtn done={done} onClick={onToggle} />
      </div>
    </div>
  );
}

/** A task inside a week column: same data, stacked for a narrow column, nothing clamped. */
function ColCard({ item, onOpen, onToggle }: { item: DiaryItemDto; onOpen: () => void; onToggle: () => void }) {
  const done = item.done;
  return (
    <div role="button" tabIndex={0} onClick={onOpen} onKeyDown={e => { if (e.key === "Enter") onOpen(); }} data-testid="diary-week-card"
      className={`cursor-pointer rounded-xl p-2.5 shadow-sm ${done ? "text-[#4a5068]" : "text-white"}`} style={{ background: done ? "linear-gradient(180deg,#eceef8,#dde0ee)" : grad(item.type) }}>
      <div className="flex items-center justify-between gap-2">
        <span className="text-sm font-black tabular-nums">{item.time ? <Ltr>{item.time}</Ltr> : "כל היום"}</span>
        <span className={`rounded-full px-2 py-0.5 text-[0.62rem] font-extrabold ${done ? "bg-black/10" : "bg-white/25"}`}>{TYPE_LABEL[item.type]}</span>
        <DoneBtn done={done} onClick={onToggle} light />
      </div>
      <div className={`mt-1 break-words text-sm font-extrabold leading-snug ${done ? "line-through decoration-2" : ""}`}>{item.title}</div>
      {item.notes && <Notes text={item.notes} className={`mt-1 text-xs font-semibold leading-snug ${done ? "text-[#6a7090]" : "text-white/90"}`} />}
      {item.remindDate && (
        <div className={`mt-1 flex items-center gap-1 text-[0.7rem] font-bold ${done ? "text-[#6a7090]" : "text-white/95"}`}><Bell className="h-3 w-3" /> <Ltr>{item.remindTime}</Ltr></div>
      )}
    </div>
  );
}

function MiniMonth({ sel, today, byDate, onPick, onMonth }: { sel: string; today: string; byDate: Map<string, DiaryItemDto[]>; onPick: (d: string) => void; onMonth: (dir: 1 | -1) => void }) {
  const from = startOfWeek(monthStart(sel));
  const days = Array.from({ length: 42 }, (_, i) => addDays(from, i));
  return (
    <section className="rounded-3xl bg-white p-4 shadow-[0_6px_18px_rgba(30,20,60,0.08)] ring-1 ring-[#E4E6F5]" data-testid="diary-mini-month">
      <div className="mb-2 flex items-center justify-between">
        <button type="button" onClick={() => onMonth(-1)} aria-label="חודש קודם" className="flex h-8 w-8 items-center justify-center rounded-full bg-[#F5F7FF] text-[#4a4080]"><ChevronRight className="h-4 w-4" /></button>
        <h3 className="text-base font-black text-[#1a1a32]">{MONTHS[monthIdx(sel)]} {yearOf(sel)}</h3>
        <button type="button" onClick={() => onMonth(1)} aria-label="חודש הבא" className="flex h-8 w-8 items-center justify-center rounded-full bg-[#F5F7FF] text-[#4a4080]"><ChevronLeft className="h-4 w-4" /></button>
      </div>
      <div className="grid grid-cols-7 pb-1 text-center text-[0.7rem] font-extrabold text-[#8b90b0]">{WD_SHORT.map(w => <span key={w}>{w}</span>)}</div>
      <div className="grid grid-cols-7 gap-y-0.5">
        {days.map(d => {
          const inMonth = d.slice(0, 7) === sel.slice(0, 7);
          const list = byDate.get(d) ?? [];
          const isSel = d === sel;
          return (
            <button key={d} type="button" onClick={() => onPick(d)} data-testid={`diary-mini-day-${d}`} className="flex h-11 flex-col items-center justify-center rounded-xl hover:bg-[#F5F7FF]">
              <span className={`flex h-7 w-7 items-center justify-center rounded-full text-sm font-bold ${isSel ? "font-extrabold text-white" : d === today ? "text-[#5b4ad6] ring-2 ring-[#7b5cff]/40" : inMonth ? "text-[#1a1a32]" : "text-[#c5c8dc]"}`} style={isSel ? { background: ACCENT } : undefined}>{dayNum(d)}</span>
              <span className="mt-0.5 flex h-[5px] justify-center gap-0.5">
                {list.slice(0, 4).map(i => <span key={i.id} className="h-[5px] w-[5px] rounded-full" style={{ background: TYPE_COLOR[i.type].solid, opacity: i.done ? 0.4 : 1 }} />)}
              </span>
            </button>
          );
        })}
      </div>
    </section>
  );
}

export interface DiaryDesktopProps {
  view: View;
  setView: (v: View) => void;
  sel: string;
  setSel: (d: string) => void;
  today: string;
  byDate: Map<string, DiaryItemDto[]>;
  loading: boolean;
  loadErr: boolean;
  reload: () => void;
  step: (dir: 1 | -1) => void;
  stepMonth: (dir: 1 | -1) => void;
  onOpen: (i: DiaryItemDto) => void;
  onAdd: (date: string) => void;
  onToggle: (i: DiaryItemDto) => void;
  moran: React.ReactNode;
  dateInputRef: React.RefObject<HTMLInputElement>;
}

export default function DiaryDesktop(p: DiaryDesktopProps) {
  const { view, setView, sel, setSel, today, byDate, loading, loadErr } = p;
  const dayItems = byDate.get(sel) ?? [];
  const weekDays = Array.from({ length: 7 }, (_, i) => addDays(startOfWeek(sel), i));
  const open = dayItems.filter(i => !i.done).length;
  const done = dayItems.length - open;

  const heading =
    view === "day"
      ? { big: `יום ${WD_LONG[wdOf(sel)]}, ${dayNum(sel)} ב${MONTHS[monthIdx(sel)]}`, small: yearOf(sel) }
      : view === "week"
        ? (() => {
            const a = startOfWeek(sel), b = addDays(a, 6);
            return { big: `${dayNum(a)} ב${MONTHS_SHORT[monthIdx(a)]} – ${dayNum(b)} ב${MONTHS_SHORT[monthIdx(b)]}`, small: yearOf(b) };
          })()
        : { big: `${MONTHS[monthIdx(sel)]} ${yearOf(sel)}`, small: "" };

  const summary = loading ? "טוען…" : dayItems.length ? `${open} פתוחות · ${done} הושלמו` : "אין משימות ליום הזה";
  const addBtn = (
    <button type="button" onClick={() => p.onAdd(sel)} data-testid="diary-add" className="flex items-center gap-1.5 rounded-full bg-white px-4 py-2 text-sm font-extrabold text-[#4a4080] shadow-sm ring-1 ring-[#E4E6F5] hover:bg-[#F5F7FF]">
      <Plus className="h-4 w-4" /> משימה חדשה
    </button>
  );

  return (
    <div className="min-h-[100dvh] bg-[#F5F7FF] pb-32" data-testid="diary-desktop">
      <header className="text-white" style={{ background: HERO }}>
        <div className="mx-auto flex w-full max-w-[1800px] items-center gap-6 px-8 py-5">
          <Link href="/c/uiMqxpklD6CyuyT6Hw6FAi_4" aria-label="חזרה לאתר" className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-white/15 hover:bg-white/25"><ChevronRight className="h-6 w-6" /></Link>
          <img src="/logo-054.png" alt="0542444505.com" width={949} height={384} decoding="async" className="h-14 w-auto max-w-full shrink-0 object-contain drop-shadow-[0_0_1px_rgba(255,255,255,0.75)] xl:h-16" />
          <div className="min-w-0 flex-1 pr-4">
            <div className="text-sm font-semibold text-white/75">יומן משימות</div>
            <h1 className="text-4xl font-extrabold leading-tight tracking-tight" style={{ background: "linear-gradient(90deg,#fff 0%,#b8f3ff 45%,#ffd19a 100%)", WebkitBackgroundClip: "text", WebkitTextFillColor: "transparent" }} data-testid="diary-heading">{heading.big}</h1>
            {heading.small && <div className="text-sm font-semibold text-white/75">{heading.small}</div>}
          </div>
          <div className="flex shrink-0 items-center gap-3">
            <div className="flex gap-0.5 rounded-full bg-white/15 p-1" role="tablist" aria-label="תצוגה">
              {(["day", "week", "month"] as View[]).map(v => (
                <button key={v} type="button" role="tab" aria-selected={view === v} data-testid={`diary-view-${v}`} onClick={() => setView(v)}
                  className={`rounded-full px-6 py-2 text-sm font-extrabold ${view === v ? "text-[#0c1a22] shadow-[0_2px_10px_rgba(47,224,168,0.35)]" : "text-white/80 hover:text-white"}`}
                  style={view === v ? { background: "linear-gradient(90deg,#2fe0a8,#3ec6ff)" } : undefined}>
                  {v === "day" ? "יום" : v === "week" ? "שבוע" : "חודש"}
                </button>
              ))}
            </div>
            {sel !== today && <button type="button" onClick={() => setSel(today)} className="rounded-full bg-white/15 px-4 py-2 text-sm font-extrabold hover:bg-white/25" data-testid="diary-today">היום</button>}
            <button type="button" onClick={() => p.step(-1)} aria-label="הקודם" className="flex h-10 w-10 items-center justify-center rounded-full bg-white/15 hover:bg-white/25" data-testid="diary-prev"><ChevronRight className="h-5 w-5" /></button>
            <button type="button" onClick={() => p.step(1)} aria-label="הבא" className="flex h-10 w-10 items-center justify-center rounded-full bg-white/15 hover:bg-white/25" data-testid="diary-next"><ChevronLeft className="h-5 w-5" /></button>
            <label className="relative flex h-10 w-10 items-center justify-center rounded-full bg-white/15 hover:bg-white/25" aria-label="בחירת תאריך">
              <CalendarDays className="h-5 w-5" />
              <input ref={p.dateInputRef} type="date" value={sel} onChange={e => e.target.value && setSel(e.target.value)} data-testid="diary-date-picker" className="absolute inset-0 h-full w-full cursor-pointer opacity-0" />
            </label>
          </div>
        </div>
      </header>

      <DiaryDaySwipe dayKey={`${view}:${sel}`} onStep={p.step}>
      <main className="mx-auto w-full max-w-[1800px] px-8 py-6" data-testid="diary-desk-main">
        {loadErr && <p className="mb-4 rounded-xl bg-[#FEF2F2] px-4 py-3 text-sm font-bold text-[#B91C1C]">הטעינה נכשלה. <button className="underline" onClick={p.reload}>נסו שוב</button></p>}

        {/* DAY */}
        {view === "day" && (
          <div className="grid grid-cols-[minmax(0,1fr)_22rem] items-start gap-6 xl:grid-cols-[minmax(0,1fr)_24rem]">
            <div className="flex min-w-0 flex-col gap-4">
              <div className="grid grid-cols-7 gap-2">
                {weekDays.map(d => {
                  const list = byDate.get(d) ?? [];
                  const isSel = d === sel;
                  return (
                    <button key={d} type="button" onClick={() => setSel(d)} data-testid={`diary-strip-${d}`}
                      className={`rounded-2xl px-2 py-2.5 text-center ring-1 ${isSel ? "text-white ring-transparent shadow-[0_6px_16px_rgba(123,92,255,0.35)]" : "bg-white text-[#1a1a32] ring-[#E4E6F5] hover:bg-[#F8F9FF]"}`} style={isSel ? { background: ACCENT } : undefined}>
                      <div className={`text-xs font-extrabold ${isSel ? "text-white/85" : "text-[#8b90b0]"}`}>יום {WD_LONG[wdOf(d)]}</div>
                      <div className={`text-xl font-black ${d === today && !isSel ? "text-[#5b4ad6]" : ""}`}>{dayNum(d)}</div>
                      <div className="mt-0.5 flex h-2 items-center justify-center gap-1">
                        {list.slice(0, 5).map(i => <span key={i.id} className="h-1.5 w-1.5 rounded-full" style={{ background: isSel ? "#fff" : TYPE_COLOR[i.type].solid, opacity: i.done ? 0.45 : 1 }} />)}
                      </div>
                    </button>
                  );
                })}
              </div>
              <div className="flex items-center justify-between">
                <span className="text-sm font-bold text-[#6a7090]">{summary}</span>
                {addBtn}
              </div>
              <div className="flex flex-col gap-3" data-testid="diary-day-list">
                {dayItems.map(i => <DeskRow key={i.id} item={i} onOpen={() => p.onOpen(i)} onToggle={() => p.onToggle(i)} />)}
                {!loading && dayItems.length === 0 && (
                  <div className="rounded-2xl bg-white px-6 py-14 text-center text-base font-semibold text-[#6a7090] shadow-sm ring-1 ring-[#E4E6F5]">
                    היום פנוי. אפשר לבקש ממורן למטה, למשל:<br />
                    <span className="font-extrabold text-[#4a4080]">מורן, תרשמי לי צלילה מחר ב-09:00</span>
                  </div>
                )}
              </div>
            </div>
            <aside className="flex flex-col gap-4" aria-label="לוח חודשי">
              <MiniMonth sel={sel} today={today} byDate={byDate} onPick={setSel} onMonth={p.stepMonth} />
              <section className="rounded-3xl bg-white p-4 shadow-[0_6px_18px_rgba(30,20,60,0.08)] ring-1 ring-[#E4E6F5]" data-testid="diary-day-panel">
                <h2 className="text-base font-black text-[#1a1a32]">{humanDate(sel)}</h2>
                <div className="mt-3 grid grid-cols-3 gap-2 text-center">
                  <div className="rounded-2xl bg-[#F5F7FF] py-2"><div className="text-2xl font-black text-[#1a1a32]">{dayItems.length}</div><div className="text-[0.7rem] font-bold text-[#6a7090]">סה״כ</div></div>
                  <div className="rounded-2xl bg-[#F5F7FF] py-2"><div className="text-2xl font-black text-[#5b4ad6]">{open}</div><div className="text-[0.7rem] font-bold text-[#6a7090]">פתוחות</div></div>
                  <div className="rounded-2xl bg-[#F5F7FF] py-2"><div className="text-2xl font-black text-[#0f9d78]">{done}</div><div className="text-[0.7rem] font-bold text-[#6a7090]">הושלמו</div></div>
                </div>
                <div className="mt-3"><Legend /></div>
              </section>
            </aside>
          </div>
        )}

        {/* WEEK */}
        {view === "week" && (
          <div className="flex flex-col gap-4">
            <div className="flex items-center justify-between">
              <Legend />
              {addBtn}
            </div>
            <div className="grid grid-cols-7 items-stretch gap-3" data-testid="diary-week-grid">
              {weekDays.map(d => {
                const list = byDate.get(d) ?? [];
                const isSel = d === sel;
                return (
                  <div key={d} data-testid={`diary-week-col-${d}`} className={`flex min-h-[26rem] min-w-0 flex-col gap-2 rounded-2xl bg-white p-2.5 shadow-sm ring-1 ${isSel ? "ring-2 ring-[#7b5cff]" : "ring-[#E4E6F5]"}`}>
                    <div className="flex items-center justify-between gap-1">
                      <button type="button" onClick={() => setSel(d)} data-testid={`diary-week-day-${d}`} className="flex items-center gap-2 rounded-xl px-1.5 py-1 text-right hover:bg-[#F5F7FF]">
                        <span className={`flex h-9 w-9 items-center justify-center rounded-full text-base font-black ${isSel ? "text-white" : d === today ? "text-[#5b4ad6] ring-2 ring-[#7b5cff]/40" : "text-[#1a1a32]"}`} style={isSel ? { background: ACCENT } : undefined}>{dayNum(d)}</span>
                        <span className="text-sm font-extrabold text-[#6a7090]">{WD_LONG[wdOf(d)]}</span>
                      </button>
                      <button type="button" onClick={() => p.onAdd(d)} aria-label={`משימה חדשה ב${humanDate(d)}`} className="flex h-7 w-7 items-center justify-center rounded-full text-white" style={{ background: ACCENT }}><Plus className="h-4 w-4" /></button>
                    </div>
                    {list.map(i => <ColCard key={i.id} item={i} onOpen={() => p.onOpen(i)} onToggle={() => p.onToggle(i)} />)}
                    {!loading && list.length === 0 && <p className="py-4 text-center text-xs font-semibold text-[#b0b4cc]">אין משימות</p>}
                  </div>
                );
              })}
            </div>
          </div>
        )}

        {/* MONTH */}
        {view === "month" && (
          <div className="grid grid-cols-[minmax(0,1fr)_22rem] items-start gap-6 xl:grid-cols-[minmax(0,1fr)_24rem]">
            <div className="min-w-0 overflow-hidden rounded-3xl bg-white shadow-[0_6px_18px_rgba(30,20,60,0.08)] ring-1 ring-[#E4E6F5]">
              <div className="grid grid-cols-7 border-b border-[#E4E6F5] bg-[#FAFAFF] text-center text-sm font-extrabold text-[#6a7090]">
                {WD_LONG.map(w => <span key={w} className="py-2.5">{w}</span>)}
              </div>
              <div className="grid grid-cols-7" data-testid="diary-month-grid">
                {Array.from({ length: 42 }, (_, i) => addDays(startOfWeek(monthStart(sel)), i)).map(d => {
                  const inMonth = d.slice(0, 7) === sel.slice(0, 7);
                  const list = byDate.get(d) ?? [];
                  const isSel = d === sel;
                  const MAX = 4;
                  return (
                    <div key={d} data-testid={`diary-month-day-${d}`} onClick={() => setSel(d)}
                      className={`flex min-h-[7.5rem] min-w-0 cursor-pointer flex-col gap-1 border-b border-l border-[#EEF0FA] p-1.5 ${isSel ? "bg-[#F1ECFF]" : inMonth ? "bg-white hover:bg-[#FAFAFF]" : "bg-[#FAFAFD]"}`}>
                      <span className={`flex h-7 w-7 items-center justify-center rounded-full text-sm font-bold ${isSel ? "font-extrabold text-white" : d === today ? "text-[#5b4ad6] ring-2 ring-[#7b5cff]/40" : inMonth ? "text-[#1a1a32]" : "text-[#c5c8dc]"}`} style={isSel ? { background: ACCENT } : undefined}>{dayNum(d)}</span>
                      {list.slice(0, MAX).map(i => (
                        <button key={i.id} type="button" onClick={e => { e.stopPropagation(); setSel(d); p.onOpen(i); }} data-testid="diary-month-chip"
                          className={`rounded-md px-1.5 py-1 text-right text-[0.72rem] font-extrabold leading-tight text-white ${i.done ? "opacity-45" : ""}`} style={{ background: grad(i.type) }}>
                          {i.time && <span className="ml-1 font-bold opacity-90"><Ltr>{i.time}</Ltr></span>}
                          <span className={`break-words ${i.done ? "line-through" : ""}`}>{i.title}</span>
                        </button>
                      ))}
                      {list.length > MAX && <span className="px-1 text-[0.7rem] font-extrabold text-[#5b4ad6]">+{list.length - MAX} עוד</span>}
                    </div>
                  );
                })}
              </div>
            </div>
            <aside className="flex flex-col gap-3" aria-label="פירוט היום">
              <section className="rounded-3xl bg-white p-4 shadow-[0_6px_18px_rgba(30,20,60,0.08)] ring-1 ring-[#E4E6F5]" data-testid="diary-day-panel">
                <div className="flex items-center justify-between">
                  <h2 className="text-base font-black text-[#1a1a32]">{humanDate(sel)}</h2>
                  <button type="button" onClick={() => p.onAdd(sel)} aria-label="משימה חדשה" className="flex h-8 w-8 items-center justify-center rounded-full text-white" style={{ background: ACCENT }}><Plus className="h-4 w-4" /></button>
                </div>
                <div className="mt-1 text-xs font-bold text-[#6a7090]">{summary}</div>
                <div className="mt-3 flex flex-col gap-2">
                  {dayItems.map(i => <ColCard key={i.id} item={i} onOpen={() => p.onOpen(i)} onToggle={() => p.onToggle(i)} />)}
                </div>
                <div className="mt-3"><Legend /></div>
              </section>
            </aside>
          </div>
        )}
      </main>
      </DiaryDaySwipe>

      <div className="fixed inset-x-0 bottom-0 z-30 mx-auto w-full max-w-[820px] px-4 pb-5 pt-2">{p.moran}</div>
    </div>
  );
}
