"use client";

import React, { useEffect, useMemo, useRef, useState } from "react";
import { createPortal } from "react-dom";
import Link from "next/link";
import { Phone, Share2 } from "lucide-react";
import { AccessControls } from "@/components/agent/AgentCircle";
import { CLUB_TEL, CLUB_WA, isIsraeliMobile, lodgingOrderText, MIN_NIGHTS, nis, whatsappHref, type LodgingUnit } from "./lodgingReference";
import { LivoBookButton } from "@/app/lodging/LivoBooking";
import "./lodgingBooking.css";

const MONTHS = ["ינואר", "פברואר", "מרץ", "אפריל", "מאי", "יוני", "יולי", "אוגוסט", "ספטמבר", "אוקטובר", "נובמבר", "דצמבר"];
const DAYS = ["ראשון", "שני", "שלישי", "רביעי", "חמישי", "שישי", "שבת"];
const DOW = ["א", "ב", "ג", "ד", "ה", "ו", "ש"];
const PRESETS = [
  { n: 2, label: "סופ״ש · 2 לילות" },
  { n: 3, label: "3 לילות" },
  { n: 5, label: "5 לילות" },
  { n: 7, label: "שבוע" },
];

type Guests = { adults: number; divers: number; kids: number; rooms: number };
type Cat = "all" | "dive" | "private";

const GUEST_ROWS: { key: keyof Guests; label: string; hint: string; min: number; max: number }[] = [
  { key: "adults", label: "מבוגרים", hint: "גיל 18 ומעלה", min: 0, max: 12 },
  { key: "divers", label: "צוללים", hint: "עליהם חל מחיר החבילה בלינת צוללים", min: 0, max: 12 },
  { key: "kids", label: "ילדים", hint: "עד גיל 12, בתיאום מול הצוות", min: 0, max: 8 },
  { key: "rooms", label: "יחידות", hint: "כמה יחידות לינה פרטית", min: 1, max: 4 },
];

function todayIso() {
  return new Intl.DateTimeFormat("en-CA", { timeZone: "Asia/Jerusalem", year: "numeric", month: "2-digit", day: "2-digit" }).format(new Date());
}
function parseIso(iso: string) {
  const [y, m, d] = iso.split("-").map(Number);
  return new Date(y, (m || 1) - 1, d || 1, 12);
}
function toIso(d: Date) {
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
}
function addDays(iso: string, n: number) {
  const d = parseIso(iso);
  d.setDate(d.getDate() + n);
  return toIso(d);
}
function nightsBetween(a: string, b: string) {
  return Math.round((parseIso(b).getTime() - parseIso(a).getTime()) / 86400000);
}
function fmtLong(iso: string) {
  const d = parseIso(iso);
  return `יום ${DAYS[d.getDay()]}, ${d.getDate()} ב${MONTHS[d.getMonth()]}`;
}
function fmtShort(iso: string) {
  const d = parseIso(iso);
  return `${DAYS[d.getDay()].slice(0, 3)}׳ ${d.getDate()}.${d.getMonth() + 1}`;
}
function ShareIconButton({ label, onShare, small }: { label: string; onShare: () => void; small?: boolean }) {
  return (
    <button type="button" className={small ? "lb-share sm" : "lb-share"} aria-label={label} onClick={onShare}>
      <Share2 className="h-4 w-4" aria-hidden />
    </button>
  );
}

