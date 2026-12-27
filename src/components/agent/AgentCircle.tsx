"use client";

import React, { useEffect, useId, useRef, useState } from "react";
import { createPortal } from "react-dom";
import Link from "next/link";
import { getSession, signIn, signOut } from "next-auth/react";
import { destinationForExistingSession } from "@/auth/loginDestination";
import { ChevronLeft, ChevronRight, KeyRound, LayoutDashboard, LogIn, LogOut, Settings, ShieldCheck, Users } from "lucide-react";
import { useAgentPrices } from "./AgentProductPrice";

/** Start the Google sign-in for a travel agent (the cookie tells the server this is an agent, not staff). Used on /agent, not on the public catalog circle. */
export function startAgentLogin(callbackUrl?: string) {
  document.cookie = "agent_login=1; path=/; max-age=900; SameSite=Lax";
  return signIn("google", { callbackUrl: callbackUrl ?? window.location.href });
}

const initialsOf = (name?: string | null, email?: string | null) => {
  const n = (name || email || "").trim();
  if (!n) return "?";
  const parts = n.split(/\s+/);
  return (parts[0]?.[0] ?? "") + (parts[1]?.[0] ?? parts[0]?.[1] ?? "");
};

export function Photo({ src, name, email, size }: { src?: string | null; name?: string | null; email?: string | null; size: number }) {
  const [bad, setBad] = useState(false);
  return src && !bad ? (
    // Google profile photos come from lh3.googleusercontent.com; plain <img> so no image-domain config is needed
    <img src={src} alt={name ?? ""} width={size} height={size} referrerPolicy="no-referrer" onError={() => setBad(true)} className="rounded-full object-cover" style={{ width: size, height: size }} />
  ) : (
    <span className="flex items-center justify-center rounded-full bg-[#FFEDD5] font-black text-[#C2410C]" style={{ width: size, height: size, fontSize: size * 0.38 }}>
      {initialsOf(name, email)}
    </span>
  );
}

interface CodeMe {
  signedIn: boolean;
  staff?: boolean;
  linked?: boolean;
  via?: "code" | "google";
  name?: string | null;
  email?: string;
  image?: string | null;
  code?: string;
}

const CIRCLE_BG = { background: "linear-gradient(135deg, #FF8A00 0%, #FF4D00 55%, #FF2D55 100%)" };

type AccessTone = "default" | "pills" | "sand" | "olive";

type AccessLocale = "he" | "en" | "ru";

function accessLtr(locale: AccessLocale) {
  return locale !== "he";
}

