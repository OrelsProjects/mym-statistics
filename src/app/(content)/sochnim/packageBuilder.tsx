"use client";

import React, { useEffect, useMemo, useRef, useState } from "react";
import dynamic from "next/dynamic";
import { usePathname } from "next/navigation";
import { ArrowLeftRight, CalendarDays, Check, Copy, ExternalLink, List, Map as MapIcon, MapPin, MessageCircle, Plus, RotateCcw, Search, Send, Share2, Sparkles, X } from "lucide-react";
import {
  DAYS_CHIPS, HOURS_CHIPS, INTERESTS, KIND_LABEL, PEOPLE_CHIPS, SLOT_ICON, SLOT_LABEL, STARTERS, TIERS, WEATHER_URL, WHO_CHIPS,
  alternativesFor, buildItinerary, buildPackage, decodePackageToken, encodePackageToken, kindOf, monthOf, newNonce, packageQuery,
  quoteText, seasonNote, seasonOfMonth, suggestFor, summaryText, tiersFrom, withQty,
  type PackageItem, type Season, type Starter, type TierKey,
} from "./packageData";
import { WISH_ERRORS, WISH_PLACEHOLDER, packageFromWish, parsePackageWish } from "./packageWish";
import { PLACE_BY_ID } from "./places";
import { celebrate } from "./celebrate";
import { AgentPackageTotal, AgentProductPrice, AgentTierSum, fmtAgentShekel, seesAgentPrices, useAgentPrices } from "@/components/agent/AgentProductPrice";
import { AGENT_CODE_REQUIRED, AgentCodeBlock, BecomeAgentPopup, VisitorFields, WhatsAppQuoteButton, useAgentCode, useVisitorContact } from "@/components/agent/useAgentCode";

// the map (Leaflet + OpenStreetMap) is downloaded only when the visitor opens it
const PackageMap = dynamic(() => import("./packageMap"), {
  ssr: false,
  loading: () => <div className="flex h-72 items-center justify-center rounded-2xl bg-white text-sm font-bold text-[#94A3B8] ring-1 ring-[#E2E8F0]">טוענת מפה…</div>,
});

type Step = "interests" | "who" | "people" | "dates" | "days" | "hours" | "built";
type Msg = { from: "bot" | "user"; text: string; weather?: boolean };

/** sessionStorage + ?pkg= token so a quote PDF or a remount can return to the same package, intact. */
export const PACKAGE_BUILDER_STORE = "agents-package-builder-v1";

type SavedPkg = {
  nonce: string;
  people: string | null;
  dates: string;
  days: string | null;
  hours: string | null;
  who: string | null;
  starterLabel?: string | null;
  tier?: TierKey | null;
  ids: string[];
};

function readUrlPkg(items: PackageItem[]): SavedPkg | null {
  if (typeof window === "undefined") return null;
  const q = new URLSearchParams(window.location.search);
  const token = q.get("pkg");
  if (!token) return null;
  const decoded = decodePackageToken(token, items);
  if (!decoded) return null;
  const nonce = token.split(".")[0] || "";
  if (!nonce) return null;
  const tierLabel = q.get("t");
  const tier = (TIERS.find(x => x.label === tierLabel)?.key ?? null) as TierKey | null;
  return {
    nonce,
    people: decoded.people,
    dates: q.get("d") ?? "",
    days: q.get("y"),
    hours: q.get("h"),
    who: q.get("g"),
    starterLabel: q.get("g"),
    tier,
    ids: decoded.items.map(i => i.id),
  };
}

function readStoredPkg(): SavedPkg | null {
  try {
    const raw = sessionStorage.getItem(PACKAGE_BUILDER_STORE);
    if (!raw) return null;
    const s = JSON.parse(raw) as SavedPkg;
    if (!s || typeof s !== "object" || !Array.isArray(s.ids) || typeof s.nonce !== "string" || !s.nonce) return null;
    return s;
  } catch {
    return null;
  }
}

/** Open the package tab after a remount (browser back, /package, or a ?pkg= return link). */
export function hasStoredPackage(): boolean {
  if (typeof window === "undefined") return false;
  if (new URLSearchParams(window.location.search).get("pkg")) return true;
  if (/(?:^|\/)package\/?$/.test(window.location.pathname)) return true;
  try {
    return !!sessionStorage.getItem(PACKAGE_BUILDER_STORE);
  } catch {
    return false;
  }
}


