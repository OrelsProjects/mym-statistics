"use client";

import React, { useEffect, useMemo, useRef, useState } from "react";
import { Check, Copy, ExternalLink, MessageCircle, Plus, RotateCcw, Search, Share2, Sparkles, X } from "lucide-react";
import {
  DAYS_CHIPS, HOURS_CHIPS, INTERESTS, PEOPLE_CHIPS, WEATHER_URL, WHO_CHIPS,
  buildPackage, encodePackageToken, fmtShekel, newNonce, packageQuery, summaryText, totalOf,
  type PackageItem,
} from "./packageData";

type Step = "interests" | "who" | "people" | "dates" | "days" | "hours" | "built";
type Msg = { from: "bot" | "user"; text: string; weather?: boolean };

const ORANGE = "#F95C19";
const norm = (t: string) => t.toLowerCase().replace(/['"`׳״’‘”“]/g, "");
const chip = "rounded-full bg-white px-3.5 py-2 text-sm font-extrabold text-[#0F172A] ring-1 ring-[#CBD5E1] transition active:scale-95";
const cta = "flex items-center justify-center gap-1.5 rounded-full px-4 py-2.5 text-sm font-extrabold text-white transition active:scale-95";

const PRICE_NOTE = "המחירים כפי שמופיעים בעמוד כל מוצר (לאדם, ליחידה או לקבוצה, לפי הפירוט שבו). מוצרים ללא מחיר קבוע לא נכללים בסכום.";

function Bubble({ m }: { m: Msg }) {
  return (
    <div className={`flex items-end gap-2 ${m.from === "user" ? "justify-end" : "justify-start"}`}>
      {m.from === "bot" && (
        <img
          src="/moran-avatar.jpg"
          alt="מורן"
          width={36}
          height={36}
          className="h-9 w-9 shrink-0 rounded-full object-cover ring-1 ring-[#E2E8F0]"
        />
      )}
      <div
        className={`max-w-[88%] whitespace-pre-line break-words rounded-2xl px-3.5 py-2 text-[15px] font-semibold leading-snug ${
          m.from === "user" ? "rounded-bl-md text-white" : "rounded-br-md bg-white text-[#0F172A] ring-1 ring-[#E2E8F0]"
        }`}
        style={m.from === "user" ? { background: ORANGE } : undefined}
      >
        {m.text}
        {m.weather && (
          <a href={WEATHER_URL} target="_blank" rel="noopener noreferrer" className="mt-1.5 flex items-center gap-1 font-extrabold text-[#2979FF] underline">
            <ExternalLink className="h-4 w-4" /> תחזית מזג האוויר באילת
          </a>
        )}
      </div>
    </div>
  );
}

export default function PackageBuilder({ items }: { items: PackageItem[] }) {
  const [msgs, setMsgs] = useState<Msg[]>([]);
  const [step, setStep] = useState<Step>("interests");
  const [picked, setPicked] = useState<string[]>([]);
  const [who, setWho] = useState<string | null>(null);
  const [people, setPeople] = useState<string | null>(null);
  const [dates, setDates] = useState("");
  const [days, setDays] = useState<string | null>(null);
  const [hours, setHours] = useState<string | null>(null);
  const [pkg, setPkg] = useState<PackageItem[]>([]);
  const [adding, setAdding] = useState(false);
  const [q, setQ] = useState("");
  const [peopleInput, setPeopleInput] = useState("");
  const [datesInput, setDatesInput] = useState("");
  const [daysInput, setDaysInput] = useState("");
  const [hoursInput, setHoursInput] = useState("");
  const [shared, setShared] = useState(false);
  const [copied, setCopied] = useState(false);
  const [nonce, setNonce] = useState("");
  const endRef = useRef<HTMLDivElement>(null);
  const started = useRef(false);

  const say = (...m: Msg[]) => setMsgs(prev => [...prev, ...m]);

  useEffect(() => {
    if (started.current) return;
    started.current = true;
    setNonce(newNonce());
    setMsgs([
      { from: "bot", text: "היי, אני מורן, איך אני יכולה לעזור לכם להרכיב חבילה?" },
      { from: "bot", text: "ספרו לי מה מעניין אתכם באילת, אפשר לבחור כמה נושאים, ואבנה לכם חבילה מהמוצרים שבקטלוג." },
    ]);
  }, []);

  useEffect(() => {
    if (msgs.length > 2) endRef.current?.scrollIntoView({ block: "nearest", behavior: "smooth" });
  }, [msgs, step, pkg.length, adding, shared]);

  const toggle = (k: string) => setPicked(p => (p.includes(k) ? p.filter(x => x !== k) : [...p, k]));

  const confirmInterests = () => {
    if (!picked.length) return;
    const labels = INTERESTS.filter(i => picked.includes(i.key)).map(i => i.label);
    const out: Msg[] = [{ from: "user", text: labels.join(" · ") }];
    if (picked.includes("weather")) {
      out.push({
        from: "bot",
        weather: true,
        text: "לגבי מזג האוויר: אין לנו באתר נתוני מזג אוויר מעודכנים, ובשביל לא לנחש מספרים הנה קישור לתחזית אילת הנוכחית.",
      });
    }
    if (picked.every(k => k === "weather")) {
      out.push({ from: "bot", text: "כדי שאוכל להרכיב חבילה, בחרו עוד לפחות נושא אחד מהרשימה (אטרקציות, לינה, סדנאות...)." });
      say(...out);
      setPicked([]);
      return;
    }
    out.push({ from: "bot", text: "מעולה! עם מי אתם מגיעים?" });
    say(...out);
    setStep("who");
  };

  const answerWho = (label: string | null) => {
    setWho(label);
    say({ from: "user", text: label ?? "מעדיפים לא לציין" }, { from: "bot", text: "וכמה אנשים אתם?" });
    setStep("people");
  };

  const answerPeople = (label: string | null) => {
    setPeople(label);
    say({ from: "user", text: label ? `${label} אנשים` : "עוד לא יודעים" }, { from: "bot", text: "באילו תאריכים אתם מתכננים להגיע?" });
    setStep("dates");
  };

  const answerDates = (text: string | null) => {
    const t = text?.trim().slice(0, 40) || "";
    setDates(t);
    say({ from: "user", text: t || "עוד לא נקבע" }, { from: "bot", text: "לכמה ימים תרצו את החבילה?" });
    setStep("days");
  };

  const finish = (nextDays: string | null, nextHours: string | null) => {
    const built = buildPackage(items, { interests: picked, who, days: nextDays, hours: nextHours });
    setPkg(built);
    say({
      from: "bot",
      text: built.length
        ? `הרכבתי לכם חבילה של ${built.length} פריטים מהקטלוג. אפשר להסיר פריטים, להוסיף עוד, ובסוף לשלוח את החבילה.`
        : "לא מצאתי מוצרים מתאימים בקטלוג. אפשר להוסיף פריטים ידנית.",
    });
    setStep("built");
  };

  const answerDays = (label: string | null) => {
    const t = label?.trim().slice(0, 40) || null;
    setDays(t);
    say({ from: "user", text: t || "לא משנה" }, { from: "bot", text: "כמה שעות ביום תרצו להקדיש לפעילויות?" });
    setStep("hours");
  };

  const answerHours = (label: string | null) => {
    const t = label?.trim().slice(0, 40) || null;
    setHours(t);
    say({ from: "user", text: t || "לא משנה" });
    finish(days, t);
  };

  const restart = () => {
    setMsgs([
      { from: "bot", text: "מתחילים מחדש 🙂" },
      { from: "bot", text: "מה מעניין אתכם באילת? אפשר לבחור כמה נושאים." },
    ]);
    setStep("interests");
    setPicked([]);
    setWho(null);
    setPeople(null);
    setDates("");
    setDays(null);
    setHours(null);
    setDaysInput("");
    setHoursInput("");
    setPkg([]);
    setAdding(false);
    setShared(false);
    setNonce(newNonce());
  };

  const remove = (id: string) => setPkg(p => p.filter(i => i.id !== id));
  const add = (i: PackageItem) => setPkg(p => (p.some(x => x.id === i.id) ? p : [...p, i]));

  const total = totalOf(pkg);
  const link = useMemo(() => {
    if (!shared || !pkg.length || typeof window === "undefined") return "";
    const q = packageQuery({ dates, days, hours });
    return `${window.location.origin}/k/${encodePackageToken(nonce, people, pkg)}${q}`;
  }, [shared, pkg, nonce, people, dates, days, hours]);

  const meta = { people, dates, days, hours };
  const waUrl = link ? `https://wa.me/?text=${encodeURIComponent(summaryText(pkg, { ...meta, url: link }))}` : "";

  const copyLink = async () => {
    try {
      await navigator.clipboard.writeText(link);
      setCopied(true);
    } catch {
      window.prompt("העתק את הקישור", link);
    }
    window.setTimeout(() => setCopied(false), 2200);
  };
  const nativeShare = async () => {
    try {
      await navigator.share({ title: "החבילה שלי באילת", text: summaryText(pkg, meta), url: link });
    } catch {
      /* cancelled */
    }
  };

  const query = norm(q.trim());
  const pickList = useMemo(() => {
    const free = items.filter(i => !pkg.some(p => p.id === i.id));
    return (query ? free.filter(i => norm(`${i.name} ${i.short} ${i.cat}`).includes(query)) : free.sort((a, b) => b.rank - a.rank)).slice(0, 25);
  }, [items, pkg, query]);

  return (
    <section aria-label="הרכיבו חבילה" className="overflow-hidden rounded-[1.25rem] bg-[#F1F5F9] shadow-sm ring-1 ring-[#E2E8F0]">
      <div className="flex items-center gap-2 bg-[#070B1A] px-3.5 py-2.5 text-white">
        <Sparkles className="h-5 w-5 text-[#F95C19]" />
        <span className="text-base font-black">הרכיבו חבילה</span>
        {step !== "interests" && (
          <button onClick={restart} className="mr-auto flex items-center gap-1 rounded-full bg-white/10 px-2.5 py-1 text-xs font-bold text-white/90">
            <RotateCcw className="h-3.5 w-3.5" /> מחדש
          </button>
        )}
      </div>

      <div className="flex flex-col gap-2 p-3">
        {msgs.map((m, i) => <Bubble key={i} m={m} />)}

        {step === "interests" && (
          <div className="flex flex-col gap-2 pt-1">
            <div className="flex flex-wrap gap-2">
              {INTERESTS.map(i => {
                const on = picked.includes(i.key);
                return (
                  <button
                    key={i.key}
                    onClick={() => toggle(i.key)}
                    aria-pressed={on}
                    className={`${chip} ${on ? "!bg-[#F95C19] !text-white !ring-[#F95C19]" : ""}`}
                  >
                    {on ? "✓ " : `${i.icon} `}{i.label}
                  </button>
                );
              })}
            </div>
            <button onClick={confirmInterests} disabled={!picked.length} className={`${cta} rgb-bg self-start disabled:opacity-40`}>
              המשך
            </button>
          </div>
        )}

        {step === "who" && (
          <div className="flex flex-wrap gap-2 pt-1">
            {WHO_CHIPS.map(w => <button key={w.label} onClick={() => answerWho(w.label)} className={chip}>{w.label}</button>)}
            <button onClick={() => answerWho(null)} className={`${chip} !bg-transparent !text-[#64748B]`}>דלג</button>
          </div>
        )}

        {step === "people" && (
          <div className="flex flex-col gap-2 pt-1">
            <div className="flex flex-wrap gap-2">
              {PEOPLE_CHIPS.map(p => <button key={p.code} onClick={() => answerPeople(p.label)} className={chip}>{p.label}</button>)}
              <button onClick={() => answerPeople(null)} className={`${chip} !bg-transparent !text-[#64748B]`}>עוד לא יודעים</button>
            </div>
            <form
              className="flex gap-2"
              onSubmit={e => {
                e.preventDefault();
                const n = peopleInput.replace(/\D/g, "").slice(0, 4);
                if (n) answerPeople(n);
              }}
            >
              <input
                value={peopleInput}
                onChange={e => setPeopleInput(e.target.value)}
                inputMode="numeric"
                placeholder="או מספר מדויק"
                className="min-w-0 flex-1 rounded-full bg-white px-4 py-2 text-base font-semibold outline-none ring-1 ring-[#CBD5E1] focus:ring-2 focus:ring-[#F95C19]"
              />
              <button type="submit" className={`${cta} rgb-bg`}>אישור</button>
            </form>
          </div>
        )}

        {step === "dates" && (
          <div className="flex flex-col gap-2 pt-1">
            <div className="flex flex-wrap gap-2">
              {["השבוע", "בחודש הקרוב", "בעוד כמה חודשים"].map(d => <button key={d} onClick={() => answerDates(d)} className={chip}>{d}</button>)}
              <button onClick={() => answerDates(null)} className={`${chip} !bg-transparent !text-[#64748B]`}>עוד לא נקבע</button>
            </div>
            <form
              className="flex gap-2"
              onSubmit={e => {
                e.preventDefault();
                if (datesInput.trim()) answerDates(datesInput);
              }}
            >
              <input
                value={datesInput}
                onChange={e => setDatesInput(e.target.value)}
                maxLength={40}
                placeholder="או תאריכים, לדוגמה 10–14 בינואר"
                className="min-w-0 flex-1 rounded-full bg-white px-4 py-2 text-base font-semibold outline-none ring-1 ring-[#CBD5E1] focus:ring-2 focus:ring-[#F95C19]"
              />
              <button type="submit" className={`${cta} rgb-bg`}>אישור</button>
            </form>
          </div>
        )}


        {step === "days" && (
          <div className="flex flex-col gap-2 pt-1">
            <div className="flex flex-wrap gap-2">
              {DAYS_CHIPS.map(d => <button key={d.label} onClick={() => answerDays(d.label)} className={chip}>{d.label}</button>)}
              <button onClick={() => answerDays(null)} className={`${chip} !bg-transparent !text-[#64748B]`}>דלג</button>
            </div>
            <form
              className="flex gap-2"
              onSubmit={e => {
                e.preventDefault();
                if (daysInput.trim()) answerDays(daysInput);
              }}
            >
              <input
                value={daysInput}
                onChange={e => setDaysInput(e.target.value)}
                maxLength={40}
                placeholder="או מספר ימים, לדוגמה 5"
                className="min-w-0 flex-1 rounded-full bg-white px-4 py-2 text-base font-semibold outline-none ring-1 ring-[#CBD5E1] focus:ring-2 focus:ring-[#F95C19]"
              />
              <button type="submit" className={`${cta} rgb-bg`}>אישור</button>
            </form>
          </div>
        )}

        {step === "hours" && (
          <div className="flex flex-col gap-2 pt-1">
            <div className="flex flex-wrap gap-2">
              {HOURS_CHIPS.map(h => <button key={h.label} onClick={() => answerHours(h.label)} className={chip}>{h.label}</button>)}
              <button onClick={() => answerHours(null)} className={`${chip} !bg-transparent !text-[#64748B]`}>דלג</button>
            </div>
            <form
              className="flex gap-2"
              onSubmit={e => {
                e.preventDefault();
                if (hoursInput.trim()) answerHours(hoursInput);
              }}
            >
              <input
                value={hoursInput}
                onChange={e => setHoursInput(e.target.value)}
                maxLength={40}
                placeholder="או מספר שעות, לדוגמה 6"
                className="min-w-0 flex-1 rounded-full bg-white px-4 py-2 text-base font-semibold outline-none ring-1 ring-[#CBD5E1] focus:ring-2 focus:ring-[#F95C19]"
              />
              <button type="submit" className={`${cta} rgb-bg`}>אישור</button>
            </form>
          </div>
        )}

        {step === "built" && (
          <div className="flex flex-col gap-2.5 pt-1" data-testid="package">
            {(people || dates || days || hours) && (
              <div className="flex flex-wrap gap-2 text-xs font-bold">
                {people && <span className="rounded-full bg-white px-3 py-1 text-[#334155] ring-1 ring-[#E2E8F0]">👥 {people} אנשים</span>}
                {dates && <span className="rounded-full bg-white px-3 py-1 text-[#334155] ring-1 ring-[#E2E8F0]">📅 {dates}</span>}
                {days && <span className="rounded-full bg-white px-3 py-1 text-[#334155] ring-1 ring-[#E2E8F0]">📆 {days}</span>}
                {hours && <span className="rounded-full bg-white px-3 py-1 text-[#334155] ring-1 ring-[#E2E8F0]">⏰ {hours}</span>}
              </div>
            )}
            {pkg.map(i => (
              <article key={i.id} className="flex items-stretch gap-2.5 overflow-hidden rounded-2xl bg-white p-2 shadow-sm ring-1 ring-[#E2E8F0]">
                {i.thumb ? <img src={i.thumb} alt="" loading="lazy" className="h-[4.5rem] w-[4.5rem] shrink-0 rounded-xl object-cover" /> : <span className="h-[4.5rem] w-[4.5rem] shrink-0 rounded-xl bg-[#F1F5F9]" />}
                <a href={`/s/${i.token}`} target="_blank" rel="noopener noreferrer" className="flex min-w-0 flex-1 flex-col justify-center gap-0.5">
                  <span className="break-words text-sm font-extrabold leading-snug text-[#0F172A]">{i.name}</span>
                  <span className="text-xs font-semibold text-[#94A3B8]">{i.cat}</span>
                  {i.price ? (
                    <span className="text-base font-black tabular-nums text-[#0F172A]" dir="ltr" style={{ textAlign: "right" }}>{i.price.replace(/\.00$/, "")}</span>
                  ) : (
                    <span className="text-xs font-bold text-[#64748B]">{i.level ?? "מחיר לפי פנייה"}</span>
                  )}
                </a>
                <button onClick={() => remove(i.id)} aria-label={`הסרת ${i.name}`} className="flex h-8 w-8 shrink-0 items-center justify-center self-center rounded-full bg-[#FEE2E2] text-[#DC2626] active:scale-90">
                  <X className="h-4 w-4" />
                </button>
              </article>
            ))}

            <div className="rounded-2xl bg-[#070B1A] p-3.5 text-white">
              <div className="flex items-baseline justify-between gap-2">
                <span className="text-sm font-bold text-white/70">סה״כ ({pkg.length} פריטים)</span>
                <span className="text-2xl font-black tabular-nums" dir="ltr" data-testid="total">{fmtShekel(total.sum)}</span>
              </div>
              {total.unpriced > 0 && <p className="mt-1 text-xs font-semibold text-white/60">{total.unpriced} פריטים ללא מחיר קבוע, המחיר בהצעה אישית.</p>}
              <p className="mt-1 text-xs font-semibold text-white/50">{PRICE_NOTE}</p>
            </div>

            <button onClick={() => setAdding(a => !a)} className={`${cta} bg-white !text-[#0F172A] ring-1 ring-[#CBD5E1]`}>
              <Plus className="h-4 w-4" /> {adding ? "סגירה" : "הוספת פריט מהקטלוג"}
            </button>

            {adding && (
              <div className="flex flex-col gap-2 rounded-2xl bg-white p-2.5 ring-1 ring-[#E2E8F0]">
                <label className="flex items-center gap-2 rounded-xl bg-[#F8FAFC] px-3 py-2 ring-1 ring-[#E2E8F0]">
                  <Search className="h-4 w-4 text-[#94A3B8]" />
                  <input value={q} onChange={e => setQ(e.target.value)} placeholder="חיפוש מוצר להוספה" className="min-w-0 flex-1 bg-transparent text-base font-semibold outline-none" />
                </label>
                <div className="flex max-h-72 flex-col gap-1.5 overflow-y-auto">
                  {pickList.length === 0 && <p className="px-1 text-sm font-semibold text-[#64748B]">לא נמצאו מוצרים</p>}
                  {pickList.map(i => (
                    <button key={i.id} onClick={() => add(i)} className="flex items-center gap-2.5 rounded-xl p-1.5 text-right ring-1 ring-[#EEF2F6] active:bg-[#F8FAFC]">
                      {i.thumb ? <img src={i.thumb} alt="" loading="lazy" className="h-11 w-11 shrink-0 rounded-lg object-cover" /> : <span className="h-11 w-11 shrink-0 rounded-lg bg-[#F1F5F9]" />}
                      <span className="flex min-w-0 flex-1 flex-col">
                        <span className="break-words text-sm font-extrabold text-[#0F172A]">{i.name}</span>
                        <span className="text-xs font-semibold text-[#94A3B8]">{i.price ? i.price.replace(/\.00$/, "") : i.level ?? i.cat}</span>
                      </span>
                      <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full text-white" style={{ background: ORANGE }}><Plus className="h-4 w-4" /></span>
                    </button>
                  ))}
                </div>
              </div>
            )}

            {pkg.length > 0 && !shared && (
              <button onClick={() => setShared(true)} className={`${cta} rgb-bg shadow-[0_0_14px_rgba(101,31,255,0.45)]`}>
                <Share2 className="h-4 w-4" /> שליחת החבילה
              </button>
            )}
            {pkg.length > 0 && shared && link && (
              <div className="flex flex-col gap-2 rounded-2xl bg-white p-3 ring-1 ring-[#E2E8F0]" data-testid="share">
                <p className="text-sm font-extrabold text-[#0F172A]">הקישור לחבילה שלכם</p>
                <input readOnly value={link} dir="ltr" onFocus={e => e.currentTarget.select()} className="w-full rounded-xl bg-[#F8FAFC] px-3 py-2 text-xs font-semibold text-[#334155] ring-1 ring-[#E2E8F0]" />
                <div className="flex flex-wrap gap-2">
                  <a href={waUrl} target="_blank" rel="noopener noreferrer" className={`${cta} flex-1 bg-[#25D366]`}>
                    <MessageCircle className="h-4 w-4" /> שליחה בוואטסאפ
                  </a>
                  <button onClick={copyLink} className={`${cta} flex-1 ${copied ? "bg-[#00B86B]" : "bg-[#334155]"}`}>
                    {copied ? <Check className="h-4 w-4" /> : <Copy className="h-4 w-4" />} {copied ? "הועתק" : "העתקת קישור"}
                  </button>
                  {typeof navigator !== "undefined" && "share" in navigator && (
                    <button onClick={nativeShare} className={`${cta} flex-1 bg-[#2979FF]`}><Share2 className="h-4 w-4" /> שיתוף</button>
                  )}
                </div>
                <p className="text-xs font-semibold text-[#94A3B8]">הקישור פתוח לכל מי שיש לו אותו, ללא התחברות. אם תשנו את החבילה, שלחו שוב את הקישור המעודכן.</p>
              </div>
            )}
          </div>
        )}
        <div ref={endRef} />
      </div>
    </section>
  );
}
