"use client";

import React, { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { createPortal } from "react-dom";
import Link from "next/link";
import { ChevronRight, Phone } from "lucide-react";
import { Rubik } from "next/font/google";
import type { PublicCourseEvent } from "@/lib/welcomeChat/courseCalendar";
import type { DiveDay } from "@/lib/deepsiam/calendarDives";
import type { CourseDay } from "@/lib/deepsiam/calendarCourses";
import { calendarClock, courseStartVisible, dayIsPast, drawerShowsCategory, visibleCourseEvents, visibleDiveDays } from "./calendarVisibility";
import { CAL_CATS, CAT_COLOR, CAT_NAME, metaOf, type CalCat } from "./courseMeta";
import { remainingSpotsLabel, remainingSpotsTone } from "./remainingSpots";
import "./calendar.css";

const rubik = Rubik({ subsets: ["hebrew", "latin"], weight: ["400", "500", "700", "800", "900"] });

const DAY = 86_400_000;
const WA = "972542444505";
const FULL = ["ראשון", "שני", "שלישי", "רביעי", "חמישי", "שישי", "שבת"];
const MON = ["ינואר", "פברואר", "מרץ", "אפריל", "מאי", "יוני", "יולי", "אוגוסט", "ספטמבר", "אוקטובר", "נובמבר", "דצמבר"];
const DOW = "אבגדהוש";
type Slot = { time: string; free: number | null };
type Ev = { s: number; e: number; k: string; id: string; times?: string[]; slots?: Slot[] };

const isoOf = (t: number) => new Date(t).toISOString().slice(0, 10);
const monthBounds = (month: number) => {
  const y = Math.floor(month / 12);
  const mo = month % 12;
  const from = new Date(Date.UTC(y, mo, 1)).toISOString().slice(0, 10);
  const to = new Date(Date.UTC(y, mo + 1, 0)).toISOString().slice(0, 10);
  return { from, to };
};

const T = (s: string) => Date.UTC(+s.slice(0, 4), +s.slice(5, 7) - 1, +s.slice(8, 10));
const dm = (t: number) => {
  const d = new Date(t);
  return d.getUTCDate() + "." + (d.getUTCMonth() + 1);
};
const fl = (t: number) => "יום " + FULL[new Date(t).getUTCDay()] + " " + dm(t);
const len = (n: number) => (n === 1 ? "יום אחד" : n === 2 ? "יומיים" : n + " ימים");
const rng = (v: Ev) => {
  const n = (v.e - v.s) / DAY;
  return (n > 1 ? dm(v.s) + " - " + dm(v.e - DAY) : dm(v.s)) + " · " + len(n);
};
const waHref = (text: string) => "https://wa.me/" + WA + "?text=" + encodeURIComponent(text);

function WhatsAppIcon() {
  return (
    <svg width="20" height="20" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
      <path d="M17.47 14.38c-.3-.15-1.76-.87-2.03-.97-.27-.1-.47-.15-.67.15-.2.3-.77.97-.94 1.17-.17.2-.35.22-.65.07-.3-.15-1.26-.46-2.4-1.48-.89-.79-1.49-1.77-1.66-2.07-.17-.3-.02-.46.13-.61.13-.13.3-.35.45-.52.15-.17.2-.3.3-.5.1-.2.05-.37-.02-.52-.08-.15-.67-1.62-.92-2.22-.24-.58-.49-.5-.67-.51h-.57c-.2 0-.52.07-.79.37-.27.3-1.04 1.02-1.04 2.48 0 1.46 1.07 2.88 1.21 3.07.15.2 2.1 3.2 5.08 4.49.71.31 1.26.49 1.69.63.71.23 1.36.19 1.87.12.57-.09 1.76-.72 2.01-1.41.25-.7.25-1.29.17-1.41-.07-.13-.27-.2-.57-.35zM12.05 21.5h-.01a9.4 9.4 0 0 1-4.8-1.32l-.34-.2-3.57.94.95-3.48-.22-.36a9.43 9.43 0 0 1-1.44-5.02c0-5.21 4.24-9.45 9.46-9.45 2.52 0 4.9.99 6.68 2.77a9.4 9.4 0 0 1 2.76 6.69c0 5.21-4.24 9.45-9.45 9.45zm8.04-17.5A11.3 11.3 0 0 0 12.05.67C5.78.67.68 5.77.68 12.04c0 2 .52 3.96 1.52 5.68L.58 23.33l5.74-1.5a11.3 11.3 0 0 0 5.72 1.46h.01c6.27 0 11.37-5.1 11.37-11.37 0-3.04-1.18-5.89-3.33-8.04z" />
    </svg>
  );
}

function ArrR() {
  return (
    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" aria-hidden="true">
      <path d="M9 6l6 6-6 6" />
    </svg>
  );
}
function ArrL() {
  return (
    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" aria-hidden="true">
      <path d="M15 6l-6 6 6 6" />
    </svg>
  );
}
function Chev() {
  return (
    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="#9aa9b5" strokeWidth="2" aria-hidden="true">
      <path d="M15 6l-6 6 6 6" />
    </svg>
  );
}
function Check() {
  return (
    <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="#2e5763" strokeWidth="2.4" aria-hidden="true">
      <path d="M5 12l5 5L20 7" />
    </svg>
  );
}
function CloseIco() {
  return (
    <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" aria-hidden="true">
      <path d="M6 6l12 12M18 6L6 18" />
    </svg>
  );
}

export default function CourseCalendar({
  todayIso,
  nowIso,
  events,
  synced,
}: {
  todayIso: string;
  nowIso: string;
  events: PublicCourseEvent[];
  synced: boolean;
}) {
  const [nowMs, setNowMs] = useState(() => Date.parse(nowIso));
  const clock = calendarClock(new Date(nowMs));
  const today = T(clock.date || todayIso);
  const [dives, setDives] = useState<DiveDay[]>([]);
  const [divesSynced, setDivesSynced] = useState(false);
  const [courseDays, setCourseDays] = useState<CourseDay[]>([]);
  const EV = useMemo<Ev[]>(() => {
    const seen = new Set<string>();
    const courseSlots = new Map(courseDays.map(day => [day.k + "|" + day.date, day]));
    const courses = visibleCourseEvents(events, clock).flatMap(e => {
      const id = e.k + "|" + e.s;
      if (seen.has(id)) return [];
      seen.add(id);
      const live = courseSlots.get(id);
      const slots = live?.slots?.filter(slot => courseStartVisible({ k: e.k, s: e.s, startTime: slot.time }, clock));
      const times = slots?.map(slot => slot.time);
      return [{ s: T(e.s), e: T(e.e), k: e.k, id, times: times?.length ? times : undefined, slots: slots?.length ? slots : undefined }];
    });
    const diveEvents = visibleDiveDays(dives, clock).flatMap(d => {
      const id = d.activity + "|" + d.date;
      if (seen.has(id)) return [];
      seen.add(id);
      const seenTimes = new Set<string>();
      const slots = (d.slots?.length ? d.slots : Array.from(new Set(d.times)).map(time => ({ time, free: null }))).filter(slot => {
        if (seenTimes.has(slot.time)) return false;
        seenTimes.add(slot.time);
        return true;
      });
      const times = slots.map(slot => slot.time);
      return [{ s: T(d.date), e: T(d.date) + DAY, k: d.activity, id, times, slots }];
    });
    return [...courses, ...diveEvents].sort((a, b) => a.s - b.s || a.k.localeCompare(b.k));
  }, [events, dives, courseDays, clock.date, clock.time]);
  const cats = CAL_CATS;
  const m0 = useMemo(() => {
    const d = new Date(today);
    return d.getUTCFullYear() * 12 + d.getUTCMonth();
  }, [today]);
  const mMax = useMemo(() => {
    const last = EV.reduce((a, v) => {
      const d = new Date(v.s);
      return Math.max(a, d.getUTCFullYear() * 12 + d.getUTCMonth());
    }, m0);
    return Math.min(last, m0 + 6);
  }, [EV, m0]);

  const initialDay = useMemo(() => {
    if (EV.some(v => v.s === today)) return today;
    const nx = EV.find(v => v.s >= today);
    return nx ? nx.s : today;
  }, [EV, today]);
  const initialMonth = useMemo(() => {
    const d = new Date(initialDay);
    return d.getUTCFullYear() * 12 + d.getUTCMonth();
  }, [initialDay]);

  const [month, setMonth] = useState(initialMonth);
  const [day, setDay] = useState(initialDay);
  const [filter, setFilter] = useState<"all" | CalCat>("all");
  const [sel, setSel] = useState<string | null>(null);
  const [portalReady, setPortalReady] = useState(false);
  const rootRef = useRef<HTMLDivElement>(null);
  const calRef = useRef<HTMLDivElement>(null);
  const sideRef = useRef<HTMLElement>(null);
  const closeRef = useRef<HTMLButtonElement>(null);
  const lastFocus = useRef<HTMLElement | null>(null);
  const spyLock = useRef(0);
  const stripRef = useRef<HTMLDivElement>(null);

  const vis = useMemo(() => EV.filter(v => filter === "all" || metaOf(v.k).c === filter), [EV, filter]);
  const selected = sel ? EV.find(v => v.id === sel && (v.times || courseStartVisible({ k: v.k, s: isoOf(v.s) }, clock) || v.s < today)) ?? null : null;
  const y = Math.floor(month / 12);
  const mo = month % 12;

  const closeSel = useCallback(() => {
    setSel(null);
    document.documentElement.style.overflow = "";
    lastFocus.current?.focus?.();
  }, []);

  const openSel = useCallback((id: string) => {
    lastFocus.current = document.activeElement as HTMLElement;
    setSel(id);
  }, []);

  useEffect(() => {
    setPortalReady(true);
  }, []);

  useEffect(() => {
    const tick = () => setNowMs(Date.now());
    tick();
    const id = window.setInterval(tick, 30_000);
    const onVisible = () => {
      if (document.visibilityState === "visible") tick();
    };
    document.addEventListener("visibilitychange", onVisible);
    return () => {
      window.clearInterval(id);
      document.removeEventListener("visibilitychange", onVisible);
    };
  }, []);

  useEffect(() => {
    const { from, to } = monthBounds(month);
    const start = from < clock.date ? clock.date : from;
    if (start > to) {
      setDives([]);
      setCourseDays([]);
      return;
    }
    let cancelled = false;
    fetch("/api/deepsiam/calendar-dives?from=" + start + "&to=" + to)
      .then(res => res.json())
      .then((data: { ok?: boolean; days?: DiveDay[]; synced?: boolean }) => {
        if (cancelled) return;
        setDives(Array.isArray(data.days) ? data.days : []);
        setDivesSynced(!!data.synced);
      })
      .catch(() => {
        if (!cancelled) {
          setDives([]);
          setDivesSynced(false);
        }
      });
    fetch("/api/deepsiam/calendar-courses?from=" + start + "&to=" + to)
      .then(res => res.json())
      .then((data: { ok?: boolean; days?: CourseDay[] }) => {
        if (cancelled) return;
        setCourseDays(Array.isArray(data.days) ? data.days : []);
      })
      .catch(() => {
        if (!cancelled) setCourseDays([]);
      });
    return () => {
      cancelled = true;
    };
  }, [month, clock.date]);

  useEffect(() => {
    if (!sel) return;
    document.documentElement.style.overflow = "hidden";
    closeRef.current?.focus();
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") closeSel();
    };
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("keydown", onKey);
      document.documentElement.style.overflow = "";
    };
  }, [sel, closeSel]);

  const markStrip = useCallback((t: number, smooth: boolean) => {
    const s = stripRef.current;
    if (!s) return;
    const c = s.querySelector<HTMLElement>('[data-sd="' + t + '"]');
    if (!c) return;
    const sr = s.getBoundingClientRect();
    const cr = c.getBoundingClientRect();
    s.scrollBy({ left: cr.left + cr.width / 2 - (sr.left + sr.width / 2), behavior: smooth ? "smooth" : "auto" });
  }, []);

  const topOff = useCallback(() => {
    const root = rootRef.current;
    let el = document.elementFromPoint(window.innerWidth / 2, 2);
    while (el && el !== document.body && el !== document.documentElement) {
      if (root?.contains(el)) return null;
      const p = getComputedStyle(el).position;
      if (p === "fixed" || p === "sticky") {
        const r = el.getBoundingClientRect();
        return r.top <= 2 ? Math.max(0, Math.round(r.bottom)) : 0;
      }
      el = el.parentElement;
    }
    return 0;
  }, []);

  const syncTop = useCallback(() => {
    const o = topOff();
    if (o !== null) rootRef.current?.style.setProperty("--ddc-top", o + "px");
    return o ?? 0;
  }, [topOff]);

  const goDay = useCallback(
    (t: number) => {
      const cal = calRef.current;
      if (!cal) return;
      const gs = Array.from(cal.querySelectorAll<HTMLElement>(".ddc-g"));
      const g = gs.find(x => +(x.dataset.g || 0) >= t) || gs[gs.length - 1];
      if (!g) return;
      const next = +(g.dataset.g || t);
      setDay(next);
      markStrip(next, true);
      spyLock.current = Date.now() + 900;
      const s = stripRef.current;
      const off = syncTop();
      window.scrollTo({
        top: g.getBoundingClientRect().top + window.pageYOffset - off - (s?.offsetHeight || 0) - 14,
        behavior: "smooth",
      });
    },
    [markStrip, syncTop],
  );

  useEffect(() => {
    markStrip(day, false);
  }, [day, month, filter, markStrip]);

  useEffect(() => {
    let spyQ = false;
    const onScroll = () => {
      if (window.innerWidth >= 768 || spyQ) return;
      spyQ = true;
      requestAnimationFrame(() => {
        spyQ = false;
        syncTop();
        if (Date.now() < spyLock.current) return;
        const s = stripRef.current;
        const cal = calRef.current;
        if (!s || !cal) return;
        const line = s.getBoundingClientRect().bottom + 20;
        let bestG = "";
        cal.querySelectorAll<HTMLElement>(".ddc-g").forEach(g => {
          if (g.getBoundingClientRect().top <= line) bestG = g.dataset.g || "";
        });
        if (bestG && +bestG !== day) {
          const next = +bestG;
          setDay(next);
          markStrip(next, true);
        }
      });
    };
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, [day, markStrip, syncTop]);

  const pickDay = (t: number) => {
    setDay(t);
    const dd = new Date(t);
    const mm = dd.getUTCFullYear() * 12 + dd.getUTCMonth();
    if (mm !== month && mm >= m0 && mm <= mMax) setMonth(mm);
    if (window.innerWidth < 1120) sideRef.current?.scrollIntoView({ behavior: "smooth", block: "start" });
  };

  const startOf = (t: number) => (dayIsPast(isoOf(t), clock) ? [] : vis.filter(v => v.s === t && courseStartVisible({ k: v.k, s: isoOf(v.s) }, clock)));
  const ongoing = (t: number) => (dayIsPast(isoOf(t), clock) ? [] : vis.filter(v => v.s < t && v.e > t));

  const first = Date.UTC(y, mo, 1);
  const dim = new Date(Date.UTC(y, mo + 1, 0)).getUTCDate();
  const g0 = first - new Date(first).getUTCDay() * DAY;
  const cells = Math.ceil((new Date(first).getUTCDay() + dim) / 7) * 7;
  const fromMob = Math.max(first, today);

  const stDay = startOf(day);
  const ogDay = ongoing(day);
  const dSel = new Date(day);
  const nextAfter = vis.find(v => v.s > day);

  const help = (
    <div className="ddc-help">
      <b>לא מוצאים מועד שמתאים?</b>
      <span>ספרו לנו מתי נוח לכם, ונמצא יחד את הקורס הקרוב.</span>
      <a className="ddc-wa" href={waHref("היי, אשמח לעזרה במציאת מועד לקורס צלילה")} target="_blank" rel="noopener">
        <WhatsAppIcon />
        שאלה בוואטסאפ
      </a>
    </div>
  );

  const legend = (
    <div className="ddc-leg">
      {cats.map(c => (
        <span key={c}>
          <i style={{ background: CAT_COLOR[c] }} />
          {CAT_NAME[c]}
        </span>
      ))}
      {synced || divesSynced ? (
        <span className="sync">
          <i />
          מסונכרן עם יומן הקורסים של דיפ סיאם
        </span>
      ) : (
        <span className="sync">היומן לא זמין כרגע</span>
      )}
    </div>
  );

  const filters = (
    <div className="ddc-fs">
      <button type="button" className="ddc-f" data-f="all" aria-pressed={filter === "all"} onClick={() => setFilter("all")}>
        הכל
      </button>
      {cats.map(c => (
        <button key={c} type="button" className="ddc-f" data-f={c} aria-pressed={filter === c} onClick={() => setFilter(c)}>
          {CAT_NAME[c]}
        </button>
      ))}
    </div>
  );

  const head = (
    <div className="ddc-head">
      <div className="ddc-mt">
        <h2>{MON[mo]}</h2>
        <span>{y}</span>
      </div>
      <div className="ddc-ctl">
        {filters}
        <button type="button" className="ddc-nav prev" aria-label="החודש הקודם" disabled={month <= m0} onClick={() => month > m0 && setMonth(month - 1)}>
          <ArrR />
        </button>
        <button type="button" className="ddc-nav next" aria-label="החודש הבא" disabled={month >= mMax} onClick={() => month < mMax && setMonth(month + 1)}>
          <ArrL />
        </button>
      </div>
    </div>
  );

  const slotChips = (slots: Slot[] | undefined, times: string[] | undefined) => {
    const list = slots?.length ? slots : (times ?? []).map(time => ({ time, free: null }));
    if (!list.length) return null;
    return (
      <span className="ddc-slots">
        {list.map(slot => {
          const label = remainingSpotsLabel(slot.free);
          const tone = remainingSpotsTone(slot.free);
          return (
            <span key={slot.time} className={"ddc-slot" + (tone ? " " + tone : "")}>
              <b>{slot.time}</b>
              {label ? <em>{label}</em> : null}
            </span>
          );
        })}
      </span>
    );
  };

  const courseRow = (v: Ev, withChev: boolean) => {
    const c = metaOf(v.k);
    return (
      <div key={v.id} className="ddc-card">
        <button type="button" className="ddc-row" data-id={v.id} onClick={() => openSel(v.id)}>
          <img decoding="async" src={c.img} alt={c.t} loading="lazy" />
          <span className="t">
            <b>{c.t}</b>
            {v.slots?.length || v.times?.length ? slotChips(v.slots, v.times) : <small>{rng(v)}</small>}
            {c.p ? <em>החל מ-{c.p} · לזכאי הנחה</em> : null}
          </span>
          <span className="bar" style={{ background: CAT_COLOR[c.c] }} />
          {withChev ? <Chev /> : null}
        </button>
        <a className="ddc-card-buy" href={c.buy}>
          לרכישה
        </a>
      </div>
    );
  };

  const selMeta = selected ? metaOf(selected.k) : null;
  const past = selected ? selected.s < today : false;
  const nextSame = selected ? EV.find(x => x.k === selected.k && x.s >= today) : undefined;
  const oneDay = selected ? (selected.e - selected.s) / DAY === 1 : false;

  return (
    <div className={"ddc-page " + rubik.className} dir="rtl" ref={rootRef} id="dd-cal">
      <div className="cal-top">
        <header className="cal-nav">
          <Link href="/deepsiam" className="cal-brand">
            <img src="/images/logo-deepsiam.svg" alt="Deep Siam" width={280} height={80} />
            <span>מועדון צלילה דיפ סיאם</span>
          </Link>
          <div className="cal-actions">
            <Link href="/deepsiam" className="cal-back">
              <ChevronRight className="h-4 w-4" aria-hidden />
              חזרה לדיפ סיאם
            </Link>
            <a className="cal-dot phone" href="tel:0542444505" aria-label="טלפון">
              <Phone className="h-4 w-4" aria-hidden />
            </a>
            <a className="cal-dot wa" href={"https://wa.me/" + WA} aria-label="WhatsApp">
              <WhatsAppIcon />
            </a>
          </div>
        </header>
      </div>

      <div className="ddc">
        <div className="ddc-hero">
          <img className="ddc-hero-img" src="/deepsiam/calendar/hero.jpg" alt="" />
          <div className="ddc-wrap ddc-hero-in">
            <span className="ddc-pill">חוף אלמוג, אילת</span>
            <h1>יומן הפעילות שלנו</h1>
            <p>לוחצים על יום כדי לראות מה קורה בו, ועל קורס כדי לראות פרטים ולהירשם.</p>
          </div>
        </div>

        <div className="ddc-body">
          <div className="ddc-wrap ddc-grid2">
            <div className="ddc-cal" ref={calRef}>
              {head}

              <div className="ddc-desk">
                <div className="ddc-dow">
                  {FULL.map(d => (
                    <span key={d}>יום {d}</span>
                  ))}
                </div>
                <div className="ddc-days">
                  {Array.from({ length: cells }, (_, i) => {
                    const t = g0 + i * DAY;
                    const d = new Date(t);
                    const inM = d.getUTCMonth() === mo;
                    const st = startOf(t);
                    const og = ongoing(t);
                    const cl = "ddc-d" + (inM ? "" : " out") + (t === day ? " sel" : "") + (t === today ? " today" : "") + (t < today ? " past" : "");
                    return (
                      <div
                        key={t}
                        className={cl}
                        role="button"
                        tabIndex={0}
                        data-day={t}
                        aria-label={fl(t) + (st.length ? ", " + st.length + " קורסים מתחילים" : "")}
                        onClick={() => pickDay(t)}
                        onKeyDown={e => {
                          if (e.key === "Enter" || e.key === " ") {
                            e.preventDefault();
                            pickDay(t);
                          }
                        }}
                      >
                        <div className="ddc-dt">
                          <span className="ddc-n">{d.getUTCDate()}</span>
                          <span className="ddc-dots">
                            {og.slice(0, 5).map(v => (
                              <i key={v.id} style={{ background: CAT_COLOR[metaOf(v.k).c] }} />
                            ))}
                          </span>
                        </div>
                        <div className="ddc-caps">
                          {st.slice(0, 3).map(v => {
                            const c = metaOf(v.k);
                            return (
                              <button
                                key={v.id}
                                type="button"
                                className="ddc-cap"
                                data-id={v.id}
                                style={{ background: CAT_COLOR[c.c] }}
                                onClick={e => {
                                  e.stopPropagation();
                                  setDay(v.s);
                                  openSel(v.id);
                                }}
                              >
                                {c.s}
                              </button>
                            );
                          })}
                          {st.length > 3 ? <span className="ddc-more">+{st.length - 3} נוספים</span> : null}
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>

              <div className="ddc-mob">
                <div className="ddc-strip" role="tablist" aria-label="ימי החודש" ref={stripRef}>
                  {Array.from({ length: dim }, (_, i) => {
                    const t = first + i * DAY;
                    const st = startOf(t);
                    const empty = !(st.length && t >= fromMob);
                    return (
                      <button
                        key={t}
                        type="button"
                        className={"ddc-sd" + (empty ? " empty" : "") + (t === day ? " sel" : "") + (t === today ? " today" : "")}
                        data-sd={t}
                        aria-label={fl(t) + (st.length ? ", " + st.length + " קורסים" : "")}
                        onClick={() => goDay(t)}
                      >
                        <small>{DOW.charAt(new Date(t).getUTCDay())}׳</small>
                        <b>{i + 1}</b>
                        <span className="ddc-dots">
                          {st.slice(0, 3).map(v => (
                            <i key={v.id} style={{ background: CAT_COLOR[metaOf(v.k).c] }} />
                          ))}
                        </span>
                      </button>
                    );
                  })}
                </div>
                <div className="ddc-ag">
                  {Array.from({ length: dim }, (_, i) => first + i * DAY)
                    .filter(t => startOf(t).length && t >= fromMob)
                    .map(t => (
                      <div className="ddc-g" data-g={t} key={t}>
                        <h4>
                          {fl(t)}
                          {t === today ? <em>היום</em> : null}
                        </h4>
                        {startOf(t).map(v => courseRow(v, true))}
                      </div>
                    ))}
                  {!Array.from({ length: dim }, (_, i) => first + i * DAY).some(t => startOf(t).length && t >= fromMob) ? (
                    <p className="ddc-none ddc-empty">אין פעילות שמתחילה בהמשך החודש.</p>
                  ) : null}
                </div>
              </div>

              {legend}
            </div>

            <aside className="ddc-side" ref={sideRef}>
              <div className="ddc-side-desk">
                <div className="ddc-sh">
                  <span className="ddc-big">
                    <b>{dSel.getUTCDate()}</b>
                    <small>{MON[dSel.getUTCMonth()]}</small>
                  </span>
                  <span>
                    <strong>יום {FULL[dSel.getUTCDay()]}</strong>
                    <em>{stDay.length + ogDay.length ? stDay.length + " מתחילים · " + ogDay.length + " ממשיכים" : "אין פעילות ביום הזה"}</em>
                  </span>
                </div>
                {stDay.length ? (
                  <div className="ddc-list">
                    <span className="ddc-lbl">פעילות ביום הזה</span>
                    {stDay.map(v => courseRow(v, false))}
                  </div>
                ) : null}
                {ogDay.length ? (
                  <div className="ddc-list" style={{ gap: 0 }}>
                    <span className="ddc-lbl" style={{ color: "#4a5a69", marginBottom: 4 }}>
                      ממשיכים במים
                    </span>
                    {ogDay.map(v => {
                      const c = metaOf(v.k);
                      return (
                        <button key={v.id} type="button" className="ddc-og" data-id={v.id} onClick={() => openSel(v.id)}>
                          <i style={{ background: CAT_COLOR[c.c] }} />
                          <b>{c.s}</b>
                          <small>עד {dm(v.e - DAY)}</small>
                        </button>
                      );
                    })}
                  </div>
                ) : null}
                {!stDay.length && !ogDay.length ? (
                  <p className="ddc-none">{nextAfter ? "הפעילות הבאה מתחילה ב" + fl(nextAfter.s) + "." : "אין עדיין מועדים בהמשך."}</p>
                ) : null}
                {help}
              </div>
              <div className="ddc-side-mob">{help}</div>
            </aside>
          </div>
        </div>

        {portalReady && selected && selMeta
          ? createPortal(
              <div className={"ddc " + rubik.className} dir="rtl">
                <div className="ddc-ov" onClick={closeSel} />
                <div className="ddc-dr" role="dialog" aria-modal="true" aria-labelledby="ddc-course-title">
                  <div className="ddc-dr-img">
                    <img decoding="async" src={selMeta.img} alt="" />
                    <button type="button" className="ddc-x" aria-label="סגירה" ref={closeRef} onClick={closeSel}>
                      <CloseIco />
                    </button>
                  </div>
                  <div className="ddc-dr-b">
                    {drawerShowsCategory(selMeta) ? (
                      <span className="ddc-tag" style={{ background: CAT_COLOR[selMeta.c] }}>
                        {CAT_NAME[selMeta.c]}
                      </span>
                    ) : null}
                    <h3 id="ddc-course-title">{selMeta.t}</h3>
                    <div className={"ddc-se" + (oneDay ? " one" : "")}>
                      {oneDay ? (
                        <div>
                          <small>תאריך</small>
                          <b>{fl(selected.s)}{selected.times ? "" : " · יום אחד"}</b>
                        </div>
                      ) : (
                        <>
                          <div>
                            <small>מתחילים</small>
                            <b>{fl(selected.s)}</b>
                          </div>
                          <div>
                            <small>מסיימים</small>
                            <b>
                              {fl(selected.e - DAY)} · {len((selected.e - selected.s) / DAY)}
                            </b>
                          </div>
                        </>
                      )}
                    </div>
                    {selected.slots?.length || selected.times?.length ? (
                      <div className="ddc-hours" aria-label="שעות פנויות">
                        {(selected.slots?.length ? selected.slots : (selected.times ?? []).map(time => ({ time, free: null }))).map(slot => {
                          const label = remainingSpotsLabel(slot.free);
                          const tone = remainingSpotsTone(slot.free);
                          return (
                            <span key={slot.time} className={"ddc-slot" + (tone ? " " + tone : "")}>
                              <b>{slot.time}</b>
                              {label ? <em>{label}</em> : null}
                            </span>
                          );
                        })}
                      </div>
                    ) : null}
                    {selMeta.d ? <p className="ddc-desc">{selMeta.d}</p> : null}
                    {selMeta.ch.length ? (
                      <ul className="ddc-chips">
                        {selMeta.ch.map(x => (
                          <li key={x}>
                            <Check />
                            {x}
                          </li>
                        ))}
                      </ul>
                    ) : null}
                    {past ? (
                      <>
                        <div className="ddc-past">
                          המועד הזה כבר התחיל.{nextSame ? " המועד הבא: " + fl(nextSame.s) + "." : ""}
                        </div>
                        <div className="ddc-buy">
                          {selMeta.p ? (
                            <span className="ddc-price">
                              <small>לזכאי הנחה</small>
                              <b>{selMeta.p}</b>
                            </span>
                          ) : null}
                          <a className="ddc-reg" href={selMeta.buy}>
                            {selected.times ? "לרכישה ←" : "לרכישת הקורס ←"}
                          </a>
                        </div>
                        {nextSame ? <p className="ddc-note">בעמוד ההרשמה בחרו את התאריך {dm(nextSame.s)}</p> : null}
                      </>
                    ) : (
                      <>
                        <div className="ddc-buy">
                          {selMeta.p ? (
                            <span className="ddc-price">
                              <small>לזכאי הנחה</small>
                              <b>{selMeta.p}</b>
                            </span>
                          ) : null}
                          <a className="ddc-reg" href={selMeta.buy}>
                            להרשמה למועד הזה ←
                          </a>
                        </div>
                        <p className="ddc-note">בעמוד ההרשמה בחרו את התאריך {dm(selected.s)}</p>
                      </>
                    )}
                    <div className="ddc-sec">
                      <a
                        className="ddc-wa2"
                        href={waHref("היי, אשמח לפרטים על " + selMeta.t + " ב" + fl(selected.s))}
                        target="_blank"
                        rel="noopener"
                      >
                        <WhatsAppIcon />
                        שאלה בוואטסאפ
                      </a>
                      <Link href={selMeta.details}>{selected.times ? "כל הפרטים על הצלילה" : "כל הפרטים על הקורס"}</Link>
                    </div>
                  </div>
                </div>
              </div>,
              document.body,
            )
          : null}
      </div>
    </div>
  );
}
