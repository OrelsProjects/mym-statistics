"use client";

import React, { useEffect } from "react";
import { createPortal } from "react-dom";
import { X, Cloud, Clock, Users, UserRound, CalendarDays, Lock } from "lucide-react";
import { CALENDAR_CATEGORIES } from "@/lib/utils/calendarEvent";
import { CalendarEventDto, HE_MONTHS, HE_WEEKDAYS_LONG, eventColor, fromKey } from "./calendarUtils";

/** Read-only details of an activity that comes from SCUBACLOUD. */
export default function ScubaEventSheet({ event, onClose }: { event: CalendarEventDto | null; onClose: () => void }) {
  useEffect(() => {
    if (!event) return;
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && onClose();
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [event, onClose]);

  if (!event || typeof document === "undefined") return null;
  const c = eventColor(event);
  const cat = CALENDAR_CATEGORIES.find(x => x.key === event.category);
  const d = fromKey(event.date);
  const names = event.names ?? [];
  const instructors = event.instructors ?? [];

  return createPortal(
    <div className="fixed inset-0 z-[70] flex items-end justify-center md:items-center" dir="rtl">
      <button aria-label="סגירה" className="absolute inset-0 bg-[#050816]/60 backdrop-blur-sm" onClick={onClose} />
      <div className="relative max-h-[88vh] w-full overflow-y-auto rounded-t-[2rem] bg-[#F8FAFF] pb-[max(env(safe-area-inset-bottom),20px)] shadow-2xl md:max-w-lg md:rounded-[2rem]">
        <div className="h-1.5 w-full rounded-t-[2rem]" style={{ background: c, boxShadow: `0 0 18px ${c}` }} />
        <div className="mx-auto mt-2 h-1.5 w-12 rounded-full bg-[#CBD5E1] md:hidden" />
        <div className="flex items-start justify-between gap-3 px-5 pt-3">
          <div className="min-w-0">
            <span className="inline-flex items-center gap-1 rounded-full bg-[#070B1A] px-2.5 py-1 text-[11px] font-extrabold text-white">
              <Cloud className="h-3.5 w-3.5" strokeWidth={2.75} /> SCUBACLOUD
            </span>
            <h2 className="mt-2 text-2xl font-black leading-tight text-[#0F172A]">{event.title}</h2>
            {cat && (
              <span className="mt-1 inline-flex items-center gap-1.5 text-sm font-bold text-[#475569]">
                <span className="h-2.5 w-2.5 rounded-full" style={{ background: cat.color, boxShadow: `0 0 8px ${cat.color}` }} />
                {cat.label}
              </span>
            )}
          </div>
          <button onClick={onClose} className="rounded-full p-2 text-[#64748B] hover:bg-[#E2E8F0]" aria-label="סגירה">
            <X className="h-5 w-5" />
          </button>
        </div>

        <div className="mt-4 grid grid-cols-2 gap-2.5 px-5">
          <Info icon={<CalendarDays className="h-4 w-4" />} label="תאריך" value={`${HE_WEEKDAYS_LONG[d.getDay()]}, ${d.getDate()} ב${HE_MONTHS[d.getMonth()]}`} />
          <Info icon={<Clock className="h-4 w-4" />} label="שעת הגעה" value={event.startTime ?? "לא צוינה"} />
          <Info icon={<Users className="h-4 w-4" />} label="משתתפים" value={String(event.participants ?? 0)} />
          <Info icon={<UserRound className="h-4 w-4" />} label="מדריך" value={instructors.length ? instructors.join(", ") : "לא נקבע"} />
        </div>

        {names.length > 0 && (
          <div className="mt-4 px-5">
            <p className="mb-2 text-sm font-bold text-[#475569]">רשימת משתתפים</p>
            <div className="flex flex-wrap gap-1.5">
              {names.map(n => (
                <span key={n} className="rounded-full bg-white px-3 py-1 text-sm font-semibold text-[#0F172A] ring-1 ring-[#E2E8F0]">
                  {n}
                </span>
              ))}
            </div>
          </div>
        )}

        <p className="mx-5 mt-5 flex items-center gap-2 rounded-2xl bg-[#EEF4FF] px-4 py-3 text-sm font-semibold text-[#334155]">
          <Lock className="h-4 w-4 shrink-0" />
          נמשך מהזמנות SCUBACLOUD לקריאה בלבד. כדי לשנות, עושים זאת ב-SCUBACLOUD.
        </p>
      </div>
    </div>,
    document.body,
  );
}

function Info({ icon, label, value }: { icon: React.ReactNode; label: string; value: string }) {
  return (
    <div className="rounded-2xl bg-white px-3.5 py-3 ring-1 ring-[#E2E8F0]">
      <p className="flex items-center gap-1.5 text-xs font-bold text-[#64748B]">{icon}{label}</p>
      <p className="mt-1 text-base font-extrabold text-[#0F172A]">{value}</p>
    </div>
  );
}