const ACCESS_COPY = {
  he: {
    agentLogin: "כניסת סוכן",
    siteLogin: "התחברות",
    close: "סגירה",
    agentTitle: "כניסת סוכן",
    agentHint: "הזינו את קוד הסוכן שקיבלתם מהאתר. זה כל מה שצריך — בלי חשבון גוגל.",
    agentCode: "קוד סוכן",
    agentPlaceholder: "לדוגמה r125",
    agentNeedCode: "נא להזין את קוד הסוכן שקיבלתם מהאתר.",
    agentMissing: "הקוד לא נמצא. בדקו את הקוד שקיבלתם מהאתר ונסו שוב.",
    checking: "בודקת…",
    enter: "כניסה",
    adminTitle: "התחברות מנהל",
    adminHint: "התחברות לצוות ולמנהל האתר עם חשבון גוגל. אחרי ההתחברות רואים את כל המחירים, מסכי הצוות ועריכת מחירים.",
    google: "התחברות עם Google",
    agentsUseCode: "סוכנים נכנסים עם קוד סוכן, בלי חשבון גוגל.",
    staffScreens: "מסכי צוות",
    logout: "יציאה",
    menu: "תפריט",
    closeMenu: "סגירת התפריט",
    staff: "צוות",
    adminMode: "מצב מנהל",
    signIn: "כניסה",
    agent: "סוכן",
    agentMode: "מצב סוכן",
    myArea: "האזור שלי",
    account: "חשבון",
    adminSite: "לאתר הניהול",
    staffLinks: {
      "/messages": "הודעות וניהול",
      "/catalog-prices": "מחירי קטלוג (צרכן / לקוח / סוכן)",
      "/package-quotes": "בקשות הצעת מחיר",
      "/agent-codes": "קודי סוכנים",
      "/prices": "מחירונים",
      "/prices?tab=suppliers": "מחירון ספקים",
      "/sochnim": "תצוגת צוות של הקטלוג",
    } as Record<string, string>,
  },
  en: {
    agentLogin: "Agent login",
    siteLogin: "Sign in",
    close: "Close",
    agentTitle: "Agent login",
    agentHint: "Enter the agent code you received from the site. That is all you need — no Google account.",
    agentCode: "Agent code",
    agentPlaceholder: "For example r125",
    agentNeedCode: "Please enter the agent code you received from the site.",
    agentMissing: "That code was not found. Check the code you received and try again.",
    checking: "Checking…",
    enter: "Enter",
    adminTitle: "Admin sign-in",
    adminHint: "Staff and site admin sign in with a Google account. After signing in you can see all prices, staff screens and price editing.",
    google: "Sign in with Google",
    agentsUseCode: "Agents sign in with an agent code, without a Google account.",
    staffScreens: "Staff screens",
    logout: "Sign out",
    menu: "Menu",
    closeMenu: "Close menu",
    staff: "Staff",
    adminMode: "Admin mode",
    signIn: "Sign in",
    agent: "Agent",
    agentMode: "Agent mode",
    myArea: "My area",
    account: "Account",
    adminSite: "Admin site",
    staffLinks: {
      "/messages": "Messages and admin",
      "/catalog-prices": "Catalog prices (consumer / customer / agent)",
      "/package-quotes": "Quote requests",
      "/agent-codes": "Agent codes",
      "/prices": "Price lists",
      "/prices?tab=suppliers": "Supplier price list",
      "/sochnim": "Staff catalog view",
    } as Record<string, string>,
  },
  ru: {
    agentLogin: "Вход для агента",
    siteLogin: "Войти",
    close: "Закрыть",
    agentTitle: "Вход для агента",
    agentHint: "Введите код агента, который вы получили на сайте. Больше ничего не нужно — аккаунт Google не требуется.",
    agentCode: "Код агента",
    agentPlaceholder: "Например r125",
    agentNeedCode: "Введите код агента, который вы получили на сайте.",
    agentMissing: "Код не найден. Проверьте код и попробуйте снова.",
    checking: "Проверяем…",
    enter: "Войти",
    adminTitle: "Вход администратора",
    adminHint: "Сотрудники и администратор входят через аккаунт Google. После входа видны все цены, экраны сотрудников и редактирование цен.",
    google: "Войти через Google",
    agentsUseCode: "Агенты входят по коду агента, без аккаунта Google.",
    staffScreens: "Экраны сотрудников",
    logout: "Выйти",
    menu: "Меню",
    closeMenu: "Закрыть меню",
    staff: "Сотрудники",
    adminMode: "Режим администратора",
    signIn: "Войти",
    agent: "Агент",
    agentMode: "Режим агента",
    myArea: "Мой раздел",
    account: "Аккаунт",
    adminSite: "Сайт администрирования",
    staffLinks: {
      "/messages": "Сообщения и управление",
      "/catalog-prices": "Цены каталога (потребитель / клиент / агент)",
      "/package-quotes": "Запросы коммерческих предложений",
      "/agent-codes": "Коды агентов",
      "/prices": "Прайс-листы",
      "/prices?tab=suppliers": "Прайс поставщиков",
      "/sochnim": "Каталог для сотрудников",
    } as Record<string, string>,
  },
};