const ORANGE = "#F95C19";
const norm = (t: string) => t.toLowerCase().replace(/['"`׳״’‘”“]/g, "");
const chip = "inline-flex min-h-11 items-center rounded-full bg-white px-3.5 text-sm font-extrabold text-[#0F172A] ring-1 ring-[#CBD5E1] transition active:scale-95";
const cta = "flex items-center justify-center gap-1.5 rounded-full px-4 py-2.5 text-sm font-extrabold text-white transition active:scale-95";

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


/** Clear cancel of a finished package: back to the first question, with nothing selected. */
function ResetPackageButton({ onReset }: { onReset: () => void }) {
  const [ask, setAsk] = useState(false);
  if (!ask) {
    return (
      <button
        type="button"
        data-testid="reset-package"
        onClick={() => setAsk(true)}
        className="flex min-h-11 w-full items-center justify-center gap-2 rounded-full border-2 border-[#DC2626] bg-white px-4 py-2.5 text-base font-extrabold text-[#DC2626] transition active:scale-[0.98]"
      >
        <RotateCcw className="h-5 w-5 shrink-0" />
        ביטול החבילה והתחלה מחדש
      </button>
    );
  }
  return (
    <div data-testid="reset-package-confirm" className="flex flex-col gap-2 rounded-2xl bg-[#FEF2F2] p-3 ring-1 ring-[#FECACA]">
      <p className="text-sm font-extrabold text-[#991B1B]">לבטל את החבילה ולהתחיל מחדש?</p>
      <div className="flex gap-2">
        <button type="button" data-testid="reset-package-yes" onClick={onReset} className="flex min-h-11 flex-1 items-center justify-center rounded-full bg-[#DC2626] px-4 text-sm font-extrabold text-white transition active:scale-[0.98]">
          כן, לבטל
        </button>
        <button type="button" data-testid="reset-package-no" onClick={() => setAsk(false)} className="flex min-h-11 flex-1 items-center justify-center rounded-full bg-white px-4 text-sm font-extrabold text-[#0F172A] ring-1 ring-[#CBD5E1] transition active:scale-[0.98]">
          לא
        </button>
      </div>
    </div>
  );
}

/** The greeting bubble, replaced by Moran's free-text request. The chips underneath are unchanged. */
function WishBanner({
  value, onChange, onSubmit, busy, error,
}: {
  value: string;
  onChange: (v: string) => void;
  onSubmit: (e: React.FormEvent) => void;
  busy: boolean;
  error: string | null;
}) {
  return (
    <form
      onSubmit={onSubmit}
      dir="rtl"
      data-testid="package-wish"
      aria-busy={busy}
      className="flex w-full flex-col gap-2.5 rounded-2xl bg-white p-2.5 shadow-sm ring-1 ring-[#F4C7A8] sm:max-w-2xl sm:p-4"
    >
      <div className="flex items-center gap-2.5">
        <img
          src="/moran-avatar.jpg"
          alt="מורן"
          width={72}
          height={72}
          data-testid="moran-avatar"
          className="h-12 w-12 shrink-0 rounded-full object-cover shadow-md ring-2 ring-white sm:h-[4.5rem] sm:w-[4.5rem]"
        />
        <p className="min-w-0 text-base font-black leading-tight text-[#9A3412] sm:text-lg">היי, אני מורן</p>
      </div>
      <textarea
        value={value}
        onChange={e => onChange(e.target.value.slice(0, 500))}
        rows={3}
        maxLength={500}
        dir="rtl"
        placeholder={WISH_PLACEHOLDER}
        aria-label={WISH_PLACEHOLDER}
        aria-invalid={error ? true : undefined}
        disabled={busy}
        data-testid="package-wish-input"
        className="min-h-[6.75rem] w-full resize-y rounded-xl bg-[#FFF7ED] px-3 py-2.5 text-base font-semibold leading-relaxed text-[#0F172A] outline-none ring-1 ring-[#FED7AA] placeholder:font-semibold placeholder:text-[#9A3412]/65 focus:ring-2 focus:ring-[#F95C19] disabled:opacity-60 sm:min-h-[7.5rem] sm:text-lg"
      />
      {error && (
        <p role="alert" data-testid="package-wish-error" className="text-sm font-bold leading-snug text-[#B91C1C] sm:text-base">
          {error}
        </p>
      )}
      <button
        type="submit"
        disabled={busy}
        data-testid="package-wish-send"
        aria-label="שליחה למורן"
        className="flex min-h-12 w-full items-center justify-center gap-2 rounded-full bg-[#c2410c] px-5 text-base font-extrabold text-white shadow-[0_6px_14px_rgba(194,65,12,0.28)] transition active:scale-[0.98] disabled:opacity-60 sm:w-auto sm:self-start sm:px-8 sm:text-lg"
      >
        {busy ? "מורן מרכיבה את החבילה…" : (<><Send className="h-5 w-5 -scale-x-100" /> שליחה למורן</>)}
      </button>
    </form>
  );
}

export default function PackageBuilder({ items }: { items: PackageItem[] }) {
  const ipad = (usePathname() || "").startsWith("/ipad");
  const agentPrices = useAgentPrices();
  const onlyAgent = !ipad && seesAgentPrices(agentPrices);
  const [msgs, setMsgs] = useState<Msg[]>([]);
  const [step, setStep] = useState<Step>("interests");
  const [picked, setPicked] = useState<string[]>([]);
  const [who, setWho] = useState<string | null>(null);
  const [people, setPeople] = useState<string | null>(null);
  const [dates, setDates] = useState("");
  const [days, setDays] = useState<string | null>(null);
  const [hours, setHours] = useState<string | null>(null);
  const [pkg, setPkg] = useState<PackageItem[]>([]);
  const [itemNotes, setItemNotes] = useState<Record<string, string>>({});
  const [adding, setAdding] = useState(false);
  const [q, setQ] = useState("");
  const [peopleInput, setPeopleInput] = useState("");
  const [datesInput, setDatesInput] = useState("");
  const [daysInput, setDaysInput] = useState("");
  const [hoursInput, setHoursInput] = useState("");
  const [wish, setWish] = useState("");
  const [wishBusy, setWishBusy] = useState(false);
  const [wishErr, setWishErr] = useState<string | null>(null);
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
  const agent = useAgentCode();
  const visitor = useVisitorContact();
  const [tried, setTried] = useState(false);
  const [promo, setPromo] = useState(false);
  const [qErr, setQErr] = useState<string | null>(null);
  const [qFile, setQFile] = useState<{ url: string; name: string } | null>(null);
  const endRef = useRef<HTMLDivElement>(null);
  const started = useRef(false);

  const say = (...m: Msg[]) => setMsgs(prev => [...prev, ...m]);

  const applySaved = (saved: SavedPkg) => {
    const next = saved.ids.map(id => items.find(i => i.id === id)).filter((i): i is PackageItem => !!i);
    if (!next.length) return false;
    setNonce(saved.nonce);
    setPeople(saved.people);
    setDates(saved.dates || "");
    setDays(saved.days);
    setHours(saved.hours);
    setWho(saved.who);
    setStarter(STARTERS.find(s => s.label === saved.starterLabel) ?? null);
    setPkg(next);
    setBase(next);
    setTier(saved.tier ?? "rec");
    setView("plan");
    setStep("built");
    setMsgs([{ from: "bot", text: "זו החבילה שערכתם. אפשר להמשיך לערוך או לבקש הצעת מחיר." }]);
    setQStep("ask");
    setQMsgs([{ from: "bot", text: "רוצים לקבל הצעת מחיר לחבילה שבחרתם?" }]);
    return true;
  };

  useEffect(() => {
    if (started.current) return;
    started.current = true;
    const fromUrl = readUrlPkg(items);
    const fromStore = fromUrl ? null : readStoredPkg();
    if (fromUrl && applySaved(fromUrl)) return;
    if (fromStore && applySaved(fromStore)) return;
    setNonce(newNonce());
    setMsgs([]);
  }, [items]);

  useEffect(() => {
    const stepEl = typeof document !== "undefined" ? document.querySelector<HTMLElement>("[data-testid='builder-step']") : null;
    if (stepEl && (step === "days" || step === "hours" || step === "dates")) {
      stepEl.scrollIntoView({ block: "center", behavior: "smooth" });
      return;
    }
    if (msgs.length > 2) endRef.current?.scrollIntoView({ block: "nearest", behavior: "smooth" }); // html scroll-padding-top + section scroll-mt keep this clear of the sticky agent bar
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
      out.push({ from: "bot", text: "כדי שאוכל להרכיב חבילה, בחרו עוד לפחות נושא אחד מהרשימה (אטרקציות, לינה, סדנאות ופעילויות...)." });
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
    // always ask days then hours after dates, also when a ready-made starter was chosen
    say({ from: "user", text: t || "עוד לא נקבע" }, { from: "bot", text: "לכמה ימים תרצו את החבילה?" });
    setStep("days");
  };

  const finish = (
    nextDays: string | null,
    nextHours: string | null,
    nextDates: string = dates,
    fromWish?: { interests: string[]; who: string | null; people: string | null; season: Season | null; text: string; items: PackageItem[] },
  ) => {
    const interests = fromWish?.interests ?? picked;
    const nextWho = fromWish ? fromWish.who : who;
    const mo = monthOf(nextDates);
    const se = fromWish?.season ?? seasonOfMonth(mo.month);
    setSeason({ s: se, fromDates: fromWish?.season ? true : mo.fromDates });
    const built = fromWish?.items ?? buildPackage(items, { interests, who: nextWho, days: nextDays, hours: nextHours, season: se });
    if (fromWish) {
      setPicked(interests);
      setWho(nextWho);
      setPeople(fromWish.people);
      setDates(nextDates);
      setDays(nextDays);
      setHours(nextHours);
    }
    setPkg(built);
    setBase(built);
    setTier("rec");
    setView("plan");
    setQStep("ask");
    setQMsgs([{ from: "bot", text: "רוצים לקבל הצעת מחיר לחבילה שבחרתם?" }]);
    setQErr(null);
    if (built.length) celebrate();
    const reply = built.length
      ? fromWish
        ? `הרכבתי לכם חבילה של ${built.length} פריטים מהקטלוג, לפי מה שכתבתם. אפשר להחליף או להסיר פריטים, לבחור רמת חבילה, ובסוף לבקש הצעת מחיר.`
        : `הרכבתי לכם חבילה של ${built.length} פריטים מהקטלוג, מסודרת כלו״ז יומי. אפשר להחליף או להסיר פריטים, לבחור רמת חבילה, ובסוף לבקש הצעת מחיר.`
      : "לא מצאתי מוצרים מתאימים בקטלוג. אפשר להוסיף פריטים ידנית.";
    if (fromWish) say({ from: "user", text: fromWish.text }, { from: "bot", text: reply });
    else say({ from: "bot", text: reply });
    setStep("built");
  };

  const sendWish = async (e?: React.FormEvent) => {
    e?.preventDefault();
    const text = wish.trim().slice(0, 500);
    if (!text) {
      setWishErr(WISH_ERRORS.empty);
      return;
    }
    if (wishBusy) return;
    setWishBusy(true);
    setWishErr(null);
    try {
      // let the loading label paint before the catalog pick runs
      await new Promise(r => setTimeout(r, 30));
      const parsed = parsePackageWish(text);
      if (!parsed.ok) {
        setWishErr(parsed.error);
        return;
      }
      const built = packageFromWish(items, parsed.wish);
      if (!built.length) {
        setWishErr(WISH_ERRORS.none);
        return;
      }
      if (parsed.wish.weather) {
        say({
          from: "bot",
          weather: true,
          text: "לגבי מזג האוויר: אין לנו באתר נתוני מזג אוויר מעודכנים, ובשביל לא לנחש מספרים הנה קישור לתחזית אילת הנוכחית.",
        });
      }
      setWish("");
      finish(parsed.wish.days, parsed.wish.hours, parsed.wish.dates ?? "", {
        interests: parsed.wish.interests,
        who: parsed.wish.who,
        people: parsed.wish.people,
        season: parsed.wish.season,
        text,
        items: built,
      });
    } catch {
      setWishErr(WISH_ERRORS.fail);
    } finally {
      setWishBusy(false);
    }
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
    try { sessionStorage.removeItem(PACKAGE_BUILDER_STORE); } catch { /* private mode */ }
    if (typeof window !== "undefined") {
      const u = new URL(window.location.href);
      if (u.searchParams.has("pkg")) {
        u.searchParams.delete("pkg");
        u.searchParams.delete("d");
        u.searchParams.delete("y");
        u.searchParams.delete("h");
        u.searchParams.delete("g");
        u.searchParams.delete("t");
        window.history.replaceState(null, "", u.pathname + (u.search ? u.search : "") + u.hash);
      }
    }
    setMsgs([]);
    setWish("");
    setWishErr(null);
    setWishBusy(false);
    setStarter(null);
    setQStep("ask");
    setQMsgs([]);
    setQFile(null);
    setQErr(null);
    setQFormat("pdf");
    setTried(false);
    setPromo(false);
    setCopied(false);
    setQ("");
    setPeopleInput("");
    setDatesInput("");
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
  const lines = useMemo(() => withQty(pkg, people), [pkg, people]);
  const plan = useMemo(() => buildItinerary(lines, { days, hours, season: season?.s }), [lines, days, hours, season]);
  const suggestions = useMemo(() => (pkg.length ? suggestFor(pkg, items, focus && pkg.some(p => p.id === focus.id) ? focus : null, 3, who) : []), [pkg, items, focus, who]);
  const noPlace = pkg.filter(i => !i.place);

  const link = useMemo(() => {
    if (!pkg.length || !nonce || typeof window === "undefined") return "";
    const q = packageQuery({ dates, days, hours, group, tier: tierLabel });
    return `${window.location.origin}/k/${encodePackageToken(nonce, people, pkg)}${q}`;
  }, [pkg, nonce, people, dates, days, hours, group, tierLabel]);

  const meta = { people, dates, days, hours };
  const waUrl = link ? `https://wa.me/?text=${encodeURIComponent(summaryText(lines, { ...meta, url: link }))}` : "";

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
      await navigator.share({ title: "החבילה שלי באילת", text: summaryText(lines, meta), url: link });
    } catch {
      /* cancelled */
    }
  };

  const query = norm(q.trim());
  const pickList = useMemo(() => {
    const free = items.filter(i => !pkg.some(p => p.id === i.id));
    return (query ? free.filter(i => norm(`${i.name} ${i.short} ${i.cat}`).includes(query)) : free.sort((a, b) => b.rank - a.rank)).slice(0, 25);
  }, [items, pkg, query]);

  useEffect(() => {
    if (step !== "built" || !pkg.length || !nonce || typeof window === "undefined") return;
    const saved: SavedPkg = {
      nonce,
      people,
      dates,
      days,
      hours,
      who,
      starterLabel: starter?.label ?? who,
      tier,
      ids: pkg.map(i => i.id),
    };
    try { sessionStorage.setItem(PACKAGE_BUILDER_STORE, JSON.stringify(saved)); } catch { /* private mode */ }
  }, [step, pkg, nonce, people, dates, days, hours, who, starter, tier]);

  const qSay = (...m: Msg[]) => setQMsgs(prev => [...prev, ...m]);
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
  const submitQuote = async (e?: React.FormEvent) => {
    e?.preventDefault();
    setTried(true);
    if (!agent.sessionChecked) return;
    const asAgent = agent.isAgent;
    let name = "", phone = "", email = "", code = "";
    if (asAgent) {
      if (agent.status === "checking") return;
      code = agent.code.trim();
      if (!code || agent.status !== "ok" || !agent.contact) return setQErr(AGENT_CODE_REQUIRED);
      name = (agent.contact.agentName || "").trim(); phone = (agent.contact.agentPhone || "").trim(); email = (agent.contact.agentEmail || "").trim();
    } else {
      if (!visitor.valid) return;
      name = visitor.name.trim(); phone = visitor.phone.trim(); email = visitor.email.trim();
    }
    setQErr(null);
    setQStep("sending");
    try {
      const r = await fetch("/api/package-quotes", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ agentName: name || null, agentPhone: phone || null, agentEmail: email || null, agentCode: asAgent ? code : null, format: qFormat, packageUrl: link, notes: ipad ? undefined : itemNotes, surface: ipad ? undefined : "pc" }),
      });
      if (!r.ok) {
        const err = r.status === 400 ? (await r.clone().json().catch(() => null))?.error : null;
        if (asAgent && (err === "code" || err === "code_required")) {
          setQErr(AGENT_CODE_REQUIRED);
          setQStep("form");
          return;
        }
        throw new Error(String(r.status));
      }
      const blob = await r.blob();
      const cd = r.headers.get("Content-Disposition") ?? "";
      const fname = cd.match(/filename="([^"]+)"/)?.[1] ?? `quote.${qFormat}`;
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.target = "_blank";
      a.rel = "noopener noreferrer";
      // iOS Safari ignores download and may replace this tab; omit it there so the file opens in a new tab.
      const ios = /iP(ad|hone|od)/i.test(navigator.userAgent) || (/Macintosh/i.test(navigator.userAgent) && (navigator.maxTouchPoints || 0) > 1);
      if (!ios) a.download = fname;
      document.body.appendChild(a);
      a.click();
      a.remove();
      setQFile({ url, name: fname });
      qSay(
        { from: "user", text: "הפקת הצעת מחיר" },
        { from: "bot", text: `הצעת המחיר מוכנה והורדה למכשיר שלכם (${qFormat === "pdf" ? "PDF" : "Word"}) ✅ ${asAgent ? "המחירים בהצעה לפי המחירון של קוד הסוכן שלכם" : "המחירים בהצעה לפי המחירים שבאתר"}, והמחירים הסופיים יאושרו מולנו. תודה!` },
      );
      setQStep("done");
      if (!asAgent) setPromo(true);
    } catch {
      setQErr("משהו השתבש בהפקת הקובץ. נסו שוב בעוד רגע.");
      setQStep("form");
    }
  };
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
              <AgentProductPrice itemId={a.id} catalogPrice={a.price} level={a.level} fallback={a.cat} variant="inline" onlyAgent={onlyAgent} />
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
          <span className="break-words text-[13px] font-extrabold leading-snug text-[#0F172A]">{i.name}{(i.qty ?? 1) > 1 && <span data-testid="item-qty" className="ms-1 text-[#C2410C]">×{i.qty}</span>}</span>
          <AgentProductPrice itemId={i.id} catalogPrice={i.price} level={i.level} fallback="מחיר לפי פנייה" variant="inline" onlyAgent={onlyAgent} qty={i.qty} />
        </a>
        {actions(i)}
      </div>
      {!ipad && <ItemNote value={itemNotes[i.id] || ""} onChange={v => setItemNotes(n => ({ ...n, [i.id]: v }))} />}
      {swapFor === i.id && swapPanel(i)}
    </div>
  );
  const card = (i: PackageItem) => (
    <div key={i.id} className="flex flex-col gap-1.5">
      <article className="flex items-stretch gap-2.5 overflow-hidden rounded-2xl bg-white p-2 shadow-sm ring-1 ring-[#E2E8F0]">
        {i.thumb ? <img src={i.thumb} alt="" loading="lazy" className="h-[4.5rem] w-[4.5rem] shrink-0 rounded-xl object-cover" /> : <span className="h-[4.5rem] w-[4.5rem] shrink-0 rounded-xl bg-[#F1F5F9]" />}
        <a href={`/s/${i.token}`} target="_blank" rel="noopener noreferrer" className="flex min-w-0 flex-1 flex-col justify-center gap-0.5">
          <span className="break-words text-sm font-extrabold leading-snug text-[#0F172A]">{i.name}{(i.qty ?? 1) > 1 && <span data-testid="item-qty" className="ms-1 text-[#C2410C]">×{i.qty}</span>}</span>
          <span className="text-xs font-semibold text-[#94A3B8]">{i.cat}</span>
          <AgentProductPrice itemId={i.id} catalogPrice={i.price} level={i.level} fallback="מחיר לפי פנייה" variant="stack" onlyAgent={onlyAgent} qty={i.qty} />
        </a>
        {actions(i)}
      </article>
      {!ipad && <ItemNote value={itemNotes[i.id] || ""} onChange={v => setItemNotes(n => ({ ...n, [i.id]: v }))} />}
      {swapFor === i.id && swapPanel(i)}
    </div>
  );

