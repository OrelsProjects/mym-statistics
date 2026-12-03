"use client";

import React, { useEffect, useMemo, useRef, useState } from "react";
import dynamic from "next/dynamic";
import { useSession } from "next-auth/react";
import { ArrowLeftRight, CalendarDays, Check, Copy, ExternalLink, List, Map as MapIcon, MapPin, MessageCircle, Plus, RotateCcw, Search, Send, Share2, Sparkles, X } from "lucide-react";
import {
  DAYS_CHIPS, HOURS_CHIPS, INTERESTS, KIND_LABEL, PEOPLE_CHIPS, SLOT_ICON, SLOT_LABEL, STARTERS, TIERS, WEATHER_URL, WHO_CHIPS,
  alternativesFor, buildItinerary, buildPackage, encodePackageToken, fmtShekel, kindOf, monthOf, newNonce, packageQuery,
  quoteText, quoteUrl, seasonNote, seasonOfMonth, suggestFor, summaryText, tiersFrom, totalOf,
  type PackageItem, type Season, type Starter, type TierKey,
} from "./packageData";
import { PLACE_BY_ID } from "./places";
import { celebrate } from "./celebrate";

// the map (Leaflet + OpenStreetMap) is downloaded only when the visitor opens it
const PackageMap = dynamic(() => import("./packageMap"), {
  ssr: false,
  loading: () => <div className="flex h-72 items-center justify-center rounded-2xl bg-white text-sm font-bold text-[#94A3B8] ring-1 ring-[#E2E8F0]">טוענת מפה…</div>,
});

type Step = "interests" | "who" | "people" | "dates" | "days" | "hours" | "built";
type Msg = { from: "bot" | "user"; text: string; weather?: boolean };