function LoginPrompt({ onClose, tone = "default", locale = "he" }: { onClose: () => void; tone?: AccessTone; locale?: AccessLocale }) {
  const copy = ACCESS_COPY[locale];
  const [code, setCode] = useState("");
  const [err, setErr] = useState("");
  const [busy, setBusy] = useState(false);
  const inputId = useId();
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    const t = window.setTimeout(() => inputRef.current?.focus(), 50);
    const onKey = (e: KeyboardEvent) => { if (e.key === "Escape") onClose(); };
    document.addEventListener("keydown", onKey);
    return () => { window.clearTimeout(t); document.removeEventListener("keydown", onKey); };
  }, [onClose]);

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    const typed = code.trim();
    if (typed.length < 2) {
      setErr(copy.agentNeedCode);
      return;
    }
    setBusy(true);
    setErr("");
    const r = await fetch("/api/agent/login", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      credentials: "same-origin",
      body: JSON.stringify({ code: typed }),
    }).catch(() => null);
    const d = await r?.json().catch(() => null);
    if (!r?.ok) {
      setBusy(false);
      setErr(typeof d?.message === "string" ? d.message : copy.agentMissing);
      return;
    }
    window.location.reload();
  };

  if (typeof document === "undefined") return null;
  return createPortal(
    <div className="fixed inset-0 z-[200] flex items-end justify-center bg-black/40 p-3 sm:items-center" dir={accessLtr(locale) ? "ltr" : "rtl"} role="presentation" onMouseDown={e => { if (e.target === e.currentTarget) onClose(); }}>
      <div role="dialog" aria-modal="true" aria-labelledby={`${inputId}-title`} className="w-full max-w-sm rounded-2xl bg-white p-5 shadow-2xl ring-1 ring-[#E2E8F0]" data-testid="agent-code-prompt" onMouseDown={e => e.stopPropagation()}>
        <div className="mb-3 flex items-start justify-between gap-3">
          <h2 id={`${inputId}-title`} className="text-lg font-black text-[#0F172A]">{copy.agentTitle}</h2>
          <button type="button" onClick={onClose} className="rounded-full px-2 py-1 text-sm font-extrabold text-[#64748B] hover:bg-[#F8FAFC]" aria-label={copy.close}>{copy.close}</button>
        </div>
        <p className="mb-3 text-sm font-medium text-[#475569]">{copy.agentHint}</p>
        <form onSubmit={submit} className="flex flex-col gap-3">
          <label htmlFor={inputId} className="text-sm font-extrabold text-[#0F172A]">{copy.agentCode}</label>
          <input
            ref={inputRef}
            id={inputId}
            value={code}
            onChange={e => { setCode(e.target.value); setErr(""); }}
            maxLength={40}
            dir="ltr"
            autoCapitalize="none"
            autoCorrect="off"
            autoComplete="off"
            spellCheck={false}
            placeholder={copy.agentPlaceholder}
            data-testid="agent-code-input"
            className={`h-12 w-full rounded-xl bg-white px-3 text-left text-base font-semibold outline-none ring-1 ring-[#CBD5E1] focus:ring-2 ${tone === "pills" ? "focus:ring-[#0b7d99]" : tone === "olive" ? "focus:ring-[#4f6a45]" : "focus:ring-[#c2410c]"}`}
          />
          {err && <p data-testid="agent-code-error" className="text-sm font-bold text-[#DC2626]" role="alert">{err}</p>}
          <button
            type="submit"
            disabled={busy}
            data-testid="agent-code-submit"
            className="h-12 rounded-xl text-base font-black text-white disabled:opacity-70"
            style={tone === "pills" ? { background: "#9ee0df", color: "#16424b", border: "1px solid #7ecfcb" } : tone === "sand" ? { background: "#c2410c" } : tone === "olive" ? { background: "#e7f0df", color: "#243824", border: "1px solid #c5d7b8" } : CIRCLE_BG}
          >
            {busy ? copy.checking : copy.enter}
          </button>
        </form>
      </div>
    </div>,
    document.body,
  );
}


/** Pages an owner/staff can jump to from the catalog. Owner-only ones are shown to the owner only (and are also gated on the server). */
const STAFF_LINKS: { href: string; label: string; ownerOnly?: boolean }[] = [
  { href: "/messages", label: "הודעות וניהול" },
  { href: "/catalog-prices", label: "מחירי קטלוג (צרכן / לקוח / סוכן)", ownerOnly: true },
  { href: "/package-quotes", label: "בקשות הצעת מחיר", ownerOnly: true },
  { href: "/agent-codes", label: "קודי סוכנים", ownerOnly: true },
  { href: "/prices", label: "מחירונים" },
  { href: "/prices?tab=suppliers", label: "מחירון ספקים" },
  { href: "/sochnim", label: "תצוגת צוות של הקטלוג" },
];

type Mode = "guest" | "agent" | "admin" | "staff" | "google";

