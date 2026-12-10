"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import { Bell, Check, ChevronLeft, ChevronRight, CalendarDays, Mic, Plus, Send, Trash2, X } from "lucide-react";
import { DIARY_TYPES, TYPE_COLOR, TYPE_LABEL, type DiaryDraft, type DiaryItemDto, type DiaryType } from "@/lib/diary/types";
import { addDays, fromStr, jerusalemInstant, jerusalemParts, startOfWeek, toStr } from "@/lib/diary/tz";
import DiaryDaySwipe from "./DiaryDaySwipe";
import DiaryDesktop from "./DiaryDesktop";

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
const addMonths = (s: string, n: number) => {
  const d = fromStr(s);
  const day = d.getUTCDate();
  const target = new Date(Date.UTC(d.getUTCFullYear(), d.getUTCMonth() + n, 1));
  const dim = new Date(Date.UTC(target.getUTCFullYear(), target.getUTCMonth() + 1, 0)).getUTCDate();
  target.setUTCDate(Math.min(day, dim));
  return toStr(target);
};

function rangeFor(view: View, sel: string, desktop = false): { from: string; to: string } {
  // The wide desktop layout also shows a month mini-calendar, so it always loads the whole month grid (6 weeks).
  if (view === "month" || desktop) {
    const from = startOfWeek(monthStart(sel));
    return { from, to: addDays(from, 41) };
  }
  const from = startOfWeek(sel);
  return { from, to: addDays(from, 6) };
}

const REMIND_PRESETS: { key: string; label: string; minutes: number | null }[] = [
  { key: "none", label: "ללא", minutes: null },
  { key: "0", label: "בזמן האירוע", minutes: 0 },
  { key: "15", label: "רבע שעה לפני", minutes: 15 },
  { key: "60", label: "שעה לפני", minutes: 60 },
  { key: "120", label: "שעתיים לפני", minutes: 120 },
  { key: "1440", label: "יום לפני", minutes: 1440 },
  { key: "custom", label: "מועד אחר…", minutes: null },
];

function remindFromPreset(date: string, time: string | null, minutes: number): { remindDate: string; remindTime: string } {
  const inst = new Date(jerusalemInstant(date, time ?? "09:00").getTime() - minutes * 60_000);
  const p = jerusalemParts(inst);
  return { remindDate: p.date, remindTime: p.time };
}
function presetOf(d: { date: string; time: string | null; remindDate: string | null; remindTime: string | null }): string {
  if (!d.remindDate) return "none";
  for (const p of REMIND_PRESETS) {
    if (p.minutes === null) continue;
    const r = remindFromPreset(d.date, d.time, p.minutes);
    if (r.remindDate === d.remindDate && r.remindTime === (d.remindTime ?? "09:00")) return p.key;
  }
  return "custom";
}

interface Editing {
  id: string | null;
  title: string;
  date: string;
  time: string;
  type: DiaryType;
  notes: string;
  remind: string;
  remindDate: string;
  remindTime: string;
  source: "form" | "moran";
}
const blankEditing = (date: string): Editing => ({ id: null, title: "", date, time: "", type: "reminder", notes: "", remind: "none", remindDate: date, remindTime: "09:00", source: "form" });
const fromItem = (i: DiaryItemDto): Editing => ({
  id: i.id, title: i.title, date: i.date, time: i.time ?? "", type: i.type, notes: i.notes ?? "",
  remind: presetOf(i), remindDate: i.remindDate ?? i.date, remindTime: i.remindTime ?? "09:00", source: "form",
});
const fromDraft = (d: DiaryDraft): Editing => ({
  id: null, title: d.title, date: d.date, time: d.time ?? "", type: d.type, notes: "",
  remind: presetOf(d), remindDate: d.remindDate ?? d.date, remindTime: d.remindTime ?? "09:00", source: "moran",
});

function editingBody(e: Editing) {
  let remindDate: string | null = null;
  let remindTime: string | null = null;
  if (e.remind === "custom") { remindDate = e.remindDate; remindTime = e.remindTime; }
  else if (e.remind !== "none") {
    const mins = REMIND_PRESETS.find(p => p.key === e.remind)?.minutes ?? 0;
    ({ remindDate, remindTime } = remindFromPreset(e.date, e.time || null, mins));
  }
  return { title: e.title.trim(), date: e.date, time: e.time || null, type: e.type, notes: e.notes.trim() || null, remindDate, remindTime, source: e.source };
}

const Ltr = ({ children }: { children: React.ReactNode }) => <span dir="ltr" className="inline-block">{children}</span>;