function ItemNote({ value, onChange }: { value: string; onChange: (v: string) => void }) {
  return (
    <label className="flex flex-col gap-1">
      <span className="text-[11px] font-black text-[#475569]">הערות פריט</span>
      <textarea
        value={value}
        onChange={e => onChange(e.target.value.slice(0, 500))}
        rows={2}
        placeholder="למשל: limited to X people"
        aria-label="הערות פריט"
        data-testid="item-note"
        className="w-full resize-y rounded-lg bg-white px-2 py-1.5 text-sm font-semibold text-[#0F172A] outline-none ring-1 ring-[#E2E8F0] focus:ring-2 focus:ring-[#F95C19]"
      />
    </label>
  );
}

  return (
    <section aria-label="הרכיבו חבילה" className="scroll-mt-[5.5rem] overflow-hidden rounded-[1.25rem] bg-[#fff6ee] shadow-sm ring-1 ring-[rgba(194,90,20,0.28)]">
      <div className="flex items-center gap-2 bg-gradient-to-l from-[#f3c9a4] to-[#ffe4cc] px-3.5 py-2.5 text-[#7c2d12]">
        <Sparkles className="h-5 w-5 text-[#c2410c]" />
        <span className="text-base font-black">הרכיבו חבילה</span>
        {step !== "interests" && step !== "built" && (
          <button onClick={restart} className="mr-auto flex min-h-11 items-center gap-1 rounded-full bg-white/80 px-3 text-xs font-bold text-[#9a3412]">
            <RotateCcw className="h-3.5 w-3.5" /> מחדש
          </button>
        )}
      </div>

      <div className="flex flex-col gap-2 p-3">
        {step === "interests" && (
          <WishBanner value={wish} onChange={v => { setWish(v); if (wishErr) setWishErr(null); }} onSubmit={sendWish} busy={wishBusy} error={wishErr} />
        )}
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
            <button onClick={confirmInterests} disabled={!picked.length} className={`${cta} bg-[#c2410c] shadow-[0_6px_14px_rgba(194,65,12,0.28)] self-start disabled:opacity-40`}>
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
              <button type="submit" className={`${cta} bg-[#c2410c] shadow-[0_6px_14px_rgba(194,65,12,0.28)]`}>אישור</button>
            </form>
          </div>
        )}

        {step === "dates" && (
          <div className="relative z-10 flex scroll-mt-28 flex-col gap-2 pt-1" data-testid="builder-step" data-step="dates">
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
              <button type="submit" className={`${cta} bg-[#c2410c] shadow-[0_6px_14px_rgba(194,65,12,0.28)]`}>אישור</button>
            </form>
          </div>
        )}


        {step === "days" && (
          <div className="relative z-10 flex scroll-mt-28 flex-col gap-2 pt-1" data-testid="builder-step" data-step="days">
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
              <button type="submit" className={`${cta} bg-[#c2410c] shadow-[0_6px_14px_rgba(194,65,12,0.28)]`}>אישור</button>
            </form>
          </div>
        )}

        {step === "hours" && (
          <div className="relative z-10 flex scroll-mt-28 flex-col gap-2 pt-1" data-testid="builder-step" data-step="hours">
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
              <button type="submit" className={`${cta} bg-[#c2410c] shadow-[0_6px_14px_rgba(194,65,12,0.28)]`}>אישור</button>
            </form>
          </div>
        )}

        {step === "built" && (
          <div className="flex flex-col gap-2.5 pt-1" data-testid="package">
            <ResetPackageButton onReset={restart} />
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
                    const on = tier === t.key;
                    return (
                      <button
                        key={t.key}
                        onClick={() => pickTier(t.key)}
                        aria-pressed={on}
                        className={`flex flex-col items-center gap-0.5 rounded-2xl px-1.5 py-2 text-center ring-1 transition active:scale-95 ${on ? "text-white ring-transparent shadow-md" : "bg-white text-[#0F172A] ring-[#E2E8F0]"}`}
                        style={on ? { background: "#c2410c" } : undefined}
                      >
                        <span className="text-sm font-black">{t.icon} {t.label}</span>
                        <AgentTierSum items={withQty(tiers[t.key], people)} highlight={on} onlyAgent={onlyAgent} />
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
                        <button onClick={() => applyTier(askKeep, true)} className={`${cta} flex-1`} style={{ background: "#c2410c" }}>כן</button>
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
                  className={`flex items-center justify-center gap-1 rounded-full py-2 text-sm font-extrabold transition ${view === k ? "bg-[#c2410c] text-white" : "text-[#7c2d12]"}`}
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

            {view === "list" && <div className="flex flex-col gap-2.5" data-testid="list">{lines.map(i => card(i))}</div>}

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
                      <span className="text-xs font-semibold text-[#64748B]">{KIND_LABEL[kindOf(i)] ?? i.cat}</span>
                      <AgentProductPrice itemId={i.id} catalogPrice={i.price} level={i.level} fallback="מחיר לפי פנייה" variant="inline" onlyAgent={onlyAgent} />
                    </a>
                    <button onClick={() => add(i)} aria-label={`הוספת ${i.name}`} className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full text-white active:scale-90" style={{ background: ORANGE }}>
                      <Plus className="h-4 w-4" />
                    </button>
                  </div>
                ))}
              </div>
            )}

            <AgentPackageTotal items={lines} note={onlyAgent ? "הסכום הוא סכום מחירי הסוכן בלבד. פריט בלי מחיר סוכן לא נכנס לסכום." : PRICE_NOTE} onlyAgent={onlyAgent} />

            {pkg.length > 0 && (
              <WhatsAppQuoteButton
                text={quoteText(lines, {
                  group,
                  tier: tierLabel,
                  people,
                  dates,
                  days,
                  hours,
                  url: link,
                  notes: ipad ? undefined : itemNotes,
                  priceText: onlyAgent
                    ? i => {
                        const n = agentPrices.prices[i.id]?.agent;
                        return n != null ? fmtAgentShekel(n) : "בהצעה";
                      }
                    : undefined,
                })}
              />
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
                        <AgentProductPrice itemId={i.id} catalogPrice={i.price} level={i.level} fallback={i.cat} variant="inline" onlyAgent={onlyAgent} />
                      </span>
                      <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full text-white" style={{ background: ORANGE }}><Plus className="h-4 w-4" /></span>
                    </button>
                  ))}
                </div>
              </div>
            )}

            {pkg.length > 0 && !shared && (
              <button onClick={() => setShared(true)} className={`${cta} bg-[#c2410c] shadow-[0_6px_14px_rgba(194,65,12,0.28)]`}>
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
                    <button onClick={quoteYes} className={`${cta} flex-1`} style={{ background: "#c2410c" }}>כן</button>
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
                    {!agent.sessionChecked ? <p className="text-xs font-bold text-[#64748B]">רגע…</p> : agent.isAgent ? <AgentCodeBlock api={agent} showErr={tried} /> : <VisitorFields v={visitor} showErr={tried} />}
                    {qErr && qErr !== AGENT_CODE_REQUIRED && <p className="text-sm font-bold text-[#DC2626]" role="alert" data-testid="quote-form-error">{qErr}</p>}
                    <button type="submit" disabled={qStep === "sending" || !agent.sessionChecked || (agent.isAgent && agent.status === "checking")} className={`${cta} py-3 text-base disabled:opacity-60`} style={{ background: "#c2410c" }}>
                      {qStep === "sending" ? "מכינה את הקובץ…" : `הפקת הצעת מחיר (${qFormat === "pdf" ? "PDF" : "Word"})`}
                    </button>
                    <p className="text-[11px] font-semibold text-[#94A3B8]">הפרטים נשמרים אצלנו רק כדי שנוכל לחזור אליכם לגבי ההצעה. שום דבר לא נשלח אוטומטית.</p>
                  </form>
                )}
                {qStep === "done" && qFile && (
                  <div className="flex flex-wrap gap-2">
                    <a href={qFile.url} download={qFile.name} target="_blank" rel="noopener noreferrer" className={`${chip}`}>⬇️ להוריד שוב</a>
                    <button type="button" data-testid="back-to-package" className={chip} onClick={() => { setPromo(false); document.querySelector<HTMLElement>("[data-testid='package']")?.scrollIntoView({ block: "start", behavior: "smooth" }); }}>חזרה לחבילה</button>
                    {link && <a href={link} target="_blank" rel="noopener noreferrer" data-testid="package-link" className={chip}>קישור לחבילה</a>}
                    <button onClick={() => { setQStep("format"); qSay({ from: "bot", text: "באיזה פורמט תרצו הצעה נוספת?" }); }} className={chip}>הצעה בפורמט אחר</button>
                  </div>
                )}
              </div>
            )}
            <ResetPackageButton onReset={restart} />
          </div>
        )}
        {promo && <BecomeAgentPopup onClose={() => setPromo(false)} />}
        <div ref={endRef} className="scroll-mt-[5.5rem]" />
      </div>
    </section>
  );
}