const BTN = "flex min-h-12 items-center justify-center gap-2 rounded-2xl px-4 text-base font-black shadow-md active:scale-[0.98] disabled:opacity-70";

/** Close a fly-out when the user taps outside it. */
function useOutside(open: boolean, close: () => void) {
  const box = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (!open) return;
    const off = (e: MouseEvent | TouchEvent) => { if (!box.current?.contains(e.target as Node)) close(); };
    document.addEventListener("mousedown", off);
    document.addEventListener("touchstart", off);
    return () => { document.removeEventListener("mousedown", off); document.removeEventListener("touchstart", off); };
  }, [open, close]);
  return box;
}

/** "התחברות": the owner's Google sign-in. The agent_login cookie keeps a random Google visitor from being created as staff. */
function AdminLoginPrompt({ onClose, tone = "default", locale = "he" }: { onClose: () => void; tone?: AccessTone; locale?: AccessLocale }) {
  const copy = ACCESS_COPY[locale];
  const titleId = useId();
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => { if (e.key === "Escape") onClose(); };
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, [onClose]);
  const go = () => {
    void getSession().then(session => {
      const existing = destinationForExistingSession(session);
      if (existing) {
        window.location.assign(existing);
        return;
      }
      document.cookie = "agent_login=1; path=/; max-age=900; SameSite=Lax";
      void signIn("google", { callbackUrl: window.location.href });
    });
  };
  if (typeof document === "undefined") return null;
  return createPortal(
    <div className="fixed inset-0 z-[200] flex items-end justify-center bg-black/40 p-3 sm:items-center" dir={accessLtr(locale) ? "ltr" : "rtl"} role="presentation" onMouseDown={e => { if (e.target === e.currentTarget) onClose(); }}>
      <div role="dialog" aria-modal="true" aria-labelledby={titleId} className="w-full max-w-sm rounded-2xl bg-white p-5 shadow-2xl ring-1 ring-[#E2E8F0]" data-testid="admin-login-prompt" onMouseDown={e => e.stopPropagation()}>
        <div className="mb-3 flex items-start justify-between gap-3">
          <h2 id={titleId} className="text-lg font-black text-[#0F172A]">{copy.adminTitle}</h2>
          <button type="button" onClick={onClose} className="rounded-full px-2 py-1 text-sm font-extrabold text-[#64748B] hover:bg-[#F8FAFC]" aria-label={copy.close}>{copy.close}</button>
        </div>
        <p className="mb-4 text-sm font-medium text-[#475569]">{copy.adminHint}</p>
        <button type="button" onClick={go} data-testid="admin-login-google" className="flex h-12 w-full items-center justify-center gap-2 rounded-xl text-base font-black text-white" style={tone === "pills" ? { background: "#9ee0df", color: "#16424b", border: "1px solid #7ecfcb" } : tone === "olive" ? { background: "#e7f0df", color: "#243824", border: "1px solid #c5d7b8" } : { background: tone === "sand" ? "#c2410c" : "#0F172A" }}>
          <LogIn className="h-5 w-5" aria-hidden /> {copy.google}
        </button>
        <p className="mt-3 text-xs font-semibold text-[#64748B]">{copy.agentsUseCode}</p>
      </div>
    </div>,
    document.body,
  );
}