function UnitDrawer({
  unit,
  onClose,
  onSelect,
}: {
  unit: LodgingUnit;
  onClose: () => void;
  onSelect: () => void;
}) {
  const dialogRef = useRef<HTMLDivElement>(null);
  const scrollerRef = useRef<HTMLDivElement>(null);
  const touchY = useRef<number | null>(null);
  const onCloseRef = useRef(onClose);
  onCloseRef.current = onClose;
  const [photo, setPhoto] = useState(0);
  const [mounted, setMounted] = useState(false);
  const titleId = "lb-drawer-title";
  const images = unit.images.length ? unit.images : [];
  const main = images[photo] || images[0];

  useEffect(() => setMounted(true), []);

  useEffect(() => {
    const root = dialogRef.current;
    const closeBtn = root?.querySelector<HTMLElement>("[data-drawer-close]");
    closeBtn?.focus();
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        e.preventDefault();
        onCloseRef.current();
        return;
      }
      if (e.key !== "Tab" || !root) return;
      const items = Array.from(root.querySelectorAll<HTMLElement>("button, a[href]")).filter(el => !el.hasAttribute("disabled"));
      if (!items.length) return;
      const first = items[0];
      const last = items[items.length - 1];
      if (e.shiftKey && document.activeElement === first) {
        e.preventDefault();
        last.focus();
      } else if (!e.shiftKey && document.activeElement === last) {
        e.preventDefault();
        first.focus();
      }
    };
    document.addEventListener("keydown", onKey);
    const y = window.scrollY;
    const narrow = window.matchMedia("(max-width: 767px)").matches;
    const body = document.body;
    const prev = {
      overflow: body.style.overflow,
      position: body.style.position,
      top: body.style.top,
      left: body.style.left,
      right: body.style.right,
      width: body.style.width,
    };
    if (narrow) {
      body.style.position = "fixed";
      body.style.top = `-${y}px`;
      body.style.left = "0";
      body.style.right = "0";
      body.style.width = "100%";
      body.style.overflow = "hidden";
    } else {
      body.style.overflow = "hidden";
    }
    return () => {
      document.removeEventListener("keydown", onKey);
      body.style.overflow = prev.overflow;
      body.style.position = prev.position;
      body.style.top = prev.top;
      body.style.left = prev.left;
      body.style.right = prev.right;
      body.style.width = prev.width;
      if (narrow) window.scrollTo(0, y);
    };
  }, [unit.id]);

  if (!mounted) return null;
  return createPortal(
    <>
      <div className="lb-drawer-back" onClick={onClose} />
      <div
        className="lb-drawer"
        role="dialog"
        aria-modal="true"
        aria-labelledby={titleId}
        ref={dialogRef}
        onTouchStart={e => { touchY.current = e.touches[0]?.clientY ?? null; }}
        onTouchEnd={e => {
          const start = touchY.current;
          const scroller = scrollerRef.current;
          touchY.current = null;
          if (start == null || (scroller && scroller.scrollTop > 0)) return;
          const end = e.changedTouches[0]?.clientY ?? start;
          if (end - start > 72) onClose();
        }}
      >
        <header className="lb-drawer-head">
          <button type="button" data-drawer-close aria-label="סגירה" onClick={onClose}>×</button>
          <h2 id={titleId}>{unit.name}</h2>
        </header>
        <div className="lb-drawer-body" ref={scrollerRef}>
          <div className="lb-drawer-photo">{main ? <img src={main} alt={unit.name} /> : null}</div>
          {images.length > 1 && (
            <div className="lb-drawer-thumbs">
              {images.map((src, i) => (
                <button key={src} type="button" className={i === photo ? "on" : ""} aria-label={`תמונה ${i + 1}`} onClick={() => setPhoto(i)}>
                  <img src={src} alt="" />
                </button>
              ))}
            </div>
          )}
          <p className="lb-drawer-kind">{unit.kind === "dive" ? "לינת צוללים" : "לינה פרטית"}</p>
          {unit.note && (
            <section>
              <h3>הערות</h3>
              <p>{unit.note}</p>
            </section>
          )}
          <section>
            <h3>מחיר</h3>
            {unit.kind === "dive" && unit.packagePrice != null && (
              <p>{unit.packageLabel} ללילה: {nis(unit.packagePrice)}</p>
            )}
            {unit.kind === "dive" && unit.listPrice != null && <p>מחירון ללילה: {nis(unit.listPrice)}</p>}
            {unit.kind === "private" && unit.listPrice != null && <p>החל מ-{nis(unit.listPrice)} ללילה</p>}
            {unit.kind === "private" && unit.listPrice == null && <p>מחיר באישור מול המועדון</p>}
            <p className="lb-drawer-fine">הזמינות והסכום הסופי יאושרו מול המועדון.</p>
          </section>
          {unit.amenities.length > 0 && (
            <section>
              <h3>מה כלול</h3>
              <ul>{unit.amenities.map(item => <li key={item}>{item}</li>)}</ul>
            </section>
          )}
          {unit.description.length > 0 && (
            <section>
              <h3>תיאור</h3>
              {unit.description.map(text => <p key={text}>{text}</p>)}
            </section>
          )}
        </div>
        <footer className="lb-drawer-foot">
          <button type="button" className="lb-drawer-pick" onClick={onSelect}>בחירת יחידה זו</button>
        </footer>
      </div>
    </>,
    document.body,
  );
}

function WhatsIcon() {
  return (
    <svg viewBox="0 0 24 24" width="22" height="22" aria-hidden="true" fill="currentColor">
      <path d="M12.04 2C6.58 2 2.13 6.45 2.13 11.91c0 1.75.46 3.45 1.32 4.95L2.05 22l5.25-1.38a9.9 9.9 0 004.74 1.21c5.46 0 9.91-4.45 9.91-9.91S17.5 2 12.04 2zm0 18.15c-1.48 0-2.93-.4-4.2-1.15l-.3-.18-3.12.82.83-3.04-.2-.31a8.2 8.2 0 01-1.26-4.38c0-4.54 3.7-8.24 8.25-8.24s8.24 3.7 8.24 8.24-3.7 8.24-8.24 8.24zm4.52-6.16c-.25-.12-1.47-.72-1.69-.81-.23-.08-.39-.12-.56.12-.17.25-.64.81-.78.97-.14.17-.29.19-.54.06-.25-.12-1.05-.39-2-1.23-.74-.66-1.23-1.47-1.38-1.72-.14-.25-.02-.38.11-.5.11-.11.25-.29.37-.43.12-.14.17-.25.25-.41.08-.17.04-.31-.02-.43-.06-.12-.56-1.34-.76-1.84-.2-.48-.4-.42-.56-.43h-.48c-.17 0-.43.06-.66.31-.22.25-.86.85-.86 2.07s.89 2.4 1.01 2.57c.12.17 1.75 2.67 4.23 3.74.59.26 1.05.41 1.41.52.59.19 1.13.16 1.56.1.48-.07 1.47-.6 1.67-1.18.21-.58.21-1.07.14-1.18-.06-.1-.23-.16-.48-.29z" />
    </svg>
  );
}