const ORANGE = "#F95C19";
const norm = (t: string) => t.toLowerCase().replace(/['"`׳״’‘”“]/g, "");
const chip = "rounded-full bg-white px-3.5 py-2 text-sm font-extrabold text-[#0F172A] ring-1 ring-[#CBD5E1] transition active:scale-95";
const cta = "flex items-center justify-center gap-1.5 rounded-full px-4 py-2.5 text-sm font-extrabold text-white transition active:scale-95";

const GREETING = "היי, אני מורן ורוצה לעזור לכם לבנות חבילת חופשה, בואו נתחיל עם נושא.";
const PRICE_NOTE = "המחירים כפי שמופיעים בעמוד כל מוצר (לאדם, ליחידה או לקבוצה, לפי הפירוט שבו). מוצרים ללא מחיר קבוע לא נכללים בסכום.";

function Bubble({ m, avatar }: { m: Msg; avatar?: boolean }) {
  return (
    <div className={`flex items-end gap-2 ${m.from === "user" ? "justify-end" : "justify-start"}`}>
      {m.from === "bot" && avatar && (
        <img
          src="/moran-avatar.jpg"
          alt="מורן"
          width={72}
          height={72}
          data-testid="moran-avatar"
          className="h-[72px] w-[72px] shrink-0 rounded-full object-cover shadow-md ring-2 ring-white"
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
  const [starter, setStarter] = useState<Starter | null>(null);
  const [base, setBase] = useState<PackageItem[]>([]);
  const [tier, setTier] = useState<TierKey | null>(null);
  const [view, setView] = useState<"plan" | "list" | "map">("plan");
  const [swapFor, setSwapFor] = useState<string | null>(null);
  const [focus, setFocus] = useState<PackageItem | null>(null);
  const [season, setSeason] = useState<{ s: Season; fromDates: boolean } | null>(null);
  // quote flow (after the package is built)
  const [qStep, setQStep] = useState<"ask" | "format" | "form" | "sending" | "done" | "declined">("ask");
  const [qMsgs, setQMsgs] = useState<Msg[]>([]);
  const [qFormat, setQFormat] = useState<"pdf" | "docx">("pdf");
  const [agentName, setAgentName] = useState("");
  const [agentPhone, setAgentPhone] = useState("");
  const [agentEmail, setAgentEmail] = useState("");
  const [agentCode, setAgentCode] = useState("");
  const [codeBad, setCodeBad] = useState(false);
  const [codePrefill, setCodePrefill] = useState(false);
  const { status: authStatus } = useSession();
  const [boundAgent, setBoundAgent] = useState(false);
  const prefillRef = useRef<{ name: string; phone: string; email: string } | null>(null);
  const [qErr, setQErr] = useState<string | null>(null);
  const [qFile, setQFile] = useState<{ url: string; name: string } | null>(null);
  const endRef = useRef<HTMLDivElement>(null);
  const started = useRef(false);

  const say = (...m: Msg[]) => setMsgs(prev => [...prev, ...m]);

  useEffect(() => {
    if (started.current) return;
    started.current = true;
    setNonce(newNonce());
    setMsgs([{ from: "bot", text: GREETING }]);
  }, []);

  // A signed-in agent whose Google account is bound to a code: prefill their own details; the server applies their price list.
  useEffect(() => {
    if (authStatus !== "authenticated") { setBoundAgent(false); return; }
    let cancelled = false;
    fetch("/api/agent/me", { cache: "no-store" })
      .then(r => (r.ok ? r.json() : null))
      .then(d => {
        if (cancelled || !d?.linked || !d.contact) return;
        setBoundAgent(true);
        setAgentName(v => v.trim() ? v : d.contact.agentName ?? "");
        setAgentPhone(v => v.trim() ? v : d.contact.agentPhone ?? "");
        setAgentEmail(v => v.trim() ? v : d.contact.agentEmail ?? "");
      })
      .catch(() => undefined);
    return () => { cancelled = true; };
  }, [authStatus]);

  // After the server confirms a code, prefill this agent's own contact (never another agent's). Don't overwrite edits.
  useEffect(() => {
    const code = agentCode.trim();
    if (code.length < 4) {
      setCodePrefill(false);
      return;
    }
    let cancelled = false;
    const t = setTimeout(async () => {
      try {
        const r = await fetch("/api/package-quotes/code", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ code }) });
        const d = await r.json().catch(() => null);
        if (cancelled || !r.ok || !d?.agentName) return;
        const prev = prefillRef.current;
        const take = (cur: string, old: string | undefined, next: string) => (!cur.trim() || (old && cur.trim() === old) ? next : cur);
        setAgentName(v => take(v, prev?.name, d.agentName));
        setAgentPhone(v => take(v, prev?.phone, d.agentPhone));
        setAgentEmail(v => take(v, prev?.email, d.agentEmail));
        prefillRef.current = { name: d.agentName, phone: d.agentPhone, email: d.agentEmail };
        setCodePrefill(true);
        setCodeBad(false);
        setQErr(null);
      } catch {
        /* keep what the agent typed */
      }
    }, 400);
    return () => { cancelled = true; clearTimeout(t); };
  }, [agentCode]);

  useEffect(() => {
    if (msgs.length > 2) endRef.current?.scrollIntoView({ block: "nearest", behavior: "smooth" });
  }, [msgs, step, pkg.length, adding, shared, qMsgs.length, qStep]);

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

  const chooseStarter = (st: Starter) => {
    setStarter(st);
    setPicked(st.interests);
    setWho(st.who);
    setDays(st.days);
    setHours(st.hours);
    say(
      { from: "user", text: `${st.icon} חבילה מוכנה: ${st.label}` },
      { from: "bot", text: `מעולה! הכנתי בסיס לחבילת ${st.label} (${st.days}, ${st.hours} ביום), ואחר כך אפשר לערוך הכול. כמה אנשים אתם?` },
    );
    setStep("people");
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
    if (starter) {
      say({ from: "user", text: t || "עוד לא נקבע" });
      finish(starter.days, starter.hours, t);
      return;
    }
    say({ from: "user", text: t || "עוד לא נקבע" }, { from: "bot", text: "לכמה ימים תרצו את החבילה?" });
    setStep("days");
  };

  const finish = (nextDays: string | null, nextHours: string | null, nextDates: string = dates) => {
    const mo = monthOf(nextDates);
    const se = seasonOfMonth(mo.month);
    setSeason({ s: se, fromDates: mo.fromDates });
    const built = buildPackage(items, { interests: picked, who, days: nextDays, hours: nextHours, season: se });
    setPkg(built);
    setBase(built);
    setTier("rec");
    setView("plan");
    setQStep("ask");
    setQMsgs([{ from: "bot", text: "רוצים לקבל הצעת מחיר לחבילה שבחרתם?" }]);
    setQErr(null);
    if (built.length) celebrate();
    say({
      from: "bot",
      text: built.length
        ? `הרכבתי לכם חבילה של ${built.length} פריטים מהקטלוג, מסודרת כלו״ז יומי. אפשר להחליף או להסיר פריטים, לבחור רמת חבילה, ובסוף לבקש הצעת מחיר.`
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
    finish(days, t, dates);
  };

  const restart = () => {
    setMsgs([{ from: "bot", text: "מתחילים מחדש 🙂 " + GREETING }]);
    setStarter(null);
    setQStep("ask");
    setQMsgs([]);
    setQFile(null);
    setBase([]);
    setTier(null);
    setAskKeep(null);
    setSwapFor(null);
    setFocus(null);
    setSeason(null);
    setView("plan");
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

  const remove = (id: string) => {
    setPkg(p => p.filter(i => i.id !== id));
    setSwapFor(null);
  };
  const add = (i: PackageItem) => {
    setPkg(p => (p.some(x => x.id === i.id) ? p : [...p, i]));
    setFocus(i);
  };
  const replace = (oldId: string, i: PackageItem) => {
    setPkg(p => p.map(x => (x.id === oldId ? i : x)));
    setSwapFor(null);
  };

  const group = starter?.label ?? who;
  const tierLabel = tier ? TIERS.find(t => t.key === tier)?.label ?? null : null;
  const tiers = useMemo(() => (base.length ? tiersFrom(base, items, who) : null), [base, items, who]);
  // items the visitor added or swapped in by hand = in the package but not in the current tier's own list
  const manual = useMemo(() => {
    if (!tiers || !tier) return [];
    const own = new Set(tiers[tier].map(i => i.id));
    return pkg.filter(i => !own.has(i.id));
  }, [pkg, tiers, tier]);
  const [askKeep, setAskKeep] = useState<TierKey | null>(null);
  const applyTier = (k: TierKey, keep: boolean) => {
    if (!tiers) return;
    const next = tiers[k].slice();
    if (keep) manual.forEach(m => { if (!next.some(x => x.id === m.id)) next.push(m); });
    setTier(k);
    setPkg(next);
    setSwapFor(null);
    setAskKeep(null);
    const lbl = TIERS.find(t => t.key === k)?.label;
    if (keep && manual.length) say({ from: "user", text: "כן, לשמור" }, { from: "bot", text: `עברנו לחבילה ה${lbl}, ושמרתי את ${manual.length} הפריטים שבחרתם ידנית.` });
    else if (manual.length) say({ from: "user", text: "לא" }, { from: "bot", text: `בניתי מחדש את החבילה ה${lbl}.` });
  };
  const pickTier = (k: TierKey) => {
    if (!tiers) return;
    if (manual.length) {
      setAskKeep(k);
      return;
    }
    applyTier(k, false);
  };
  const plan = useMemo(() => buildItinerary(pkg, { days, hours, season: season?.s }), [pkg, days, hours, season]);
  const suggestions = useMemo(() => (pkg.length ? suggestFor(pkg, items, focus && pkg.some(p => p.id === focus.id) ? focus : null, 3, who) : []), [pkg, items, focus, who]);
  const noPlace = pkg.filter(i => !i.place);

  const total = totalOf(pkg);
  const link = useMemo(() => {
    if (!pkg.length || !nonce || typeof window === "undefined") return "";
    const q = packageQuery({ dates, days, hours, group, tier: tierLabel });
    return `${window.location.origin}/k/${encodePackageToken(nonce, people, pkg)}${q}`;
  }, [pkg, nonce, people, dates, days, hours, group, tierLabel]);
  const quoteHref = pkg.length ? quoteUrl(quoteText(pkg, { group, tier: tierLabel, people, dates, days, hours, url: link })) : "";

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

  const qSay = (...m: Msg[]) => setQMsgs(prev => [...prev, ...m]);
  const PHONE_RE = /^[+\d][\d\s-]{6,19}$/;
  const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
  const quoteYes = () => {
    qSay({ from: "user", text: "כן" }, { from: "bot", text: "מעולה! באיזה פורמט תרצו את ההצעה?" });
    setQStep("format");
  };
  const quoteNo = () => {
    qSay({ from: "user", text: "לא תודה" }, { from: "bot", text: "בסדר גמור. אם תתחרטו, אפשר לבקש הצעת מחיר בכל רגע." });
    setQStep("declined");
  };
  const quoteFormat = (f: "pdf" | "docx") => {
    setQFormat(f);
    qSay({ from: "user", text: f === "pdf" ? "קובץ PDF" : "קובץ Word" }, { from: "bot", text: "רק עוד כמה פרטים קטנים, ואני מכינה את הקובץ:" });
    setQStep("form");
  };
  const submitQuote = async (e?: React.FormEvent, skipCode = false) => {
    e?.preventDefault();
    const name = agentName.trim(), phone = agentPhone.trim(), email = agentEmail.trim();
    const code = skipCode ? "" : agentCode.trim();
    if (skipCode) setAgentCode("");
    setCodeBad(false);
    if (name.length < 2 && !code) return setQErr("נא לרשום את שם הסוכן");
    if (phone && !PHONE_RE.test(phone)) return setQErr("מספר הטלפון לא נראה תקין");
    if (email && !EMAIL_RE.test(email)) return setQErr("כתובת האימייל לא נראית תקינה");
    setQErr(null);
    setQStep("sending");
    try {
      const r = await fetch("/api/package-quotes", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ agentName: name, agentPhone: phone || null, agentEmail: email || null, agentCode: code || null, format: qFormat, packageUrl: link }),
      });
      if (r.status === 400 && code && (await r.clone().json().catch(() => null))?.error === "code") {
        setCodeBad(true);
        setQErr("קוד הסוכן לא מוכר לנו. אפשר לבדוק אותו ולנסות שוב, או להמשיך במחירים לצרכן.");
        setQStep("form");
        return;
      }
      if (!r.ok) throw new Error(String(r.status));
      const byCode = r.headers.get("X-Agent-Code") === "1";
      const blob = await r.blob();
      const cd = r.headers.get("Content-Disposition") ?? "";
      const fname = cd.match(/filename="([^"]+)"/)?.[1] ?? `quote.${qFormat}`;
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = fname;
      document.body.appendChild(a);
      a.click();
      a.remove();
      setQFile({ url, name: fname });
      qSay(
        { from: "user", text: `${name}${phone ? ` · ${phone}` : ""}${email ? ` · ${email}` : ""}` },
        { from: "bot", text: `${name}, הצעת המחיר מוכנה והורדה למכשיר שלכם (${qFormat === "pdf" ? "PDF" : "Word"}) ✅ ${byCode ? "המחירים בהצעה לפי המחירון של קוד הסוכן שלכם" : "המחירים בהצעה לפי המחירים שבאתר"}, והמחירים הסופיים יאושרו מולנו. תודה!` },
      );
      setQStep("done");
    } catch {
      setQErr("משהו השתבש בהפקת הקובץ. נסו שוב בעוד רגע.");
      setQStep("form");
    }
  };
  const input = "w-full rounded-xl bg-white px-3 py-2.5 text-base font-semibold outline-none ring-1 ring-[#CBD5E1] focus:ring-2 focus:ring-[#F95C19]";

  const pill = "rounded-full bg-white px-3 py-1 text-[#334155] ring-1 ring-[#E2E8F0]";

  const swapPanel = (i: PackageItem) => {
    const alts = alternativesFor(i, items, pkg, 3, who);
    return (
      <div className="flex flex-col gap-1.5 rounded-xl bg-[#FFF7ED] p-2 ring-1 ring-[#FED7AA]" data-testid="swap-panel">
        <p className="text-xs font-extrabold text-[#9A3412]">{alts.length ? "להחליף ב:" : "אין חלופות נוספות בקטגוריה הזו"}</p>
        {alts.map(a => (
          <button key={a.id} onClick={() => replace(i.id, a)} className="flex items-center gap-2 rounded-lg bg-white p-1.5 text-right ring-1 ring-[#FFEDD5] active:scale-[0.98]">
            {a.thumb ? <img src={a.thumb} alt="" loading="lazy" className="h-10 w-10 shrink-0 rounded-md object-cover" /> : <span className="h-10 w-10 shrink-0 rounded-md bg-[#F1F5F9]" />}
            <span className="flex min-w-0 flex-1 flex-col">
              <span className="break-words text-xs font-extrabold text-[#0F172A]">{a.name}</span>
              <span className="text-[11px] font-semibold text-[#94A3B8]">{a.price ? a.price.replace(/\.00$/, "") : a.level ?? a.cat}</span>
            </span>
            <span className="shrink-0 rounded-full px-2.5 py-1 text-[11px] font-black text-white" style={{ background: ORANGE }}>בחירה</span>
          </button>
        ))}
      </div>
    );
  };
  const actions = (i: PackageItem) => (
    <span className="flex shrink-0 items-center gap-1 self-center">
      <button
        onClick={() => setSwapFor(s => (s === i.id ? null : i.id))}
        aria-label={`החלפת ${i.name}`}
        aria-expanded={swapFor === i.id}
        className={`flex h-8 items-center gap-1 rounded-full px-2 text-[11px] font-black active:scale-90 ${swapFor === i.id ? "bg-[#F95C19] text-white" : "bg-[#FFF7ED] text-[#C2410C]"}`}
      >
        <ArrowLeftRight className="h-3.5 w-3.5" /> החלף
      </button>
      <button onClick={() => remove(i.id)} aria-label={`הסרת ${i.name}`} className="flex h-8 w-8 items-center justify-center rounded-full bg-[#FEE2E2] text-[#DC2626] active:scale-90">
        <X className="h-4 w-4" />
      </button>
    </span>
  );
  const row = (i: PackageItem) => (
    <div key={i.id} className="flex flex-col gap-1.5">
      <div className="flex items-center gap-2 rounded-xl bg-[#F8FAFC] p-1.5 ring-1 ring-[#EEF2F6]">
        {i.thumb ? <img src={i.thumb} alt="" loading="lazy" className="h-11 w-11 shrink-0 rounded-lg object-cover" /> : <span className="h-11 w-11 shrink-0 rounded-lg bg-[#F1F5F9]" />}
        <a href={`/s/${i.token}`} target="_blank" rel="noopener noreferrer" className="flex min-w-0 flex-1 flex-col">
          <span className="break-words text-[13px] font-extrabold leading-snug text-[#0F172A]">{i.name}</span>
          <span className="text-[11px] font-semibold text-[#94A3B8]">{i.price ? i.price.replace(/\.00$/, "") : i.level ?? "מחיר לפי פנייה"}</span>
        </a>
        {actions(i)}
      </div>
      {swapFor === i.id && swapPanel(i)}
    </div>
  );
  const card = (i: PackageItem) => (
    <div key={i.id} className="flex flex-col gap-1.5">
      <article className="flex items-stretch gap-2.5 overflow-hidden rounded-2xl bg-white p-2 shadow-sm ring-1 ring-[#E2E8F0]">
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
        {actions(i)}
      </article>
      {swapFor === i.id && swapPanel(i)}
    </div>
  );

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
        {msgs.map((m, i) => <Bubble key={i} m={m} avatar={m.from === "bot" && msgs[i - 1]?.from !== "bot"} />)}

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
            <div className="mt-1 flex flex-col gap-2 rounded-2xl bg-white p-2.5 ring-1 ring-[#E2E8F0]" data-testid="starters">
              <p className="text-sm font-extrabold text-[#0F172A]">או התחילו מחבילה מוכנה, ותערכו אותה אחר כך:</p>
              <div className="grid grid-cols-2 gap-2">
                {STARTERS.map(st => (
                  <button key={st.key} onClick={() => chooseStarter(st)} className="flex items-center gap-2 rounded-xl bg-[#FFF7ED] px-3 py-2.5 text-right text-sm font-extrabold text-[#9A3412] ring-1 ring-[#FED7AA] active:scale-95">
                    <span className="text-xl">{st.icon}</span>
                    <span className="leading-tight">{st.label}</span>
                  </button>
                ))}
              </div>
            </div>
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
            {(people || dates || days || hours || group || tierLabel) && (
              <div className="flex flex-wrap gap-2 text-xs font-bold">
                {group && <span className={pill}>🧭 {group}</span>}
                {people && <span className={pill}>👥 {people} אנשים</span>}
                {dates && <span className={pill}>📅 {dates}</span>}
                {days && <span className={pill}>📆 {days}</span>}
                {hours && <span className={pill}>⏰ {hours}</span>}
                {tierLabel && <span className={pill}>🏷️ {tierLabel}</span>}
              </div>
            )}

            {season && (
              <p className="rounded-2xl bg-[#FFFBEB] px-3 py-2 text-xs font-bold leading-relaxed text-[#92400E] ring-1 ring-[#FDE68A]" data-testid="season">
                {seasonNote(season.s, season.fromDates)}{" "}
                <a href={WEATHER_URL} target="_blank" rel="noopener noreferrer" className="underline">לתחזית העדכנית</a>
              </p>
            )}

            {tiers && (
              <div className="flex flex-col gap-1.5" data-testid="tiers">
                <p className="text-sm font-extrabold text-[#0F172A]">בחרו רמת חבילה</p>
                <div className="grid grid-cols-3 gap-1.5">
                  {TIERS.map(t => {
                    const tt = totalOf(tiers[t.key]);
                    const on = tier === t.key;
                    return (
                      <button
                        key={t.key}
                        onClick={() => pickTier(t.key)}
                        aria-pressed={on}
                        className={`flex flex-col items-center gap-0.5 rounded-2xl px-1.5 py-2 text-center ring-1 transition active:scale-95 ${on ? "text-white ring-transparent shadow-md" : "bg-white text-[#0F172A] ring-[#E2E8F0]"}`}
                        style={on ? { background: "linear-gradient(135deg, #FF8A00 0%, #FF4D00 48%, #FF2D55 100%)" } : undefined}
                      >
                        <span className="text-sm font-black">{t.icon} {t.label}</span>
                        <span className="text-base font-black tabular-nums" dir="ltr">{tt.priced ? fmtShekel(tt.sum) : "—"}</span>
                        <span className={`text-[11px] font-bold ${on ? "text-white/85" : "text-[#94A3B8]"}`}>
                          {tiers[t.key].length} פריטים{tt.unpriced ? ` · ${tt.unpriced} בהצעה` : ""}
                        </span>
                      </button>
                    );
                  })}
                </div>
                {askKeep && (
                  <div className="flex items-end gap-2" data-testid="keep-manual">
                    <img src="/moran-avatar.jpg" alt="מורן" width={72} height={72} className="h-[72px] w-[72px] shrink-0 rounded-full object-cover shadow-md ring-2 ring-white" />
                    <div className="flex min-w-0 flex-1 flex-col gap-2 rounded-2xl rounded-br-md bg-white px-3.5 py-2.5 ring-2 ring-[#F95C19]">
                      <p className="text-[15px] font-extrabold leading-snug text-[#0F172A]">האם לשמור על הפריטים שנבחרו ידנית?</p>
                      <p className="text-xs font-semibold text-[#64748B]">{manual.map(i => i.name).join(" · ")}</p>
                      <div className="flex gap-2">
                        <button onClick={() => applyTier(askKeep, true)} className={`${cta} flex-1`} style={{ background: "linear-gradient(135deg, #FF8A00 0%, #FF4D00 48%, #FF2D55 100%)" }}>כן</button>
                        <button onClick={() => applyTier(askKeep, false)} className={`${cta} flex-1 bg-white !text-[#0F172A] ring-1 ring-[#CBD5E1]`}>לא</button>
                      </div>
                    </div>
                  </div>
                )}
                <p className="text-[11px] font-semibold text-[#94A3B8]">הרמות נבנות מאותן קטגוריות לפי המחירים שבאתר. מוצרים בלי מחיר קבוע נשארים כמו שהם. אחרי הבחירה אפשר לערוך הכול.</p>
              </div>
            )}

            <div className="grid grid-cols-3 gap-1 rounded-full bg-white p-1 ring-1 ring-[#E2E8F0]" role="tablist" aria-label="תצוגת החבילה">
              {([
                ["plan", "לו״ז יומי", CalendarDays],
                ["list", "רשימה", List],
                ["map", "מפה", MapIcon],
              ] as const).map(([k, label, Icon]) => (
                <button
                  key={k}
                  role="tab"
                  aria-selected={view === k}
                  onClick={() => setView(k)}
                  className={`flex items-center justify-center gap-1 rounded-full py-2 text-sm font-extrabold transition ${view === k ? "bg-[#070B1A] text-white" : "text-[#334155]"}`}
                >
                  <Icon className="h-4 w-4" /> {label}
                </button>
              ))}
            </div>

            {view === "plan" && (
              <div className="flex flex-col gap-2" data-testid="itinerary">
                {plan.stay.length > 0 && (
                  <div className="rounded-2xl bg-white p-2.5 ring-1 ring-[#E2E8F0]">
                    <p className="mb-1.5 text-sm font-black text-[#0F172A]">🛏️ לינה</p>
                    <div className="flex flex-col gap-1.5">{plan.stay.map(i => row(i))}</div>
                  </div>
                )}
                {plan.days.map(d => (
                  <div key={d.n} className="rounded-2xl bg-white p-2.5 ring-1 ring-[#E2E8F0]">
                    <p className="mb-1.5 text-base font-black text-[#0F172A]">יום {d.n}</p>
                    <div className="flex flex-col gap-1.5">
                      {d.slots.map(sl => (
                        <div key={sl.slot} className="flex flex-col gap-1">
                          <span className="text-xs font-extrabold text-[#64748B]">
                            {SLOT_ICON[sl.slot]} {sl.slot === "m" && season?.s === "summer" ? "בוקר מוקדם" : SLOT_LABEL[sl.slot]}
                          </span>
                          <div className="flex min-w-0 flex-col gap-1.5">
                            {sl.items.length ? sl.items.map(i => row(i)) : <span className="rounded-xl bg-[#F8FAFC] px-2.5 py-2 text-xs font-semibold text-[#94A3B8] ring-1 ring-dashed ring-[#E2E8F0]">זמן חופשי</span>}
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>
                ))}
                {plan.extra.length > 0 && (
                  <div className="rounded-2xl bg-white p-2.5 ring-1 ring-[#E2E8F0]">
                    <p className="mb-1.5 text-sm font-black text-[#0F172A]">➕ תוספות ופריטים לבחירה</p>
                    <div className="flex flex-col gap-1.5">{plan.extra.map(i => row(i))}</div>
                  </div>
                )}
              </div>
            )}

            {view === "list" && <div className="flex flex-col gap-2.5" data-testid="list">{pkg.map(i => card(i))}</div>}

            {view === "map" && (
              <div className="flex flex-col gap-2" data-testid="map-view">
                <PackageMap items={pkg} />
                <p className="text-[11px] font-semibold text-[#94A3B8]">המיקומים משוערים, לפי שם המקום שמופיע בתיאור המוצר. אזורים כלליים מסומנים בעיגול.</p>
                <div className="flex flex-col gap-1">
                  {pkg.filter(i => i.place).map(i => (
                    <span key={i.id} className="flex items-center gap-1.5 text-xs font-bold text-[#334155]"><MapPin className="h-3.5 w-3.5 text-[#F95C19]" />{i.name} · {PLACE_BY_ID[i.place!]?.label}</span>
                  ))}
                  {noPlace.length > 0 && (
                    <p className="mt-1 text-xs font-semibold text-[#64748B]">ללא מיקום במפה ({noPlace.length}): {noPlace.map(i => i.name).join(" · ")}</p>
                  )}
                </div>
              </div>
            )}

            {suggestions.length > 0 && (
              <div className="flex flex-col gap-1.5 rounded-2xl bg-[#F0F9FF] p-2.5 ring-1 ring-[#BAE6FD]" data-testid="suggestions">
                <p className="text-sm font-black text-[#0C4A6E]">
                  ✨ {focus && pkg.some(p => p.id === focus.id) ? `הולך טוב יחד עם "${focus.name}"` : "הולך טוב יחד עם החבילה שלכם"}
                </p>
                {suggestions.map(i => (
                  <div key={i.id} className="flex items-center gap-2.5 rounded-xl bg-white p-1.5 ring-1 ring-[#E0F2FE]">
                    {i.thumb ? <img src={i.thumb} alt="" loading="lazy" className="h-11 w-11 shrink-0 rounded-lg object-cover" /> : <span className="h-11 w-11 shrink-0 rounded-lg bg-[#F1F5F9]" />}
                    <a href={`/s/${i.token}`} target="_blank" rel="noopener noreferrer" className="flex min-w-0 flex-1 flex-col">
                      <span className="break-words text-sm font-extrabold text-[#0F172A]">{i.name}</span>
                      <span className="text-xs font-semibold text-[#64748B]">{KIND_LABEL[kindOf(i)] ?? i.cat} · {i.price ? i.price.replace(/\.00$/, "") : i.level ?? "מחיר לפי פנייה"}</span>
                    </a>
                    <button onClick={() => add(i)} aria-label={`הוספת ${i.name}`} className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full text-white active:scale-90" style={{ background: ORANGE }}>
                      <Plus className="h-4 w-4" />
                    </button>
                  </div>
                ))}
              </div>
            )}

            <div className="rounded-2xl bg-[#070B1A] p-3.5 text-white">
              <div className="flex items-baseline justify-between gap-2">
                <span className="text-sm font-bold text-white/70">סה״כ ({pkg.length} פריטים)</span>
                <span className="text-2xl font-black tabular-nums" dir="ltr" data-testid="total">{fmtShekel(total.sum)}</span>
              </div>
              {total.unpriced > 0 && <p className="mt-1 text-xs font-semibold text-white/60">{total.unpriced} פריטים ללא מחיר קבוע, המחיר בהצעה אישית.</p>}
              <p className="mt-1 text-xs font-semibold text-white/50">{PRICE_NOTE}</p>
            </div>

            {pkg.length > 0 && (
              <a
                href={quoteHref}
                target="_blank"
                rel="noopener noreferrer"
                data-testid="quote"
                className="flex items-center justify-center gap-2 rounded-full px-4 py-3.5 text-base font-black text-white shadow-[0_8px_22px_rgba(37,211,102,0.45)] transition active:scale-95"
                style={{ background: "linear-gradient(135deg, #25D366 0%, #128C7E 100%)" }}
              >
                <Send className="h-5 w-5" /> בקשת הצעת מחיר בוואטסאפ
              </a>
            )}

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

            {pkg.length > 0 && (
              <div className="mt-2 flex flex-col gap-2 border-t border-dashed border-[#CBD5E1] pt-3" data-testid="quote-flow">
                {qMsgs.map((m, i) => <Bubble key={i} m={m} avatar={m.from === "bot" && qMsgs[i - 1]?.from !== "bot"} />)}
                {qStep === "ask" && (
                  <div className="flex gap-2">
                    <button onClick={quoteYes} className={`${cta} flex-1`} style={{ background: "linear-gradient(135deg, #FF8A00 0%, #FF4D00 48%, #FF2D55 100%)" }}>כן</button>
                    <button onClick={quoteNo} className={`${cta} flex-1 bg-white !text-[#0F172A] ring-1 ring-[#CBD5E1]`}>לא תודה</button>
                  </div>
                )}
                {qStep === "declined" && (
                  <button onClick={quoteYes} className={`${chip} self-start`}>בעצם כן, אשמח להצעת מחיר</button>
                )}
                {qStep === "format" && (
                  <div className="flex gap-2">
                    <button onClick={() => quoteFormat("docx")} className={`${cta} flex-1 bg-[#2B579A]`}>📄 קובץ Word</button>
                    <button onClick={() => quoteFormat("pdf")} className={`${cta} flex-1 bg-[#D32F2F]`}>📕 קובץ PDF</button>
                  </div>
                )}
                {(qStep === "form" || qStep === "sending") && (
                  <form onSubmit={submitQuote} noValidate className="flex flex-col gap-2.5 rounded-2xl bg-white p-3 ring-1 ring-[#E2E8F0]" data-testid="quote-form">
                    <label className="flex flex-col gap-1">
                      <span className="text-sm font-extrabold text-[#0F172A]">שם הסוכן <span className="text-[#DC2626]">*</span></span>
                      <input value={agentName} onChange={e => { setAgentName(e.target.value); setQErr(null); }} maxLength={80} autoComplete="name" required className={input} placeholder="שם מלא" />
                    </label>
                    <p className="text-sm font-extrabold text-[#C2410C]">נשמח שתרשום (לא חובה):</p>
                    <label className="flex flex-col gap-1">
                      <span className="text-xs font-bold text-[#64748B]">טלפון</span>
                      <input value={agentPhone} onChange={e => { setAgentPhone(e.target.value); setQErr(null); }} maxLength={20} inputMode="tel" autoComplete="tel" dir="ltr" className={`${input} text-right`} placeholder="050-0000000" />
                    </label>
                    <label className="flex flex-col gap-1">
                      <span className="text-xs font-bold text-[#64748B]">אימייל</span>
                      <input value={agentEmail} onChange={e => { setAgentEmail(e.target.value); setQErr(null); }} maxLength={120} inputMode="email" autoComplete="email" dir="ltr" className={`${input} text-right`} placeholder="name@example.com" />
                    </label>
                    {boundAgent && <p className="text-xs font-bold text-[#16A34A]" data-testid="bound-agent">מחוברים כסוכן: הפרטים והמחירון האישי שלכם מופעלים אוטומטית.</p>}
                    <label className="flex flex-col gap-1">
                      <span className="text-xs font-bold text-[#64748B]">קוד סוכן (אם קיבלתם מאיתנו)</span>
                      <input value={agentCode} onChange={e => { setAgentCode(e.target.value); setQErr(null); setCodeBad(false); setCodePrefill(false); }} maxLength={40} autoComplete="off" autoCapitalize="none" spellCheck={false} dir="ltr" className={`${input} text-right`} placeholder="קוד סוכן" data-testid="agent-code" />
                    </label>
                    {codePrefill && !codeBad && <p className="text-xs font-bold text-[#16A34A]" data-testid="code-prefill">מילאתי את הפרטים לפי קוד הסוכן. אפשר לערוך אם צריך.</p>}
                    {qErr && <p className="text-sm font-bold text-[#DC2626]" role="alert">{qErr}</p>}
                    {codeBad && qStep === "form" && (
                      <button type="button" onClick={() => submitQuote(undefined, true)} className="self-start rounded-full bg-white px-3 py-1.5 text-sm font-extrabold text-[#C2410C] ring-1 ring-[#FED7AA]">
                        להמשיך במחירים לצרכן
                      </button>
                    )}
                    <button type="submit" disabled={qStep === "sending"} className={`${cta} py-3 text-base disabled:opacity-60`} style={{ background: "linear-gradient(135deg, #FF8A00 0%, #FF4D00 48%, #FF2D55 100%)" }}>
                      {qStep === "sending" ? "מכינה את הקובץ…" : `הפקת הצעת מחיר (${qFormat === "pdf" ? "PDF" : "Word"})`}
                    </button>
                    <p className="text-[11px] font-semibold text-[#94A3B8]">הפרטים נשמרים אצלנו רק כדי שנוכל לחזור אליכם לגבי ההצעה. שום דבר לא נשלח אוטומטית.</p>
                  </form>
                )}
                {qStep === "done" && qFile && (
                  <div className="flex flex-wrap gap-2">
                    <a href={qFile.url} download={qFile.name} className={`${chip}`}>⬇️ להוריד שוב</a>
                    <button onClick={() => { setQStep("format"); qSay({ from: "bot", text: "באיזה פורמט תרצו הצעה נוספת?" }); }} className={chip}>הצעה בפורמט אחר</button>
                  </div>
                )}
              </div>
            )}
          </div>
        )}
        <div ref={endRef} />
      </div>
    </section>
  );
}