function StaffMenu({ owner, onLogout, compact = false, locale = "he" }: { owner: boolean; onLogout: () => void; compact?: boolean; locale?: AccessLocale }) {
  const copy = ACCESS_COPY[locale];
  const [open, setOpen] = useState(false);
  const close = React.useCallback(() => setOpen(false), []);
  const box = useOutside(open, close);
  const links = STAFF_LINKS.filter(l => owner || !l.ownerOnly);
  return (
    <div ref={box} className={compact ? "ds-menu" : "min-w-0 flex-1"}>
      <button type="button" onClick={() => setOpen(o => !o)} aria-expanded={open} data-testid="staff-screens-button" className={compact ? "ds-auth ds-auth-staff" : `${BTN} w-full text-white`} style={compact ? undefined : CIRCLE_BG}>
        {!compact && <LayoutDashboard className="h-5 w-5 shrink-0" aria-hidden />} {copy.staffScreens}
      </button>
      {open && (
        <div className={compact ? "ds-menu-pop" : "absolute inset-x-0 top-[calc(100%+8px)] z-50 rounded-2xl bg-white p-3 text-right shadow-xl ring-1 ring-[#E2E8F0] sm:mx-auto sm:max-w-sm"} dir={accessLtr(locale) ? "ltr" : "rtl"} role="menu" data-testid="staff-screens-menu">
          <div className="flex flex-col gap-0.5">
            {links.map(l => (
              <Link key={l.href} href={l.href} role="menuitem" className="rounded-xl px-3 py-2.5 text-sm font-extrabold text-[#334155] hover:bg-[#F8FAFC]">{copy.staffLinks[l.href] || l.label}</Link>
            ))}
            <button type="button" onClick={onLogout} className={`rounded-xl px-3 py-2.5 ${accessLtr(locale) ? "text-left" : "text-right"} text-sm font-extrabold text-[#DC2626] hover:bg-[#FEF2F2]`} data-testid="agent-logout-menu">{copy.logout}</button>
          </div>
        </div>
      )}
    </div>
  );
}

function GearItem({
  icon,
  label,
  onClick,
  href,
  tone = "default",
  chevron = true,
  testId,
  locale = "he",
}: {
  icon: React.ReactNode;
  label: string;
  onClick?: () => void;
  href?: string;
  tone?: "default" | "out";
  chevron?: boolean;
  testId?: string;
  locale?: AccessLocale;
}) {
  const cls = `ds-gear-item${tone === "out" ? " is-out" : ""}`;
  const Chevron = accessLtr(locale) ? ChevronRight : ChevronLeft;
  const body = (
    <>
      <span className="ds-gear-ic" aria-hidden>{icon}</span>
      <span>{label}</span>
      {chevron && <Chevron className="ds-gear-ch" aria-hidden />}
    </>
  );
  if (href) {
    return <Link href={href} role="menuitem" className={cls} data-testid={testId}>{body}</Link>;
  }
  return <button type="button" role="menuitem" className={cls} onClick={onClick} data-testid={testId}>{body}</button>;
}