export default function LodgingBooking({ units, initialUnitId = null, embedded = false, livoUnitIds }: { units: LodgingUnit[]; initialUnitId?: string | null; embedded?: boolean; livoUnitIds?: readonly string[] }) {
  const livoIds = useMemo(() => new Set(livoUnitIds ?? []), [livoUnitIds]);
  const today = useMemo(() => todayIso(), []);
  const [monthShift, setMonthShift] = useState(0);
  const [cin, setCin] = useState<string | null>(null);
  const [cout, setCout] = useState<string | null>(null);
  const [calOpen, setCalOpen] = useState(true);
  const [guests, setGuests] = useState<Guests>({ adults: 2, divers: 0, kids: 0, rooms: 1 });
  const [guestOpen, setGuestOpen] = useState(false);
  const initialUnit = units.find(unit => unit.id === initialUnitId) ?? null;
  const [cat, setCat] = useState<Cat>(initialUnit?.kind ?? "all");
  const [unitId, setUnitId] = useState<string | null>(initialUnit?.id ?? null);
  const [phase, setPhase] = useState<"choose" | "summary" | "details">("choose");
  const [calMsg, setCalMsg] = useState("");
  const [detailId, setDetailId] = useState<string | null>(null);
  const detailOpener = useRef<HTMLElement | null>(null);
  const detailHistory = useRef(false);
  const detailClosing = useRef(false);
  const detailScroll = useRef(0);
  const detailHref = useRef("");
  const scrollMode = useRef<ScrollRestoration>("auto");
  const [toast, setToast] = useState("");
  const [done, setDone] = useState<{ reference: string; wa: string } | null>(null);
  const [sending, setSending] = useState(false);
  const [formError, setFormError] = useState("");
  const [bad, setBad] = useState<Record<string, boolean>>({});

  const nights = cin && cout ? nightsBetween(cin, cout) : 0;
  const headcount = guests.adults + guests.divers + guests.kids;
  const unit = units.find(u => u.id === unitId) ?? null;
  const datesReady = !!(cin && cout && nights >= MIN_NIGHTS);
  const ready = !!(unit && datesReady);
  const step = done ? 4 : phase === "summary" || phase === "details" ? 3 : datesReady ? 2 : 1;
  const nextHint = !cin || !cout
    ? "בחרו תאריכי כניסה ויציאה"
    : nights < MIN_NIGHTS
      ? `מינימום ${MIN_NIGHTS} לילות`
      : !unit
        ? "נא לבחור יחידת אירוח"
        : `${nights} לילות · ${unit.name}`;

  const base = useMemo(() => {
    const [y, m] = today.split("-").map(Number);
    const d = new Date(y, (m || 1) - 1 + monthShift, 1, 12);
    return { year: d.getFullYear(), month: d.getMonth() };
  }, [today, monthShift]);

  const showToast = (text: string) => {
    setToast(text);
    window.setTimeout(() => setToast(""), 2200);
  };

  const share = async (path: string) => {
    const url = `${window.location.origin}${path}`;
    try {
      if (typeof navigator.share === "function") {
        await navigator.share({ url });
        return;
      }
    } catch (e) {
      if ((e as Error)?.name === "AbortError") return;
    }
    try {
      await navigator.clipboard.writeText(url);
      showToast("הקישור הועתק");
    } catch {
      showToast(path);
    }
  };

  const pickDay = (iso: string) => {
    if (iso < today) return;
    setCalMsg("");
    if (!cin || cout || iso <= cin) {
      setCin(iso);
      setCout(null);
      return;
    }
    const n = nightsBetween(cin, iso);
    if (n < MIN_NIGHTS) {
      setCalMsg(`מינימום ${MIN_NIGHTS} לילות. בחרו תאריך יציאה מאוחר יותר.`);
      return;
    }
    setCout(iso);
    setCalOpen(false);
    afterRange(!!unit);
  };

  const applyPreset = (n: number) => {
    const start = cin && cin >= today ? cin : today;
    setCalMsg("");
    setCin(start);
    setCout(addDays(start, n));
    setCalOpen(false);
    afterRange(!!unit);
  };

  const setGuest = (key: keyof Guests, delta: number) => {
    const row = GUEST_ROWS.find(r => r.key === key)!;
    setGuests(g => ({ ...g, [key]: Math.min(row.max, Math.max(row.min, g[key] + delta)) }));
  };

  const guestLabel = () => {
    const n = headcount;
    let t = `${n} ${n === 1 ? "אורח" : "אורחים"}`;
    if (guests.divers) t += ` · ${guests.divers} צוללים`;
    return t;
  };

  const scrollToId = (id: string) => {
    const el = document.getElementById(id);
    if (!el) return;
    const y = el.getBoundingClientRect().top + window.scrollY - 12;
    window.scrollTo({ top: Math.max(0, y), behavior: "smooth" });
  };

  const goNext = () => {
    setGuestOpen(false);
    if (!cin || !cout || nights < MIN_NIGHTS) {
      setCalOpen(true);
      setCalMsg(!cin || !cout ? "בחרו תאריך כניסה ותאריך יציאה." : `מינימום ${MIN_NIGHTS} לילות. בחרו תאריך יציאה מאוחר יותר.`);
      scrollToId("lb-cal");
      return;
    }
    setCalOpen(false);
    if (!unit) {
      showToast("נא לבחור יחידת אירוח");
      scrollToId("lb-tabs");
      return;
    }
    setPhase("summary");
    window.setTimeout(() => scrollToId("lb-summary-screen"), 40);
  };

  const goDetails = () => {
    if (!unit || !datesReady) {
      setPhase("choose");
      return;
    }
    setPhase("details");
    window.setTimeout(() => scrollToId("lb-form"), 40);
  };

  const afterRange = (hasUnit: boolean) => {
    window.setTimeout(() => scrollToId(hasUnit ? "lb-form" : "lb-tabs"), 40);
  };

  const openDetail = (id: string, opener: HTMLElement) => {
    detailOpener.current = opener;
    detailScroll.current = window.scrollY;
    detailHref.current = location.href;
    setDetailId(id);
    const base = history.state && typeof history.state === "object" ? history.state : {};
    if (detailHistory.current && history.state?.lodgingDetail) {
      history.replaceState({ ...base, lodgingDetail: id }, "");
      return;
    }
    history.pushState({ ...base, lodgingDetail: id }, "");
    detailHistory.current = true;
    scrollMode.current = history.scrollRestoration;
    history.scrollRestoration = "manual";
  };
  const closeDetail = () => {
    if (detailClosing.current) return;
    if (detailHistory.current && history.state?.lodgingDetail) {
      detailClosing.current = true;
      history.back();
      return;
    }
    detailHistory.current = false;
    setDetailId(null);
  };

  useEffect(() => {
    const state = history.state;
    if (state && typeof state === "object" && "lodgingDetail" in state) {
      const next = { ...state };
      delete next.lodgingDetail;
      history.replaceState(next, "");
    }
    const onPop = (e: PopStateEvent) => {
      if (!detailHistory.current) return;
      const samePage = location.href === detailHref.current;
      detailHistory.current = false;
      detailClosing.current = false;
      if (samePage) e.stopImmediatePropagation();
      setDetailId(null);
      const y = detailScroll.current;
      const mode = scrollMode.current;
      requestAnimationFrame(() => {
        if (samePage) window.scrollTo(0, y);
        history.scrollRestoration = mode;
      });
    };
    window.addEventListener("popstate", onPop, true);
    return () => window.removeEventListener("popstate", onPop, true);
  }, []);

  useEffect(() => {
    if (detailId) return;
    detailOpener.current?.focus();
  }, [detailId]);

  const visible = units.filter(u => cat === "all" || u.kind === cat);
  const counts = {
    all: units.length,
    dive: units.filter(u => u.kind === "dive").length,
    private: units.filter(u => u.kind === "private").length,
  };

  const submit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (!unit || !cin || !cout) return;
    const data = new FormData(e.currentTarget);
    const name = String(data.get("name") || "").trim();
    const phone = String(data.get("phone") || "").trim();
    const nextBad: Record<string, boolean> = {
      name: name.length < 2,
      phone: !isIsraeliMobile(phone),
    };
    setBad(nextBad);
    if (nextBad.name || nextBad.phone) {
      setFormError(nextBad.name ? "נא למלא שם מלא." : "נא למלא טלפון נייד ישראלי, למשל 050-0000000.");
      return;
    }
    setFormError("");
    setSending(true);
    const order = lodgingOrderText({
      kind: unit.kind,
      unitName: unit.name,
      checkIn: cin,
      checkOut: cout,
      nights,
      name,
      phone,
    });
    const wa = whatsappHref(order);
    try {
      const r = await fetch("/api/lodging-requests", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name, phone,
          unitId: unit.id, checkIn: cin, checkOut: cout,
          adults: guests.adults, divers: guests.divers, kids: guests.kids, rooms: guests.rooms,
        }),
      });
      const body = await r.json().catch(() => null);
      if (!r.ok || !body?.reference) {
        setFormError(typeof body?.message === "string" ? body.message : "לא הצלחנו לשמור את הבקשה. נסו שוב, או שלחו אותה בוואטסאפ.");
        setSending(false);
        return;
      }
      setDone({ reference: body.reference, wa });
      setSending(false);
      window.open(wa, "_blank", "noopener,noreferrer");
      scrollToId("lb-form");
    } catch {
      setFormError("לא הצלחנו לשמור את הבקשה. בדקו את החיבור ונסו שוב.");
      setSending(false);
    }
  };

  const reset = () => {
    setDone(null);
    setPhase("choose");
    setUnitId(null);
    setCin(null);
    setCout(null);
    setCalOpen(true);
    setFormError("");
    setBad({});
  };

  const renderMonth = (year: number, month: number, which: 0 | 1) => {
    const firstDow = new Date(year, month, 1).getDay();
    const dim = new Date(year, month + 1, 0).getDate();
    const cells: React.ReactNode[] = [];
    for (let i = 0; i < firstDow; i++) cells.push(<span key={`e${i}`} className="lb-d empty" />);
    for (let day = 1; day <= dim; day++) {
      const iso = toIso(new Date(year, month, day, 12));
      const past = iso < today;
      const inRange = !!(cin && cout && iso > cin && iso < cout);
      const start = iso === cin;
      const end = iso === cout;
      const cls = ["lb-d", past ? "past" : "", inRange ? "rng" : "", start ? "start" : "", end ? "end" : ""].filter(Boolean).join(" ");
      cells.push(
        <button key={iso} type="button" className={cls} disabled={past} onClick={() => pickDay(iso)} aria-label={fmtLong(iso)}>
          {day}
        </button>,
      );
    }
    return (
      <div className={which === 1 ? "lb-mon lb-mon2" : "lb-mon"} key={which}>
        <div className="lb-mon-h">
          {which === 0 ? (
            <button type="button" className="lb-navb" aria-label="חודש קודם" disabled={monthShift <= 0} onClick={() => setMonthShift(s => Math.max(0, s - 1))}>
              <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round"><path d="M9 6l6 6-6 6" /></svg>
            </button>
          ) : <span className="lb-navb hide" />}
          <b>{MONTHS[month]} {year}</b>
          {which === 0 ? (
            <button type="button" className="lb-navb lb-next-mobile" aria-label="חודש הבא" disabled={monthShift >= 11} onClick={() => setMonthShift(s => Math.min(11, s + 1))}>
              <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round"><path d="M15 6l-6 6 6 6" /></svg>
            </button>
          ) : (
            <button type="button" className="lb-navb lb-next-desktop" aria-label="חודש הבא" disabled={monthShift >= 11} onClick={() => setMonthShift(s => Math.min(11, s + 1))}>
              <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round"><path d="M15 6l-6 6 6 6" /></svg>
            </button>
          )}
        </div>
        <div className="lb-dow">{DOW.map(d => <span key={d}>{d}</span>)}</div>
        <div className="lb-days">{cells}</div>
      </div>
    );
  };

  const nextMonthDate = new Date(base.year, base.month + 1, 1, 12);

  return (
    <div className={`${done ? "lb is-done" : "lb"}${embedded ? " lb-embed" : ""} lb-phase-${phase}`} dir="rtl" lang="he" data-testid="lodging-booking">
      {!embedded && <div className="lb-top">
        <header className="lb-nav">
          <Link href="/deepsiam" className="lb-brand">
            <img src="/images/logo-deepsiam.svg" alt="דיפ סיאם" width={280} height={80} />
            <span className="lb-brand-name">מועדון צלילה דיפ סיאם</span>
          </Link>
          <div className="lb-nav-end">
            <a className="lb-ico ph" href={CLUB_TEL} aria-label="טלפון"><Phone className="h-4 w-4" aria-hidden /></a>
            <a className="lb-ico wa" href={CLUB_WA} aria-label="וואטסאפ"><WhatsIcon /></a>
            <div className="lb-auth-slot"><AccessControls tone="pills" /></div>
          </div>
        </header>
        <div className="lb-auth-below"><AccessControls tone="pills" /></div>
      </div>}

      <div className="lb-wrap">
        {!embedded && <nav className="lb-crumbs" aria-label="פירורי לחם">
          <div className="lb-trail">
            <Link href="/deepsiam">מועדון צלילה דיפ סיאם</Link>
            <span className="sep">‹</span>
            <Link href="/lodging">לינה באילת</Link>
            <span className="sep">‹</span>
            <b>הזמנת לינה</b>
          </div>
          <Link className="lb-back" href="/">
            <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden><path d="M9 6l6 6-6 6" /></svg>
            אטרקציות באילת 360
          </Link>
        </nav>}

        {!embedded && <section className="lb-head">
          <div>
            <h1>הזמנת לינה באילת</h1>
            <p className="lb-lead">בוחרים תאריכים ואורחים, בוחרים יחידה ושולחים בקשת הזמנה — הכול כאן באתר. הצוות חוזר אליכם לאישור סופי.</p>
            <span className="lb-note">הזמינות תאושר סופית מול המועדון. מחירי לינת הצוללים הם מחירי האתר; ללינה פרטית אין מחיר שמוצג כאן.</span>
          </div>
          <ShareIconButton label="שיתוף" onShare={() => share("/deepsiam/lodging-booking")} />
        </section>}

        <ol className="lb-steps" aria-label="שלבי הזמנה">
          {[
            ["1", "תאריכים ואורחים"],
            ["2", "בחירת יחידה"],
            ["3", "סיכום ושליחה"],
          ].map(([n, label], i) => {
            const k = i + 1;
            const cls = k < step ? "done" : k === step ? "cur" : "";
            return <li key={n} className={cls}><b>{n}</b><span>{label}</span></li>;
          })}
        </ol>

        <div className="lb-layout">
          <main className="lb-main">
            {phase === "choose" && <>
            <div className="lb-sbar">
              <div className="lb-sbar-in">
                <button type="button" className={!cin ? "lb-fld on" : "lb-fld"} onClick={() => setCalOpen(true)} aria-label="תאריך כניסה">
                  <small>כניסה</small>{cin ? <strong>{fmtShort(cin)}</strong> : null}
                </button>
                <button type="button" className={cin && !cout ? "lb-fld on" : "lb-fld"} onClick={() => setCalOpen(true)} aria-label="תאריך יציאה">
                  <small>יציאה</small>{cout ? <strong>{fmtShort(cout)}</strong> : null}
                </button>
                <div className="lb-gwrap">
                  <button type="button" className={guestOpen ? "lb-fld on" : "lb-fld"} aria-haspopup="dialog" aria-expanded={guestOpen} onClick={() => setGuestOpen(o => !o)}>
                    <small>אורחים</small><strong>{guestLabel()}</strong>
                  </button>
                  <div className={guestOpen ? "lb-gpop open" : "lb-gpop"} role="dialog" aria-label="בחירת אורחים">
                    <div className="lb-gsheet-h"><b>אורחים ויחידות</b><button type="button" className="lb-gclose" onClick={() => setGuestOpen(false)}>אישור</button></div>
                    {GUEST_ROWS.map(row => (
                      <div className="lb-grow" key={row.key}>
                        <div><b>{row.label}</b><small>{row.hint}</small></div>
                        <div className="lb-stp">
                          <button type="button" aria-label="הפחתה" disabled={guests[row.key] <= row.min} onClick={() => setGuest(row.key, -1)}>−</button>
                          <output>{guests[row.key]}</output>
                          <button type="button" aria-label="הוספה" disabled={guests[row.key] >= row.max} onClick={() => setGuest(row.key, 1)}>+</button>
                        </div>
                      </div>
                    ))}
                    <p className="lb-ghint">ילדים עד גיל 12 בתיאום מול הצוות, ואינם נכללים במחיר שמוצג.</p>
                  </div>
                </div>
                <button type="button" className="lb-go" onClick={goNext}>המשך</button>
              </div>
            </div>

            <section className="lb-cal" id="lb-cal" hidden={!calOpen} aria-label="בחירת תאריכים">
              <div className="lb-cal-top">
                <div className="lb-cal-ttl">
                  <b>בחירת תאריכים</b>
                  <span className="lb-minn">מינימום {MIN_NIGHTS} לילות</span>
                </div>
                <button type="button" className="lb-cbtn" onClick={() => setCalOpen(false)}>סגירה</button>
              </div>
              <div className="lb-presets">
                {PRESETS.map(p => (
                  <button key={p.n} type="button" className={nights === p.n ? "on" : ""} onClick={() => applyPreset(p.n)}>{p.label}</button>
                ))}
              </div>
              <div className="lb-months">
                {renderMonth(base.year, base.month, 0)}
                {renderMonth(nextMonthDate.getFullYear(), nextMonthDate.getMonth(), 1)}
              </div>
              <div className="lb-cal-ft">
                <p className="lb-cal-sum">
                  {cin && cout ? `${nights} לילות · ${fmtShort(cin)} ← ${fmtShort(cout)}` : cin ? "בחרו תאריך יציאה" : "בחרו תאריך כניסה"}
                </p>
              </div>
              <p className="lb-cal-note">הזמינות תאושר סופית מול המועדון.</p>
              <p className="lb-cal-msg" role="status">{calMsg}</p>
            </section>
            <div className="lb-advance">
              <p role="status">{nextHint}</p>
              <button type="button" className="lb-next" onClick={goNext}>המשך</button>
            </div>

            <div className="lb-tabs" id="lb-tabs" role="tablist">
              {([
                ["all", "הכול", counts.all],
                ["dive", "לינת צוללים", counts.dive],
                ["private", "לינה פרטית", counts.private],
              ] as const).map(([id, label, n]) => (
                <button key={id} type="button" role="tab" className={cat === id ? "lb-tab on" : "lb-tab"} aria-selected={cat === id} onClick={() => setCat(id)}>
                  {label} <em>{n}</em>
                </button>
              ))}
            </div>

            <div className="lb-units">
              {visible.map(u => {
                const photo = u.images[0];
                const selected = unitId === u.id;
                const priceLine = u.kind === "dive" && u.packagePrice != null
                  ? `${u.packageLabel ?? "חבילה"} ${nis(u.packagePrice)}`
                  : u.kind === "dive" && u.listPrice != null
                    ? `מחירון ${nis(u.listPrice)}`
                    : u.kind === "private" && u.listPrice != null
                      ? `החל מ-${nis(u.listPrice)} ללילה`
                      : "מחיר באישור";
                return (
                  <article key={u.id} className={selected ? "lb-unit sel" : "lb-unit"} id={`u-${u.id}`}>
                    <div className="lb-ph">
                      {photo ? <img src={photo} alt={u.name} /> : null}
                      <ShareIconButton small label={`שיתוף ${u.name}`} onShare={() => share(u.path)} />
                    </div>
                    <div className="lb-ubd">
                      <h3><button type="button" onClick={e => openDetail(u.id, e.currentTarget)}>{u.name}</button></h3>
                      <p className="lb-card-price">{priceLine}</p>
                      <button
                        type="button"
                        className="lb-choose"
                        onClick={() => { setUnitId(u.id); showToast("היחידה נבחרה. לחצו המשך."); }}
                      >
                        {selected ? "נבחרה" : "בחירה"}
                      </button>
                      {livoIds.has(u.id) ? (
                        <LivoBookButton className="lb-buy livo-book" unitId={u.id} />
                      ) : u.buyUrl ? (
                        <a className="lb-buy" href={u.buyUrl} target="_blank" rel="noopener noreferrer">
                          {u.buyLabel}
                        </a>
                      ) : null}
                    </div>
                  </article>
                );
              })}
            </div>
            </>}

            {phase === "summary" && unit && cin && cout && (
              <section className="lb-sum lb-summary-screen" id="lb-summary-screen" data-testid="lodging-summary">
                <button type="button" className="lb-back-step" onClick={() => { setPhase("choose"); window.setTimeout(() => scrollToId("lb-tabs"), 40); }}>חזרה לבחירת יחידה</button>
                <h2>סיכום הבקשה</h2>
                <div className="lb-su">
                  {unit.images[0] ? <img src={unit.images[0]} alt="" /> : null}
                  <div><b>{unit.name}</b><small>{unit.kind === "dive" ? "לינת צוללים" : "לינה פרטית"}</small></div>
                </div>
                <dl>
                  <div><dt>כניסה</dt><dd>{fmtLong(cin)}</dd></div>
                  <div><dt>יציאה</dt><dd>{fmtLong(cout)}</dd></div>
                  <div><dt>לילות</dt><dd>{nights}</dd></div>
                  <div><dt>אורחים</dt><dd>{guestLabel()}{unit.kind === "private" ? ` · ${guests.rooms} יח׳` : ""}</dd></div>
                </dl>
                <div className="t">
                  <span>{unit.kind === "dive" ? (unit.packageLabel ?? "מחירון") : "מחיר"}</span>
                  <b>{unit.kind === "dive" && unit.packagePrice != null ? `${nis(unit.packagePrice)} ללילה` : unit.kind === "dive" && unit.listPrice != null ? `${nis(unit.listPrice)} ללילה` : unit.kind === "private" && unit.listPrice != null ? `החל מ-${nis(unit.listPrice)} ללילה` : "באישור מול המועדון"}</b>
                </div>
                <p className="sn">{unit.kind === "private" && unit.listPrice != null ? "החל מהמחיר ללילה באתר המקור. " : unit.kind === "private" ? "אין מחיר ללילה שמוצג ליחידה הזו. " : unit.listPrice != null ? `מחירון ${nis(unit.listPrice)} ללילה. ` : ""}ההזמנה כאן היא בקשה. המחיר הסופי חוזר מול המועדון, בלי תשלום באתר.</p>
                <button type="button" className="lb-cta" onClick={goDetails}>המשך</button>
              </section>
            )}

            {(phase === "details" || done) && (
            <section className="lb-form" id="lb-form">
              {done ? (
                <div className="lb-done" data-testid="lodging-confirmation">
                  <h3>תודה על הזמנתך, נחזור אליך בהקדם לביצוע</h3>
                  <div className="lb-done-acts">
                    <a className="lb-wa-again" href={done.wa} target="_blank" rel="noopener noreferrer">פתיחת הוואטסאפ שוב</a>
                    <div className="lb-ref" dir="ltr">{done.reference}</div>
                    <div className="lb-done-links">
                      <Link className="lb-btn-s" href="/lodging">חזרה ללינה באילת</Link>
                      <button type="button" className="lb-btn-s alt" onClick={reset}>בקשה חדשה</button>
                    </div>
                  </div>
                </div>
              ) : (
                <>
                  <button type="button" className="lb-back-step" onClick={() => setPhase("summary")}>חזרה לסיכום</button>
                  <h2>פרטי יצירת קשר</h2>
                  <div className="lb-chosen">
                    {unit && cin && cout ? <><b>{unit.name}</b>{` · ${fmtLong(cin)} ← ${fmtLong(cout)} · ${nights} לילות`}</> : "בחרו תאריכים ויחידה כדי להמשיך."}
                  </div>
                  <form onSubmit={submit} noValidate>
                    <div className="lb-fgrid lb-fgrid-short">
                      <label>שם מלא<input name="name" autoComplete="name" required placeholder="שם ושם משפחה" className={bad.name ? "bad" : ""} /></label>
                      <label>טלפון נייד<input name="phone" type="tel" inputMode="tel" autoComplete="tel" required placeholder="050-0000000" dir="ltr" className={bad.phone ? "bad" : ""} /></label>
                    </div>
                    {formError && <p className="lb-err" role="alert">{formError}</p>}
                    <button className="lb-submit" type="submit" disabled={sending}>{sending ? "שולחים…" : "שליחת בקשה"}</button>
                  </form>
                </>
              )}
            </section>
            )}
          </main>

          {phase === "choose" && <aside className="lb-side">
            <div className="lb-sum">
              <h2>סיכום הבקשה</h2>
              {unit ? (
                <>
                  <div className="lb-su">
                    {unit.images[0] ? <img src={unit.images[0]} alt="" /> : null}
                    <div><b>{unit.name}</b><small>{unit.kind === "dive" ? "לינת צוללים" : "לינה פרטית"}</small></div>
                  </div>
                  <dl>
                    <div><dt>כניסה</dt><dd>{cin ? fmtLong(cin) : "—"}</dd></div>
                    <div><dt>יציאה</dt><dd>{cout ? fmtLong(cout) : "—"}</dd></div>
                    <div><dt>לילות</dt><dd>{nights || "—"}</dd></div>
                    <div><dt>אורחים</dt><dd>{guestLabel()}{unit.kind === "private" ? ` · ${guests.rooms} יח׳` : ""}</dd></div>
                  </dl>
                  <div className="t">
                    <span>{unit.kind === "dive" ? (unit.packageLabel ?? "מחירון") : "מחיר"}</span>
                    <b>{unit.kind === "dive" && unit.packagePrice != null ? `${nis(unit.packagePrice)} ללילה` : unit.kind === "dive" && unit.listPrice != null ? `${nis(unit.listPrice)} ללילה` : "באישור מול המועדון"}</b>
                  </div>
                  {unit.kind === "dive" && unit.listPrice != null && <p className="sn">מחירון {nis(unit.listPrice)} ללילה. הסכום הסופי יאושר מול המועדון.</p>}
                  {unit.kind === "private" && <p className="sn">אין מחיר ללילה שמוצג ליחידה הזו. המחיר והזמינות יאושרו מול המועדון.</p>}
                </>
              ) : <div className="lb-empty">טרם נבחרה יחידה. בחרו יחידה מהרשימה כדי לראות סיכום.</div>}
              <p className="lb-side-hint" role="status">{nextHint}</p>
              <button type="button" className="lb-cta" onClick={goNext}>המשך</button>
            </div>
            <div className="lb-help">
              <b>צריכים עזרה בהזמנה?</b>
              <div className="lb-help-a">
                <a className="pill lb-h-ph" href={CLUB_TEL}>054-2444505</a>
                <a className="pill lb-h-wa" href={CLUB_WA} target="_blank" rel="noopener noreferrer">וואטסאפ</a>
              </div>
            </div>
          </aside>}
        </div>
      </div>

      {phase !== "details" && <div className="lb-bbar">
        <div className="lb-bb-info"><strong>{phase === "summary" ? "סיכום הבקשה" : datesReady ? `${nights} לילות` : "—"}</strong><span>{phase === "summary" ? "המשיכו למילוי שם וטלפון" : nextHint}</span></div>
        <button type="button" className="lb-bb-go" onClick={phase === "summary" ? goDetails : goNext}>המשך</button>
      </div>}
      <button type="button" className={guestOpen ? "lb-gback on" : "lb-gback"} aria-label="סגירה" onClick={() => setGuestOpen(false)} />
      <a className="lb-fab ph" href={CLUB_TEL} aria-label="טלפון"><Phone className="h-6 w-6" aria-hidden /></a>
      <a className="lb-fab wa" href={CLUB_WA} target="_blank" rel="noopener noreferrer" aria-label="וואטסאפ"><WhatsIcon /></a>
      <div className={toast ? "lb-toast on" : "lb-toast"} role="status">{toast}</div>
      {detailId && units.find(u => u.id === detailId) && (
        <UnitDrawer
          unit={units.find(u => u.id === detailId)!}
          onClose={closeDetail}
          onSelect={() => {
            setUnitId(detailId);
            showToast("היחידה נבחרה. לחצו המשך.");
            closeDetail();
          }}
        />
      )}
    </div>
  );
}
