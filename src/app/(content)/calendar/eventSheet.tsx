"use client";

import React, { useEffect, useState } from "react";
import { createPortal } from "react-dom";
import { X, Trash2, Users, Clock, CalendarDays, StickyNote } from "lucide-react";
import { CALENDAR_CATEGORIES, categoryColor } from "@/lib/utils/calendarEvent";
import { cn } from "@/lib/utils";
import { CalendarEventDto, eventColor } from "./calendarUtils";

export const RGB_SWATCHES = [
  "#FF1744", "#FF6D00", "#FFD600", "#00E676", "#00E5FF", "#2979FF", "#651FFF", "#F50057",
];

export interface EventDraft {
  id?: string;
  title: string;
  date: string;
  allDay: boolean;
  startTime: string;
  endTime: string;
  notes: string;
  category: string;
  color: string | null;
  participants: string;
}

export const draftFromEvent = (e: CalendarEventDto): EventDraft => ({
  id: e.id,
  title: e.title,
  date: e.date,
  allDay: !e.startTime,
  startTime: e.startTime ?? "09:00",
  endTime: e.endTime ?? "",
  notes: e.notes ?? "",
  category: e.category,
  color: e.color,
  participants: e.participants != null ? String(e.participants) : "",
});

export const newDraft = (date: string, startTime = "09:00", endTime = "10:00"): EventDraft => ({
  title: "",
  date,
  allDay: false,
  startTime,
  endTime,
  notes: "",
  category: "intro",
  color: null,
  participants: "",
});

interface Props {
  draft: EventDraft | null;
  saving: boolean;
  onClose: () => void;
  onSave: (d: EventDraft) => void;
  onDelete: (id: string) => void;
}

const fieldCls =
  "w-full rounded-2xl border border-[#E2E8F0] bg-white px-4 py-3 text-base font-semibold text-[#0F172A] outline-none transition focus:border-transparent focus:ring-2 focus:ring-[#2979FF]";