export default function DiaryClient({ today }: { today: string }) {
  const [view, setView] = useState<View>("day");
  const [sel, setSel] = useState(today);
  const [items, setItems] = useState<DiaryItemDto[]>([]);
  const [loading, setLoading] = useState(true);
  const [loadErr, setLoadErr] = useState(false);
  const [edit, setEdit] = useState<Editing | null>(null);
  const [draft, setDraft] = useState<{ text: string; draft: DiaryDraft } | null>(null);
  const [text, setText] = useState("");
  const [busy, setBusy] = useState(false);
  const [toast, setToast] = useState("");
  const [listening, setListening] = useState(false);
  const [canListen, setCanListen] = useState(false);
  const dateInput = useRef<HTMLInputElement>(null);
  // "ssr": first paint, both layouts are in the HTML and CSS (lg = 1024px) picks one; after mount only the matching layout stays.
  const [mode, setMode] = useState<"ssr" | "mobile" | "desktop">("ssr");
  useEffect(() => {
    const mq = window.matchMedia("(min-width: 1024px)");
    const sync = () => setMode(mq.matches ? "desktop" : "mobile");
    sync();
    mq.addEventListener("change", sync);
    return () => mq.removeEventListener("change", sync);
  }, []);
  const toastTimer = useRef<number | undefined>(undefined);

  const range = useMemo(() => rangeFor(view, sel, mode === "desktop"), [view, sel, mode]);
  const say = useCallback((m: string) => {
    setToast(m);
    window.clearTimeout(toastTimer.current);
    toastTimer.current = window.setTimeout(() => setToast(""), 3200);
  }, []);

  const load = useCallback(async () => {
    setLoadErr(false);
    const r = await fetch(`/api/diary?from=${range.from}&to=${range.to}`, { cache: "no-store", credentials: "same-origin" }).catch(() => null);
    if (!r || !r.ok) { setLoadErr(true); setLoading(false); return; }
    const d = await r.json().catch(() => null);
    setItems(Array.isArray(d?.items) ? d.items : []);
    setLoading(false);
  }, [range.from, range.to]);
  useEffect(() => { setLoading(true); load(); }, [load]);
  useEffect(() => {
    setCanListen(typeof window !== "undefined" && !!((window as any).SpeechRecognition || (window as any).webkitSpeechRecognition));
  }, []);

  const byDate = useMemo(() => {
    const m = new Map<string, DiaryItemDto[]>();
    for (const i of items) { const a = m.get(i.date) ?? []; a.push(i); m.set(i.date, a); }
    return m;
  }, [items]);
  const dayItems = byDate.get(sel) ?? [];

  const step = (dir: 1 | -1) => setSel(s => (view === "day" ? addDays(s, dir) : view === "week" ? addDays(s, 7 * dir) : addMonths(s, dir)));

  const toggleDone = async (i: DiaryItemDto) => {
    setItems(list => list.map(x => (x.id === i.id ? { ...x, done: !x.done } : x)));
    const r = await fetch("/api/diary", { method: "PATCH", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ id: i.id, done: !i.done }) }).catch(() => null);
    if (!r?.ok) { say("העדכון נכשל"); load(); }
  };

  const save = async (e: Editing) => {
    if (!e.title.trim()) { say("צריך לכתוב כותרת"); return false; }
    setBusy(true);
    const body = editingBody(e);
    const r = await fetch("/api/diary", { method: e.id ? "PATCH" : "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(e.id ? { id: e.id, ...body } : body) }).catch(() => null);
    setBusy(false);
    if (!r?.ok) { say("השמירה נכשלה, נסו שוב"); return false; }
    setEdit(null);
    setDraft(null);
    if (e.date !== sel) setSel(e.date);
    else await load();
    say(e.id ? "עודכן" : "נרשם ביומן");
    return true;
  };

  const remove = async (id: string) => {
    if (!window.confirm("למחוק את הפריט?")) return;
    const r = await fetch(`/api/diary?id=${encodeURIComponent(id)}`, { method: "DELETE" }).catch(() => null);
    if (!r?.ok) return say("המחיקה נכשלה");
    setEdit(null);
    await load();
    say("נמחק");
  };

  const ask = async (t: string) => {
    const clean = t.trim();
    if (!clean || busy) return;
    setBusy(true);
    const r = await fetch("/api/diary/parse", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ text: clean }) }).catch(() => null);
    setBusy(false);
    const d = await r?.json().catch(() => null);
    if (!r?.ok || !d?.draft) return say("לא הצלחתי להבין, נסו לנסח שוב");
    setDraft({ text: clean, draft: d.draft });
  };

  const listen = () => {
    const SR = (window as any).SpeechRecognition || (window as any).webkitSpeechRecognition;
    if (!SR) return;
    const rec = new SR();
    rec.lang = "he-IL";
    rec.interimResults = false;
    rec.onstart = () => setListening(true);
    rec.onend = () => setListening(false);
    rec.onerror = () => setListening(false);
    rec.onresult = (ev: any) => {
      const said = ev.results?.[0]?.[0]?.transcript as string | undefined;
      if (said) { setText(said); ask(said); }
    };
    rec.start();
  };

  const heading = view === "day"
    ? { sub: "יומן משימות", big: `יום ${WD_LONG[wdOf(sel)]}, ${dayNum(sel)}`, small: `${MONTHS[monthIdx(sel)]} ${yearOf(sel)}` }
    : view === "week"
      ? (() => {
          const a = startOfWeek(sel), b = addDays(a, 6);
          return { sub: "יומן משימות", big: `${dayNum(a)} ב${MONTHS_SHORT[monthIdx(a)]} – ${dayNum(b)} ב${MONTHS_SHORT[monthIdx(b)]}`, small: "" };
        })()
      : { sub: "יומן משימות", big: `${MONTHS[monthIdx(sel)]} ${yearOf(sel)}`, small: "" };

  const weekDays = Array.from({ length: 7 }, (_, i) => addDays(startOfWeek(sel), i));
  const AddBtn = ({ label = "משימה חדשה" }: { label?: string }) => (
    <button type="button" onClick={() => setEdit(blankEditing(sel))} data-testid="diary-add" className="flex items-center gap-1 rounded-full bg-white px-3 py-1.5 text-xs font-extrabold text-[#4a4080] shadow-sm ring-1 ring-[#E4E6F5]">
      <Plus className="h-3.5 w-3.5" /> {label}
    </button>
  );

  const moranForm = (
    <form onSubmit={e => { e.preventDefault(); ask(text); }} className="flex items-center gap-2 rounded-3xl bg-white p-1.5 shadow-[0_8px_22px_rgba(30,20,60,0.14)]" data-testid="moran-form">
      <img src="/moran-avatar.jpg" alt="מורן" className="h-9 w-9 shrink-0 rounded-full object-cover" />
      <input
        value={text}
        onChange={e => setText(e.target.value)}
        maxLength={500}
        data-testid="moran-input"
        placeholder="מורן, תרשמי לי משימה או תזכורת…"
        className="min-w-0 flex-1 bg-transparent text-[0.95rem] font-semibold text-[#1a1a32] outline-none placeholder:text-[#9aa0bc]"
      />
      {canListen && (
        <button type="button" onClick={listen} aria-label="דיבור" data-testid="moran-mic" className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-full ${listening ? "animate-pulse bg-[#ff4d6d] text-white" : "bg-[#EEF0FF] text-[#5b4ad6]"}`}>
          <Mic className="h-4 w-4" />
        </button>
      )}
      <button type="submit" disabled={busy || !text.trim()} aria-label="שליחה למורן" data-testid="moran-send" className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full text-white shadow-[0_4px_12px_rgba(123,92,255,0.35)] disabled:opacity-50" style={{ background: ACCENT }}>
        <Send className="h-4 w-4 -scale-x-100" />
      </button>
    </form>
  );

  return (
    <div className="font-heebo text-[#102028]" dir="rtl" data-testid="diary-root">
      {/* phone layout (unchanged) */}
      {mode !== "desktop" && (
      <div className="mx-auto flex min-h-[100dvh] w-full max-w-[430px] flex-col bg-[#F5F7FF] lg:hidden" data-testid="diary-mobile">
      {/* hero */}
      <header className="relative px-4 pb-5 pt-[max(env(safe-area-inset-top),0.75rem)] text-white" style={{ background: HERO }}>
        <div className="flex items-center justify-between">
          <Link href="/c/uiMqxpklD6CyuyT6Hw6FAi_4" aria-label="חזרה לאתר" className="flex h-9 w-9 items-center justify-center rounded-full bg-white/15">
            <ChevronRight className="h-5 w-5" />
          </Link>
          <img src="/logo-054.png" alt="0542444505.com" width={949} height={384} decoding="async" className="h-11 w-auto max-w-[calc(100%-4.75rem)] object-contain drop-shadow-[0_0_1px_rgba(255,255,255,0.75)] sm:h-12" />
          <label className="relative flex h-9 w-9 items-center justify-center rounded-full bg-white/15" aria-label="בחירת תאריך">
            <CalendarDays className="h-[18px] w-[18px]" />
            <input
              ref={dateInput}
              type="date"
              value={sel}
              onChange={e => e.target.value && setSel(e.target.value)}
              data-testid="diary-date-picker"
              className="absolute inset-0 h-full w-full cursor-pointer opacity-0"
            />
          </label>
        </div>
        <div className="mt-3 flex items-end justify-between">
          <div>
            <div className="text-xs font-semibold text-white/75">{heading.sub}</div>
            <h1 className="text-[1.65rem] font-extrabold leading-tight tracking-tight" style={{ background: "linear-gradient(90deg,#fff 0%,#b8f3ff 45%,#ffd19a 100%)", WebkitBackgroundClip: "text", WebkitTextFillColor: "transparent" }} data-testid="diary-heading">
              {heading.big}
            </h1>
            {heading.small && <div className="text-xs font-semibold text-white/75">{heading.small}</div>}
          </div>
          <div className="flex items-center gap-1.5">
            {sel !== today && (
              <button type="button" onClick={() => setSel(today)} className="rounded-full bg-white/15 px-3 py-1.5 text-xs font-extrabold" data-testid="diary-today">היום</button>
            )}
            <button type="button" onClick={() => step(-1)} aria-label="הקודם" className="flex h-8 w-8 items-center justify-center rounded-full bg-white/15" data-testid="diary-prev"><ChevronRight className="h-4 w-4" /></button>
            <button type="button" onClick={() => step(1)} aria-label="הבא" className="flex h-8 w-8 items-center justify-center rounded-full bg-white/15" data-testid="diary-next"><ChevronLeft className="h-4 w-4" /></button>
          </div>
        </div>
        <div className="mt-3 flex justify-center">
          <div className="flex gap-0.5 rounded-full bg-white/15 p-[3px]" role="tablist" aria-label="תצוגה">
            {(["day", "week", "month"] as View[]).map(v => (
              <button
                key={v}
                type="button"
                role="tab"
                aria-selected={view === v}
                data-testid={`diary-view-${v}`}
                onClick={() => setView(v)}
                className={`rounded-full px-5 py-1.5 text-xs font-extrabold ${view === v ? "text-[#0c1a22] shadow-[0_2px_10px_rgba(47,224,168,0.35)]" : "text-white/75"}`}
                style={view === v ? { background: "linear-gradient(90deg,#2fe0a8,#3ec6ff)" } : undefined}
              >
                {v === "day" ? "יום" : v === "week" ? "שבוע" : "חודש"}
              </button>
            ))}
          </div>
        </div>
        <div className="pointer-events-none absolute inset-x-0 -bottom-px h-4" style={{ background: "linear-gradient(180deg, transparent, #F5F7FF)" }} />
      </header>

      {/* body */}
      <main className="flex-1 pb-[7.5rem]">
        <DiaryDaySwipe dayKey={`${view}:${sel}`} onStep={step}>
        {loadErr && <p className="mx-4 mt-3 rounded-xl bg-[#FEF2F2] px-3 py-2 text-sm font-bold text-[#B91C1C]">הטעינה נכשלה. <button className="underline" onClick={() => load()}>נסו שוב</button></p>}

        {/* week strip (day view) */}
        {view === "day" && (
          <>
            <div className="flex justify-between px-4 pt-2">
              {weekDays.map(d => (
                <button key={d} type="button" onClick={() => setSel(d)} className="w-11 text-center" data-testid={`diary-strip-${d}`}>
                  <div className={`text-[0.62rem] font-extrabold ${d === sel ? "text-[#5b4ad6]" : "text-[#8b90b0]"}`}>{WD_SHORT[wdOf(d)]}</div>
                  <div
                    className={`mx-auto mt-1 flex h-[34px] w-[34px] items-center justify-center rounded-full text-sm font-extrabold ${d === sel ? "text-white shadow-[0_4px_12px_rgba(123,92,255,0.4)]" : d === today ? "text-[#5b4ad6] ring-2 ring-[#7b5cff]/40" : "text-[#1a1a32]"}`}
                    style={d === sel ? { background: ACCENT } : undefined}
                  >
                    {dayNum(d)}
                  </div>
                  <div className="mt-0.5 flex h-1.5 justify-center gap-0.5">
                    {(byDate.get(d) ?? []).slice(0, 3).map(i => <span key={i.id} className="h-1 w-1 rounded-full" style={{ background: TYPE_COLOR[i.type].solid }} />)}
                  </div>
                </button>
              ))}
            </div>
            <div className="mt-2 flex items-center justify-between px-4">
              <span className="text-xs font-bold text-[#6a7090]">
                {loading ? "טוען…" : dayItems.length ? `${dayItems.filter(i => !i.done).length} פתוחות · ${dayItems.filter(i => i.done).length} הושלמו` : "אין משימות ליום הזה"}
              </span>
              <AddBtn />
            </div>
            <div className="mt-2 flex flex-col gap-2 px-4" data-testid="diary-day-list">
              {dayItems.map(i => <DayCard key={i.id} item={i} onOpen={() => setEdit(fromItem(i))} onToggle={() => toggleDone(i)} />)}
              {!loading && dayItems.length === 0 && (
                <div className="rounded-2xl bg-white px-4 py-8 text-center text-sm font-semibold text-[#6a7090] shadow-sm">
                  היום פנוי. אפשר לבקש ממורן למטה, למשל:<br />
                  <span className="font-extrabold text-[#4a4080]">מורן, תרשמי לי צלילה מחר ב-09:00</span>
                </div>
              )}
            </div>
          </>
        )}

        {/* week view */}
        {view === "week" && (
          <div className="px-2 pt-2">
            <div className="grid grid-cols-7 gap-1 text-center">
              {weekDays.map(d => (
                <button key={d} type="button" onClick={() => setSel(d)} data-testid={`diary-week-day-${d}`}
                  className={`rounded-xl py-1 ${d === sel ? "text-white" : "text-[#1a1a32]"}`} style={d === sel ? { background: ACCENT } : undefined}>
                  <div className={`text-[0.62rem] font-extrabold ${d === sel ? "text-white/85" : "text-[#8b90b0]"}`}>{WD_SHORT[wdOf(d)]}</div>
                  <div className={`text-[0.82rem] font-extrabold ${d === today && d !== sel ? "text-[#5b4ad6]" : ""}`}>{dayNum(d)}</div>
                </button>
              ))}
            </div>
            <div className="mt-1 grid min-h-[8.2rem] grid-cols-7 gap-1">
              {weekDays.map(d => {
                const list = byDate.get(d) ?? [];
                return (
                  <div key={d} className="flex flex-col gap-1 rounded-xl bg-white p-[3px] shadow-sm" data-testid={`diary-week-col-${d}`}>
                    {list.slice(0, 4).map(i => (
                      <button key={i.id} type="button" onClick={() => setEdit(fromItem(i))}
                        className={`rounded-lg px-0.5 py-1 text-center text-[0.58rem] font-extrabold leading-tight text-white ${i.done ? "opacity-45" : ""}`}
                        style={{ background: grad(i.type) }}>
                        {i.time && <span className="block text-[0.52rem] font-bold opacity-90"><Ltr>{i.time}</Ltr></span>}
                        <span className={`line-clamp-3 break-words ${i.done ? "line-through" : ""}`}>{i.title}</span>
                      </button>
                    ))}
                    {list.length > 4 && <span className="text-center text-[0.55rem] font-extrabold text-[#6a7090]">+{list.length - 4}</span>}
                  </div>
                );
              })}
            </div>
            <Legend />
            <DayPanel date={sel} items={dayItems} onOpen={i => setEdit(fromItem(i))} onToggle={toggleDone} onAdd={() => setEdit(blankEditing(sel))} onOpenDay={() => setView("day")} showOpenDay />
          </div>
        )}

        {/* month view */}
        {view === "month" && (
          <div className="px-3 pt-2">
            <div className="grid grid-cols-7 pb-1 text-center text-[0.68rem] font-extrabold text-[#8b90b0]">
              {WD_SHORT.map(w => <span key={w}>{w}</span>)}
            </div>
            <div className="grid grid-cols-7" data-testid="diary-month-grid">
              {Array.from({ length: 42 }, (_, i) => addDays(range.from, i)).map(d => {
                const inMonth = d.slice(0, 7) === sel.slice(0, 7);
                const list = byDate.get(d) ?? [];
                const isSel = d === sel;
                return (
                  <button key={d} type="button" onClick={() => setSel(d)} data-testid={`diary-month-day-${d}`}
                    className="flex h-[3.3rem] flex-col items-center rounded-2xl pt-1" style={isSel ? { background: "linear-gradient(180deg,#efe9ff,#e6fbff)" } : undefined}>
                    <span className={`flex h-7 w-7 items-center justify-center rounded-full text-[0.82rem] font-bold ${isSel ? "font-extrabold text-white" : d === today ? "text-[#5b4ad6] ring-2 ring-[#7b5cff]/40" : inMonth ? "text-[#1a1a32]" : "text-[#c5c8dc]"}`} style={isSel ? { background: ACCENT } : undefined}>
                      {dayNum(d)}
                    </span>
                    <span className="mt-0.5 flex h-[5px] justify-center gap-0.5">
                      {list.slice(0, 4).map(i => <span key={i.id} className="h-[5px] w-[5px] rounded-full" style={{ background: TYPE_COLOR[i.type].solid, opacity: i.done ? 0.4 : 1 }} />)}
                    </span>
                  </button>
                );
              })}
            </div>
            <Legend />
            <DayPanel date={sel} items={dayItems} onOpen={i => setEdit(fromItem(i))} onToggle={toggleDone} onAdd={() => setEdit(blankEditing(sel))} onOpenDay={() => setView("day")} showOpenDay />
          </div>
        )}
        </DiaryDaySwipe>
      </main>

      {/* Moran field */}
      <div className="fixed inset-x-0 bottom-0 z-30 mx-auto w-full max-w-[430px] px-3 pb-[max(env(safe-area-inset-bottom),0.6rem)] pt-2" style={{ background: "linear-gradient(180deg, rgba(245,247,255,0), #F5F7FF 35%)" }}>
        {moranForm}
      </div>
      </div>
      )}

      {/* wide desktop layout (>= 1024px) */}
      {mode !== "mobile" && (
        <div className="hidden lg:block">
          <DiaryDesktop
            view={view} setView={setView} sel={sel} setSel={setSel} today={today} byDate={byDate}
            loading={loading} loadErr={loadErr} reload={() => load()} step={step}
            stepMonth={dir => setSel(s => addMonths(s, dir))}
            onOpen={i => setEdit(fromItem(i))} onAdd={d => setEdit(blankEditing(d))} onToggle={toggleDone}
            moran={moranForm} dateInputRef={dateInput}
          />
        </div>
      )}

      {/* Moran confirmation card */}
      {draft && (
        <Sheet onClose={() => setDraft(null)} testId="moran-confirm">
          <div className="flex items-center gap-2.5">
            <img src="/moran-avatar.jpg" alt="" className="h-9 w-9 rounded-full object-cover" />
            <div className="text-sm font-extrabold text-[#4a4080]">הבנתי ככה, לרשום?</div>
          </div>
          <p className="mt-2 rounded-xl bg-[#F5F3FF] px-3 py-2 text-xs font-semibold text-[#4a4080]">“{draft.text}”</p>
          <div className="mt-3 overflow-hidden rounded-2xl text-white shadow-md" style={{ background: grad(draft.draft.type) }}>
            <div className="px-4 py-3">
              <span className="rounded-full bg-white/25 px-2 py-0.5 text-[0.65rem] font-extrabold">{TYPE_LABEL[draft.draft.type]}</span>
              <div className="mt-1 text-lg font-black leading-snug" data-testid="moran-confirm-title">{draft.draft.title}</div>
              <div className="mt-1 text-sm font-bold">{humanDate(draft.draft.date)}{draft.draft.time && <> · <Ltr>{draft.draft.time}</Ltr></>}</div>
              {draft.draft.remindDate && (
                <div className="mt-1 flex items-center gap-1 text-xs font-bold text-white/95"><Bell className="h-3.5 w-3.5" /> תזכורת: {draft.draft.remindDate === draft.draft.date ? "" : `${humanDate(draft.draft.remindDate)} `}<Ltr>{draft.draft.remindTime}</Ltr></div>
              )}
            </div>
          </div>
          {draft.draft.notes.length > 0 && (
            <ul className="mt-2 space-y-0.5 text-xs font-semibold text-[#8a6d00]">
              {draft.draft.notes.map(n => <li key={n}>• {n}</li>)}
            </ul>
          )}
          <div className="mt-4 flex gap-2">
            <button type="button" disabled={busy} onClick={() => save({ ...fromDraft(draft.draft) })} data-testid="moran-confirm-save" className="h-11 flex-1 rounded-xl text-sm font-black text-white disabled:opacity-60" style={{ background: ACCENT }}>
              {busy ? "שומרת…" : "כן, רשמי"}
            </button>
            <button type="button" onClick={() => { setEdit(fromDraft(draft.draft)); setDraft(null); }} data-testid="moran-confirm-edit" className="h-11 rounded-xl bg-[#EEF0FF] px-4 text-sm font-extrabold text-[#4a4080]">עריכה</button>
            <button type="button" onClick={() => setDraft(null)} data-testid="moran-confirm-cancel" className="h-11 rounded-xl px-3 text-sm font-extrabold text-[#6a7090]">ביטול</button>
          </div>
        </Sheet>
      )}

      {/* add / edit */}
      {edit && <EditSheet e={edit} setE={setEdit} busy={busy} onSave={() => save(edit)} onDelete={edit.id ? () => remove(edit.id as string) : undefined} onClose={() => setEdit(null)} />}

      {toast && (
        <div className="pointer-events-none fixed inset-x-0 bottom-24 z-[70] flex justify-center px-4" role="status" data-testid="diary-toast">
          <span className="rounded-full bg-[#1a1030] px-4 py-2 text-sm font-extrabold text-white shadow-lg">{toast}</span>
        </div>
      )}
    </div>
  );
}

function DoneButton({ done, onClick, light }: { done: boolean; onClick: () => void; light?: boolean }) {
  return (
    <button type="button" onClick={e => { e.stopPropagation(); onClick(); }} aria-label={done ? "סימון כלא הושלם" : "סימון כהושלם"} aria-pressed={done} data-testid="diary-done"
      className={`flex h-7 w-7 shrink-0 items-center justify-center rounded-full ${done ? "bg-[#2fe0a8] text-[#06281d]" : light ? "bg-white/25 text-transparent ring-2 ring-white/70" : "bg-white text-transparent ring-2 ring-[#CBD0E8]"}`}>
      <Check className="h-4 w-4" strokeWidth={3.2} />
    </button>
  );
}

function DayCard({ item, onOpen, onToggle }: { item: DiaryItemDto; onOpen: () => void; onToggle: () => void }) {
  const done = item.done;
  return (
    <div className="flex items-stretch gap-2.5" data-testid="diary-card">
      <div className="w-11 shrink-0 pt-3 text-center text-[0.7rem] font-extrabold text-[#6a7090]">{item.time ? <Ltr>{item.time}</Ltr> : "כל היום"}</div>
      <div role="button" tabIndex={0} onClick={onOpen} onKeyDown={e => { if (e.key === "Enter") onOpen(); }}
        className={`min-w-0 flex-1 cursor-pointer rounded-2xl px-3 py-2.5 shadow-[0_6px_16px_rgba(30,20,60,0.12)] ${done ? "text-[#4a5068]" : "text-white"}`}
        style={{ background: done ? "linear-gradient(180deg,#eceef8,#dde0ee)" : grad(item.type) }}>
        <div className="flex items-center justify-between gap-2">
          <span className={`rounded-full px-2 py-0.5 text-[0.62rem] font-extrabold ${done ? "bg-black/10" : "bg-white/25"}`}>{TYPE_LABEL[item.type]}</span>
          <DoneButton done={done} onClick={onToggle} light />
        </div>
        <div className={`mt-0.5 break-words text-[0.95rem] font-extrabold leading-snug ${done ? "line-through decoration-2" : ""}`}>{item.title}</div>
        {(item.notes || item.remindDate) && (
          <div className={`mt-0.5 flex flex-wrap items-center gap-x-3 text-[0.72rem] font-semibold ${done ? "text-[#6a7090]" : "text-white/90"}`}>
            {item.remindDate && <span className="flex items-center gap-1"><Bell className="h-3 w-3" /><Ltr>{item.remindTime}</Ltr></span>}
            {item.notes && <span className="line-clamp-1">{item.notes}</span>}
          </div>
        )}
      </div>
    </div>
  );
}

function Legend() {
  return (
    <div className="flex justify-center gap-3 py-2 text-[0.65rem] font-bold text-[#6a7090]">
      {DIARY_TYPES.map(t => (
        <span key={t}><b className="ml-1 inline-block h-[7px] w-[7px] rounded-full align-middle" style={{ background: TYPE_COLOR[t].solid }} />{TYPE_LABEL[t]}</span>
      ))}
    </div>
  );
}

function DayPanel({ date, items, onOpen, onToggle, onAdd, onOpenDay, showOpenDay }: { date: string; items: DiaryItemDto[]; onOpen: (i: DiaryItemDto) => void; onToggle: (i: DiaryItemDto) => void; onAdd: () => void; onOpenDay: () => void; showOpenDay?: boolean }) {
  return (
    <section className="mx-1 mt-1 rounded-[1.25rem] bg-white px-3.5 py-3 shadow-[0_6px_18px_rgba(30,20,60,0.08)]" data-testid="diary-day-panel">
      <div className="flex items-center justify-between">
        <h2 className="text-sm font-extrabold text-[#1a1a32]">{humanDate(date)}</h2>
        <div className="flex items-center gap-2">
          {showOpenDay && <button type="button" onClick={onOpenDay} className="text-xs font-extrabold text-[#5b4ad6]">פתיחת היום</button>}
          <button type="button" onClick={onAdd} aria-label="משימה חדשה" className="flex h-7 w-7 items-center justify-center rounded-full text-white" style={{ background: ACCENT }}><Plus className="h-4 w-4" /></button>
        </div>
      </div>
      {items.length === 0 ? (
        <p className="py-3 text-center text-xs font-semibold text-[#8b90b0]">אין משימות ליום הזה</p>
      ) : (
        <div className="mt-1">
          {items.map(i => (
            <div key={i.id} role="button" tabIndex={0} onClick={() => onOpen(i)} onKeyDown={e => { if (e.key === "Enter") onOpen(i); }} className="flex cursor-pointer items-center gap-2.5 py-1.5" data-testid="diary-panel-item">
              <span className="h-8 w-[5px] shrink-0 rounded" style={{ background: TYPE_COLOR[i.type].solid, opacity: i.done ? 0.4 : 1 }} />
              <div className="min-w-0 flex-1">
                <div className={`break-words text-[0.82rem] font-extrabold leading-tight ${i.done ? "text-[#9aa0bc] line-through" : "text-[#1a1a32]"}`}>{i.title}</div>
                <div className="text-[0.7rem] font-semibold text-[#6a7090]">{TYPE_LABEL[i.type]}{i.time && <> · <Ltr>{i.time}</Ltr></>}{i.remindDate && <> · <Bell className="inline h-3 w-3" /> <Ltr>{i.remindTime}</Ltr></>}</div>
              </div>
              <DoneButton done={i.done} onClick={() => onToggle(i)} />
            </div>
          ))}
        </div>
      )}
    </section>
  );
}

function Sheet({ children, onClose, testId }: { children: React.ReactNode; onClose: () => void; testId: string }) {
  useEffect(() => {
    const k = (e: KeyboardEvent) => { if (e.key === "Escape") onClose(); };
    document.addEventListener("keydown", k);
    return () => document.removeEventListener("keydown", k);
  }, [onClose]);
  return (
    <div className="fixed inset-0 z-[60] flex items-end justify-center bg-[#1a1030]/50 lg:items-center" onMouseDown={e => { if (e.target === e.currentTarget) onClose(); }} role="presentation">
      <div role="dialog" aria-modal="true" data-testid={testId} className="max-h-[92dvh] w-full max-w-[430px] overflow-y-auto rounded-t-[1.75rem] bg-white px-4 pb-[max(env(safe-area-inset-bottom),1rem)] pt-3 shadow-2xl lg:max-w-[560px] lg:rounded-[1.75rem] lg:px-6 lg:pb-6" dir="rtl">
        <div className="mx-auto mb-3 h-1 w-10 rounded bg-[#DADDF0] lg:hidden" />
        {children}
      </div>
    </div>
  );
}

const field = "h-11 w-full rounded-xl bg-[#F5F7FF] px-3 text-base font-semibold text-[#1a1a32] outline-none ring-1 ring-[#E4E6F5] focus:ring-2 focus:ring-[#7b5cff]";

function EditSheet({ e, setE, busy, onSave, onDelete, onClose }: { e: Editing; setE: (x: Editing) => void; busy: boolean; onSave: () => void; onDelete?: () => void; onClose: () => void }) {
  const set = (p: Partial<Editing>) => setE({ ...e, ...p });
  return (
    <Sheet onClose={onClose} testId="diary-edit">
      <div className="mb-3 flex items-center justify-between">
        <h2 className="text-base font-black text-[#1a1a32]">{e.id ? "עריכת פריט" : "משימה / תזכורת חדשה"}</h2>
        <button type="button" onClick={onClose} aria-label="סגירה" className="rounded-full p-1.5 text-[#6a7090]"><X className="h-5 w-5" /></button>
      </div>
      <div className="flex flex-col gap-3">
        <label className="flex flex-col gap-1">
          <span className="text-xs font-extrabold text-[#4a4080]">כותרת</span>
          <input value={e.title} onChange={x => set({ title: x.target.value })} maxLength={160} className={field} data-testid="diary-title" placeholder="למשל: פגישה עם שלומי" />
        </label>
        <div>
          <span className="text-xs font-extrabold text-[#4a4080]">סוג</span>
          <div className="mt-1 grid grid-cols-4 gap-1.5" role="radiogroup" aria-label="סוג">
            {DIARY_TYPES.map(t => (
              <button key={t} type="button" role="radio" aria-checked={e.type === t} onClick={() => set({ type: t })} data-testid={`diary-type-${t}`}
                className={`rounded-xl px-1 py-2 text-xs font-extrabold ${e.type === t ? "text-white shadow-md" : "bg-[#F5F7FF] text-[#4a4080] ring-1 ring-[#E4E6F5]"}`}
                style={e.type === t ? { background: grad(t) } : undefined}>
                {TYPE_LABEL[t]}
              </button>
            ))}
          </div>
        </div>
        <div className="grid grid-cols-2 gap-2">
          <label className="flex flex-col gap-1">
            <span className="text-xs font-extrabold text-[#4a4080]">תאריך</span>
            <input type="date" value={e.date} onChange={x => x.target.value && set({ date: x.target.value })} className={field} data-testid="diary-date" />
          </label>
          <label className="flex flex-col gap-1">
            <span className="text-xs font-extrabold text-[#4a4080]">שעה (לא חובה)</span>
            <div className="flex gap-1">
              <input type="time" value={e.time} onChange={x => set({ time: x.target.value })} className={field} data-testid="diary-time" />
              {e.time && <button type="button" onClick={() => set({ time: "" })} aria-label="ניקוי שעה" className="rounded-xl px-2 text-[#6a7090]"><X className="h-4 w-4" /></button>}
            </div>
          </label>
        </div>
        <label className="flex flex-col gap-1">
          <span className="text-xs font-extrabold text-[#4a4080]">תזכורת</span>
          <select value={e.remind} onChange={x => set({ remind: x.target.value })} className={field} data-testid="diary-remind">
            {REMIND_PRESETS.map(p => <option key={p.key} value={p.key}>{p.label}</option>)}
          </select>
        </label>
        {e.remind === "custom" && (
          <div className="grid grid-cols-2 gap-2">
            <input type="date" value={e.remindDate} onChange={x => x.target.value && set({ remindDate: x.target.value })} className={field} aria-label="תאריך התזכורת" />
            <input type="time" value={e.remindTime} onChange={x => set({ remindTime: x.target.value || "09:00" })} className={field} aria-label="שעת התזכורת" />
          </div>
        )}
        <label className="flex flex-col gap-1">
          <span className="text-xs font-extrabold text-[#4a4080]">הערות (לא חובה)</span>
          <textarea value={e.notes} onChange={x => set({ notes: x.target.value })} rows={2} maxLength={1000} className="w-full rounded-xl lg:h-32 bg-[#F5F7FF] px-3 py-2 text-base font-semibold outline-none ring-1 ring-[#E4E6F5] focus:ring-2 focus:ring-[#7b5cff]" />
        </label>
        <p className="text-[0.68rem] font-semibold text-[#8b90b0]">התזכורת נשמרת ביומן. התראה לטלפון עדיין לא נשלחת.</p>
        <div className="flex gap-2">
          <button type="button" disabled={busy} onClick={onSave} data-testid="diary-save" className="h-12 flex-1 rounded-xl text-base font-black text-white disabled:opacity-60" style={{ background: ACCENT }}>{busy ? "שומרת…" : "שמירה"}</button>
          {onDelete && <button type="button" onClick={onDelete} aria-label="מחיקה" data-testid="diary-delete" className="flex h-12 w-12 items-center justify-center rounded-xl bg-[#FEF2F2] text-[#DC2626]"><Trash2 className="h-5 w-5" /></button>}
        </div>
      </div>
    </Sheet>
  );
}