/** Mobile gear menu: same actions and visibility as the catalog pills, in a compact dropdown. */
function AccessGear({
  mode,
  loaded,
  owner,
  me,
  prompt,
  setPrompt,
  logout,
  tone,
  locale = "he",
}: {
  mode: Mode;
  loaded: boolean;
  owner: boolean;
  me: CodeMe | null;
  prompt: null | "agent" | "admin";
  setPrompt: (v: null | "agent" | "admin") => void;
  logout: () => void;
  tone: AccessTone;
  locale?: AccessLocale;
}) {
  const copy = ACCESS_COPY[locale];
  const Chevron = accessLtr(locale) ? ChevronRight : ChevronLeft;
  const [open, setOpen] = useState(false);
  const [staffOpen, setStaffOpen] = useState(false);
  const close = React.useCallback(() => { setOpen(false); setStaffOpen(false); }, []);
  const box = useOutside(open, close);
  const links = STAFF_LINKS.filter(l => owner || !l.ownerOnly);
  const name = me?.name || me?.code || me?.email || "";
  const closeP = () => setPrompt(null);

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => { if (e.key === "Escape") close(); };
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, [open, close]);

  const hasActions = mode === "guest" || mode === "admin" || mode === "agent" || mode === "staff" || mode === "google";
  if (!hasActions) return null;

  return (
    <div ref={box} className="ds-gear" data-testid="access-controls" data-mode={loaded ? mode : "loading"}>
      <button
        type="button"
        className={`ds-iconbtn${open ? " is-open" : ""}`}
        aria-label={copy.menu}
        aria-expanded={open}
        aria-haspopup="menu"
        data-testid="deepsiam-gear"
        onClick={() => setOpen(o => !o)}
      >
        <Settings className="h-5 w-5" aria-hidden strokeWidth={1.8} />
      </button>
      {open && (
        <>
          <button type="button" className="ds-gear-scrim" aria-label={copy.closeMenu} onClick={close} />
          <div className="ds-gear-pop" role="menu" dir={accessLtr(locale) ? "ltr" : "rtl"} data-testid="deepsiam-gear-menu">
            {mode === "admin" && (
              <>
                <div className="ds-gear-ttl">{copy.staff}</div>
                <div className="ds-gear-item is-status" role="menuitem" data-testid="mode-badge">
                  <span className="ds-gear-ic" aria-hidden><ShieldCheck className="h-4 w-4" /></span>
                  <span>{copy.adminMode}</span>
                </div>
                <button
                  type="button"
                  role="menuitem"
                  className="ds-gear-item"
                  aria-expanded={staffOpen}
                  data-testid="staff-screens-button"
                  onClick={() => setStaffOpen(o => !o)}
                >
                  <span className="ds-gear-ic" aria-hidden><Users className="h-4 w-4" /></span>
                  <span>{copy.staffScreens}</span>
                  <Chevron className="ds-gear-ch" aria-hidden />
                </button>
                {staffOpen && (
                  <div className="ds-gear-sub" role="menu" data-testid="staff-screens-menu">
                    {links.map(l => (
                      <Link key={l.href} href={l.href} role="menuitem" className="ds-gear-subitem">{copy.staffLinks[l.href] || l.label}</Link>
                    ))}
                  </div>
                )}
                <div className="ds-gear-sep" />
                <GearItem icon={<LogOut className="h-4 w-4" />} label={copy.logout} tone="out" chevron={false} onClick={logout} testId="agent-logout" locale={locale} />
              </>
            )}
            {mode === "guest" && (
              <>
                <div className="ds-gear-ttl">{copy.signIn}</div>
                <GearItem icon={<KeyRound className="h-4 w-4" />} label={copy.agentLogin} onClick={() => { close(); setPrompt("agent"); }} testId="agent-login" locale={locale} />
                <GearItem icon={<LogIn className="h-4 w-4" />} label={copy.siteLogin} onClick={() => { close(); setPrompt("admin"); }} testId="site-login" locale={locale} />
              </>
            )}
            {mode === "agent" && (
              <>
                <div className="ds-gear-ttl">{copy.agent}</div>
                <div className="ds-gear-item is-status" role="menuitem" data-testid="mode-badge" data-agent-code={me?.code ?? ""}>
                  <span className="ds-gear-ic" aria-hidden><Users className="h-4 w-4" /></span>
                  <span>{copy.agentMode}{name ? ` · ${name}` : ""}</span>
                </div>
                <GearItem icon={<LayoutDashboard className="h-4 w-4" />} label={copy.myArea} href="/agent" testId="agent-area-link" locale={locale} />
                <div className="ds-gear-sep" />
                <GearItem icon={<LogOut className="h-4 w-4" />} label={copy.logout} tone="out" chevron={false} onClick={logout} testId="agent-logout" locale={locale} />
              </>
            )}
            {(mode === "staff" || mode === "google") && (
              <>
                <div className="ds-gear-ttl">{mode === "staff" ? copy.staff : copy.account}</div>
                <div className="ds-gear-item is-status" role="menuitem" data-testid="mode-badge">
                  <span className="ds-gear-ic" aria-hidden><Users className="h-4 w-4" /></span>
                  <span>{name || (mode === "staff" ? copy.staff : copy.account)}</span>
                </div>
                {mode === "staff" ? (
                  <GearItem icon={<LayoutDashboard className="h-4 w-4" />} label={copy.adminSite} href="/messages" locale={locale} />
                ) : (
                  <GearItem icon={<LayoutDashboard className="h-4 w-4" />} label={copy.myArea} href="/agent" testId="agent-area-link" locale={locale} />
                )}
                <div className="ds-gear-sep" />
                <GearItem icon={<LogOut className="h-4 w-4" />} label={copy.logout} tone="out" chevron={false} onClick={logout} testId="agent-logout" locale={locale} />
              </>
            )}
          </div>
        </>
      )}
      {prompt === "agent" && <LoginPrompt onClose={closeP} tone={tone} locale={locale} />}
      {prompt === "admin" && <AdminLoginPrompt onClose={closeP} tone={tone} locale={locale} />}
    </div>
  );
}