export default function EventSheet({ draft, saving, onClose, onSave, onDelete }: Props) {
  const [d, setD] = useState<EventDraft | null>(draft);
  const [confirmDelete, setConfirmDelete] = useState(false);

  useEffect(() => {
    setD(draft);
    setConfirmDelete(false);
  }, [draft]);

  useEffect(() => {
    if (!draft) return;
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && onClose();
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [draft, onClose]);

  if (!d || typeof document === "undefined") return null;
  const set = (patch: Partial<EventDraft>) => setD(prev => (prev ? { ...prev, ...patch } : prev));
  const accent = eventColor({ color: d.color, category: d.category });
  const timeError =
    !d.allDay && d.endTime && d.startTime && d.endTime <= d.startTime
      ? "שעת הסיום חייבת להיות אחרי שעת ההתחלה"
      : "";
  const canSave = d.title.trim().length > 0 && !!d.date && !timeError && !saving;

  return createPortal(
    <div className="fixed inset-0 z-[70] flex items-end justify-center md:items-center" dir="rtl">
      <button
        aria-label="סגירה"
        className="absolute inset-0 bg-[#050816]/60 backdrop-blur-sm"
        onClick={onClose}
      />
      <form
        onSubmit={e => {
          e.preventDefault();
          if (canSave) onSave(d);
        }}
        className="relative max-h-[92vh] w-full overflow-y-auto rounded-t-[2rem] bg-[#F8FAFF] pb-[max(env(safe-area-inset-bottom),16px)] shadow-2xl md:max-w-lg md:rounded-[2rem]"
      >
        <div className="rgb-bar h-1.5 w-full rounded-t-[2rem]" />
        <div className="mx-auto mt-2 h-1.5 w-12 rounded-full bg-[#CBD5E1] md:hidden" />
        <div className="flex items-center justify-between px-5 pt-3">
          <h2 className="text-xl font-extrabold text-[#0F172A]">{d.id ? "עריכת אירוע" : "אירוע חדש"}</h2>
          <button type="button" onClick={onClose} className="rounded-full p-2 text-[#64748B] hover:bg-[#E2E8F0]" aria-label="סגירה">
            <X className="h-5 w-5" />
          </button>
        </div>

        <div className="flex flex-col gap-4 px-5 pt-4">
          <div className="relative">
            <span className="absolute inset-y-2 right-0 w-1.5 rounded-full" style={{ background: accent, boxShadow: `0 0 12px ${accent}` }} />
            <input
              autoFocus={!d.id}
              value={d.title}
              onChange={e => set({ title: e.target.value })}
              placeholder="שם הפעילות"
              maxLength={200}
              className="w-full border-b-2 border-[#E2E8F0] bg-transparent py-2 pr-4 text-2xl font-extrabold text-[#0F172A] outline-none placeholder:text-[#94A3B8] focus:border-[#2979FF]"
            />
          </div>

          <label className="flex flex-col gap-1.5">
            <span className="flex items-center gap-1.5 text-sm font-bold text-[#475569]"><CalendarDays className="h-4 w-4" />תאריך</span>
            <input type="date" required value={d.date} onChange={e => set({ date: e.target.value })} className={fieldCls} />
          </label>

          <div className="flex items-center justify-between rounded-2xl bg-white px-4 py-3 ring-1 ring-[#E2E8F0]">
            <span className="flex items-center gap-1.5 text-sm font-bold text-[#475569]"><Clock className="h-4 w-4" />כל היום</span>
            <button
              type="button"
              role="switch"
              aria-checked={d.allDay}
              onClick={() => set({ allDay: !d.allDay })}
              className={cn("relative h-7 w-12 rounded-full transition", d.allDay ? "rgb-bg" : "bg-[#CBD5E1]")}
            >
              <span className={cn("absolute top-1 h-5 w-5 rounded-full bg-white shadow transition-all", d.allDay ? "right-6" : "right-1")} />
            </button>
          </div>

          {!d.allDay && (
            <div className="grid grid-cols-2 gap-3">
              <label className="flex flex-col gap-1.5">
                <span className="text-sm font-bold text-[#475569]">התחלה</span>
                <input type="time" required value={d.startTime} onChange={e => set({ startTime: e.target.value })} className={fieldCls} dir="ltr" />
              </label>
              <label className="flex flex-col gap-1.5">
                <span className="text-sm font-bold text-[#475569]">סיום</span>
                <input type="time" value={d.endTime} onChange={e => set({ endTime: e.target.value })} className={fieldCls} dir="ltr" />
              </label>
              {timeError && <p className="col-span-2 text-sm font-bold text-[#E11D48]">{timeError}</p>}
            </div>
          )}

          <div className="flex flex-col gap-2">
            <span className="text-sm font-bold text-[#475569]">סוג פעילות</span>
            <div className="flex flex-wrap gap-2">
              {CALENDAR_CATEGORIES.map(c => {
                const active = d.category === c.key;
                return (
                  <button
                    type="button"
                    key={c.key}
                    onClick={() => set({ category: c.key, color: null })}
                    className={cn(
                      "flex items-center gap-2 rounded-full px-3.5 py-2 text-sm font-bold transition",
                      active ? "text-white" : "bg-white text-[#334155] ring-1 ring-[#E2E8F0]",
                    )}
                    style={active ? { background: c.color, boxShadow: `0 4px 14px ${c.color}66` } : undefined}
                  >
                    {!active && <span className="h-2.5 w-2.5 rounded-full" style={{ background: c.color }} />}
                    {c.label}
                  </button>
                );
              })}
            </div>
          </div>

          <div className="flex flex-col gap-2">
            <span className="text-sm font-bold text-[#475569]">צבע</span>
            <div className="flex flex-wrap gap-2.5">
              <button
                type="button"
                onClick={() => set({ color: null })}
                className={cn("h-9 rounded-full px-3 text-xs font-bold ring-1 ring-[#E2E8F0]", !d.color ? "bg-[#0F172A] text-white" : "bg-white text-[#334155]")}
              >
                לפי סוג
              </button>
              {RGB_SWATCHES.map(c => (
                <button
                  type="button"
                  key={c}
                  aria-label={`צבע ${c}`}
                  onClick={() => set({ color: c })}
                  className={cn("h-9 w-9 rounded-full transition", d.color === c ? "scale-110 ring-[3px] ring-white" : "")}
                  style={{ background: c, boxShadow: d.color === c ? `0 0 0 2px ${c}, 0 0 16px ${c}` : `0 2px 6px ${c}55` }}
                />
              ))}
            </div>
          </div>

          <label className="flex flex-col gap-1.5">
            <span className="flex items-center gap-1.5 text-sm font-bold text-[#475569]"><Users className="h-4 w-4" />מספר משתתפים</span>
            <input
              type="number"
              inputMode="numeric"
              min={0}
              value={d.participants}
              onChange={e => set({ participants: e.target.value })}
              placeholder="לא חובה"
              className={fieldCls}
            />
          </label>

          <label className="flex flex-col gap-1.5">
            <span className="flex items-center gap-1.5 text-sm font-bold text-[#475569]"><StickyNote className="h-4 w-4" />הערות</span>
            <textarea
              rows={3}
              value={d.notes}
              onChange={e => set({ notes: e.target.value })}
              placeholder="לא חובה"
              className={cn(fieldCls, "resize-none")}
            />
          </label>
        </div>

        <div className="sticky bottom-0 mt-5 flex items-center gap-3 bg-[#F8FAFF] px-5 pb-2 pt-3">
          <button
            type="submit"
            disabled={!canSave}
            className="rgb-bg flex-1 rounded-2xl py-3.5 text-base font-extrabold text-white shadow-lg transition disabled:opacity-40"
          >
            {saving ? "שומר..." : d.id ? "שמירת שינויים" : "הוספה ליומן"}
          </button>
          {d.id &&
            (confirmDelete ? (
              <button
                type="button"
                onClick={() => onDelete(d.id!)}
                disabled={saving}
                className="rounded-2xl bg-[#E11D48] px-4 py-3.5 text-sm font-extrabold text-white"
              >
                למחוק?
              </button>
            ) : (
              <button
                type="button"
                onClick={() => setConfirmDelete(true)}
                className="rounded-2xl bg-white p-3.5 text-[#E11D48] ring-1 ring-[#FECDD3]"
                aria-label="מחיקה"
              >
                <Trash2 className="h-5 w-5" />
              </button>
            ))}
        </div>
      </form>
    </div>,
    document.body,
  );
}

export { categoryColor };