/**
 * The two entry points on the public agents catalog, plus the current mode:
 *  guest  : "כניסת סוכן" (agent code, no Google) and "התחברות" (owner/staff Google login);
 *  agent  : "מצב סוכן" badge + "האזור שלי" + "יציאה";
 *  admin  : "מצב מנהל" badge + "מסכי צוות" menu + "יציאה" (admin = the owner, decided by the server: /api/agent/prices answers staff:true).
 * The mode here only changes what is shown. The prices and every write are enforced on the server.
 */
export function AccessControls({ variant = "row", tone = "default", locale = "he" }: { variant?: "row" | "stack" | "gear"; tone?: AccessTone; locale?: AccessLocale }) {
  const copy = ACCESS_COPY[locale];
  const ap = useAgentPrices();
  const [prompt, setPrompt] = useState<null | "agent" | "admin">(null);
  const [me, setMe] = useState<CodeMe | null>(null);
  const [meLoaded, setMeLoaded] = useState(false);

  useEffect(() => {
    let off = false;
    fetch("/api/agent/me", { cache: "no-store", credentials: "same-origin" })
      .then(r => (r.ok ? r.json() : null))
      .then(d => { if (!off) setMe(d && d.signedIn ? d : null); })
      .catch(() => undefined)
      .finally(() => { if (!off) setMeLoaded(true); });
    return () => { off = true; };
  }, []);

  const owner = ap.status === "staff";
  let mode: Mode = "guest";
  if (owner) mode = "admin";
  else if (me?.linked && !me.staff) mode = "agent";
  else if (me?.staff) mode = me.linked ? "agent" : "staff";
  else if (me?.signedIn) mode = "google";

  const logout = () => {
    if (me?.via === "code") {
      fetch("/api/agent/logout", { method: "POST", credentials: "same-origin" }).catch(() => undefined).finally(() => window.location.reload());
    } else {
      void signOut({ callbackUrl: window.location.href });
    }
  };

  const pills = tone === "pills" || tone === "olive";
  const sand = tone === "sand";
  const sandBtn = "flex min-h-11 min-w-0 flex-1 items-center justify-center rounded-full px-4 text-[15px] font-bold";
  const wrap = variant === "stack" ? "flex flex-col gap-2" : pills ? "ds-auth-row flex items-center gap-2" : "flex items-stretch gap-2";
  const closeP = () => setPrompt(null);

  if (variant === "gear") {
    return (
      <AccessGear
        mode={mode}
        loaded={meLoaded && ap.status !== "loading"}
        owner={owner}
        me={me}
        prompt={prompt}
        setPrompt={setPrompt}
        logout={logout}
        tone={tone}
        locale={locale}
      />
    );
  }

  if (mode === "guest") {
    return (
      <div className={wrap} data-testid="access-controls" data-mode={meLoaded && ap.status !== "loading" ? "guest" : "loading"}>
        <button type="button" data-testid="agent-login" onClick={() => setPrompt("agent")} className={pills ? "ds-auth ds-auth-agent" : sand ? `${sandBtn} bg-[#ffe4cc] text-[#7c2d12] ring-1 ring-[#f0c9a4]` : `${BTN} min-w-0 flex-1 text-white`} style={pills || sand ? undefined : CIRCLE_BG} aria-label={copy.agentLogin}>
          {!pills && !sand && <KeyRound className="h-5 w-5 shrink-0" aria-hidden />} {copy.agentLogin}
        </button>
        <button type="button" data-testid="site-login" onClick={() => setPrompt("admin")} className={pills ? "ds-auth ds-auth-login" : sand ? `${sandBtn} bg-[#fff7f0] text-[#9a3412] ring-1 ring-[#e8c4a8]` : `${BTN} min-w-0 flex-1 bg-[#0F172A] text-white`} aria-label={copy.siteLogin}>
          {!pills && !sand && <LogIn className="h-5 w-5 shrink-0" aria-hidden />} {copy.siteLogin}
        </button>
        {prompt === "agent" && <LoginPrompt onClose={closeP} tone={tone} locale={locale} />}
        {prompt === "admin" && <AdminLoginPrompt onClose={closeP} tone={tone} locale={locale} />}
      </div>
    );
  }

  const name = me?.name || me?.code || me?.email || "";
  const chipCls = pills
    ? "ds-chip"
    : "flex min-h-12 min-w-0 items-center gap-2 rounded-2xl bg-white px-3 shadow-md ring-1 ring-[#E2E8F0]";
  const outBtn = pills
    ? "ds-auth ds-auth-out"
    : "flex min-h-12 items-center justify-center rounded-2xl bg-white px-4 text-sm font-extrabold text-[#DC2626] shadow-md ring-1 ring-[#E2E8F0]";
  const linkBtn = pills ? "ds-auth ds-auth-link" : `${BTN} bg-white text-[#C2410C] ring-1 ring-[#FED7AA]`;

  if (mode === "admin") {
    return (
      <div className={`${wrap} relative`} data-testid="access-controls" data-mode="admin">
        <div className={chipCls} data-testid="mode-badge">
          <ShieldCheck className="h-4 w-4 shrink-0 text-[#16A34A]" aria-hidden />
          <span className={pills ? "ds-chip-label" : "truncate text-sm font-black text-[#0F172A]"}>{copy.adminMode}</span>
        </div>
        <StaffMenu owner onLogout={logout} compact={pills} locale={locale} />
        <button type="button" onClick={logout} className={outBtn} data-testid="agent-logout">{copy.logout}</button>
      </div>
    );
  }

  if (mode === "agent") {
    return (
      <div className={wrap} data-testid="access-controls" data-mode="agent">
        <div className={pills ? chipCls : `${chipCls} flex-1`} data-testid="mode-badge" data-agent-code={me?.code ?? ""}>
          <Photo src={me?.image} name={name} email={me?.code} size={pills ? 22 : 32} />
          <span className="min-w-0 leading-tight">
            <span className={pills ? "ds-chip-label" : "block truncate text-sm font-black text-[#C2410C]"}>{copy.agentMode}</span>
            {!pills && <span className="block truncate text-xs font-semibold text-[#64748B]" dir="ltr">{me?.code}</span>}
          </span>
        </div>
        <Link href="/agent" data-testid="agent-area-link" className={linkBtn}>{copy.myArea}</Link>
        <button type="button" onClick={logout} className={outBtn} data-testid="agent-logout">{copy.logout}</button>
      </div>
    );
  }

  // signed in with Google but not the owner: another staff member, or a Google visitor who is not linked to an agent code
  return (
    <div className={wrap} data-testid="access-controls" data-mode={mode}>
      <div className={pills ? chipCls : `${chipCls} flex-1`} data-testid="mode-badge">
        <Photo src={me?.image} name={me?.name} email={me?.email} size={pills ? 22 : 32} />
        <span className={pills ? "ds-chip-label" : "min-w-0 truncate text-sm font-black text-[#0F172A]"}>{me?.name || me?.email}</span>
      </div>
      {mode === "staff" ? (
        <Link href="/messages" className={pills ? "ds-auth ds-auth-link" : `${BTN} bg-white text-[#334155] ring-1 ring-[#E2E8F0]`}>{copy.adminSite}</Link>
      ) : (
        <Link href="/agent" data-testid="agent-area-link" className={linkBtn}>{copy.myArea}</Link>
      )}
      <button type="button" onClick={logout} className={outBtn} data-testid="agent-logout">{copy.logout}</button>
    </div>
  );
}

/** Height reserved by AgentCircleRow (button row h-12 plus vertical padding). Used as scroll offset. */
export const AGENT_TOP_BAR = "4.5rem";

/** Sticky top bar on the public agents catalog (/c, /s, /k, /sochnim): the two entry points / the current mode. */
export function AgentCircleRow(_props?: { homeHref?: string }) {
  useEffect(() => {
    const el = document.documentElement;
    const prev = el.style.scrollPaddingTop;
    el.style.scrollPaddingTop = `calc(${AGENT_TOP_BAR} - 0.75rem + max(0.75rem, env(safe-area-inset-top, 0px)))`;
    return () => {
      el.style.scrollPaddingTop = prev;
    };
  }, []);

  return (
    <div
      className="sticky top-0 z-[80] -mx-3 bg-[#fbf6f1]/95 px-3 pb-2 backdrop-blur-md"
      style={{ paddingTop: "max(0.75rem, env(safe-area-inset-top, 0px))" }}
      dir="rtl"
    >
      <AccessControls tone="sand" />
    </div>
  );
}
