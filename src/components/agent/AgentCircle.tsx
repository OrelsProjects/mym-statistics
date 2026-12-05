"use client";

import React, { useEffect, useId, useLayoutEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import Link from "next/link";
import { signIn, signOut, useSession } from "next-auth/react";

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

const CIRCLE = "flex h-16 w-16 flex-col items-center justify-center rounded-full text-xs font-black leading-[1.05] text-white shadow-lg ring-2 ring-white disabled:opacity-70";
const CIRCLE_BG = { background: "linear-gradient(135deg, #FF8A00 0%, #FF4D00 55%, #FF2D55 100%)" };

function LoginPrompt({ onClose }: { onClose: () => void }) {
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
      setErr("נא להזין את קוד הסוכן שקיבלתם מהאתר.");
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
      setErr(typeof d?.message === "string" ? d.message : "הקוד לא נמצא. בדקו את הקוד שקיבלתם מהאתר ונסו שוב.");
      return;
    }
    window.location.reload();
  };

  if (typeof document === "undefined") return null;
  return createPortal(
    <div className="fixed inset-0 z-[200] flex items-end justify-center bg-black/40 p-3 sm:items-center" dir="rtl" role="presentation" onMouseDown={e => { if (e.target === e.currentTarget) onClose(); }}>
      <div role="dialog" aria-modal="true" aria-labelledby={`${inputId}-title`} className="w-full max-w-sm rounded-2xl bg-white p-5 shadow-2xl ring-1 ring-[#E2E8F0]" data-testid="agent-code-prompt" onMouseDown={e => e.stopPropagation()}>
        <div className="mb-3 flex items-start justify-between gap-3">
          <h2 id={`${inputId}-title`} className="text-lg font-black text-[#0F172A]">כניסת סוכן</h2>
          <button type="button" onClick={onClose} className="rounded-full px-2 py-1 text-sm font-extrabold text-[#64748B] hover:bg-[#F8FAFC]" aria-label="סגירה">סגירה</button>
        </div>
        <p className="mb-3 text-sm font-medium text-[#475569]">הזינו את קוד הסוכן שקיבלתם מהאתר. זה כל מה שצריך — בלי חשבון גוגל.</p>
        <form onSubmit={submit} className="flex flex-col gap-3">
          <label htmlFor={inputId} className="text-sm font-extrabold text-[#0F172A]">קוד סוכן</label>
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
            placeholder="לדוגמה r125"
            data-testid="agent-code-input"
            className="h-12 w-full rounded-xl bg-white px-3 text-left text-base font-semibold outline-none ring-1 ring-[#CBD5E1] focus:ring-2 focus:ring-[#F95C19]"
          />
          {err && <p data-testid="agent-code-error" className="text-sm font-bold text-[#DC2626]" role="alert">{err}</p>}
          <button
            type="submit"
            disabled={busy}
            data-testid="agent-code-submit"
            className="h-12 rounded-xl text-base font-black text-white disabled:opacity-70"
            style={CIRCLE_BG}
          >
            {busy ? "בודקת…" : "כניסה"}
          </button>
        </form>
      </div>
    </div>,
    document.body,
  );
}


const MENU_MARGIN_PX = 12;
const MENU_PANEL =
  "absolute top-[calc(100%+8px)] z-50 w-64 max-w-[calc(100vw-1.5rem)] rounded-2xl bg-white p-3 text-right shadow-xl ring-1 ring-[#E2E8F0]";

/** Keep a fly-out menu fully inside the viewport, with a small side margin. */
function useClampedMenu(open: boolean) {
  const ref = useRef<HTMLDivElement>(null);
  useLayoutEffect(() => {
    const el = ref.current;
    if (!open || !el) return;
    const place = () => {
      el.style.transform = "";
      const r = el.getBoundingClientRect();
      const vw = window.innerWidth;
      let dx = 0;
      if (r.left < MENU_MARGIN_PX) dx = MENU_MARGIN_PX - r.left;
      if (r.right + dx > vw - MENU_MARGIN_PX) dx -= r.right + dx - (vw - MENU_MARGIN_PX);
      el.style.transform = dx ? `translateX(${dx}px)` : "";
    };
    place();
    window.addEventListener("resize", place);
    return () => window.removeEventListener("resize", place);
  }, [open]);
  return ref;
}

function CodeMenu({ me, open, setOpen }: { me: CodeMe; open: boolean; setOpen: (v: boolean | ((o: boolean) => boolean)) => void }) {
  const box = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (!open) return;
    const off = (e: MouseEvent | TouchEvent) => { if (!box.current?.contains(e.target as Node)) setOpen(false); };
    document.addEventListener("mousedown", off);
    document.addEventListener("touchstart", off);
    return () => { document.removeEventListener("mousedown", off); document.removeEventListener("touchstart", off); };
  }, [open, setOpen]);

  const logout = () => {
    fetch("/api/agent/logout", { method: "POST", credentials: "same-origin" })
      .catch(() => undefined)
      .finally(() => window.location.reload());
  };

  const label = me.name || me.code || "סוכן";
  return (
    <div ref={box} className="relative" data-testid="agent-logged-in">
      <button type="button" onClick={() => setOpen(o => !o)} className="block rounded-full shadow-md ring-2 ring-white" aria-label={`${label}${me.code ? ` · ${me.code}` : ""}`} aria-expanded={open} data-testid="agent-logged-in-button">
        <Photo name={me.name || me.code} email={me.code} size={64} />
      </button>
      {open && (
        <div className="absolute right-0 top-[calc(100%+8px)] z-50 w-64 rounded-2xl bg-white p-3 text-right shadow-xl ring-1 ring-[#E2E8F0]" dir="rtl" role="menu">
          <div className="flex items-center gap-2.5 border-b border-[#F1F5F9] pb-2.5">
            <Photo name={me.name || me.code} email={me.code} size={44} />
            <div className="min-w-0">
              <p className="truncate text-sm font-black text-[#0F172A]">{label}</p>
              {me.code && <p className="truncate text-xs font-semibold text-[#64748B]" dir="ltr">{me.code}</p>}
            </div>
          </div>
          <div className="mt-2 flex flex-col gap-1">
            <Link href="/agent" className="rounded-xl px-3 py-2 text-sm font-extrabold text-[#C2410C] hover:bg-[#FFF7ED]" data-testid="agent-area-link">האזור שלי</Link>
            <button type="button" onClick={logout} className="rounded-xl px-3 py-2 text-right text-sm font-extrabold text-[#DC2626] hover:bg-[#FEF2F2]" data-testid="agent-logout">יציאה</button>
          </div>
        </div>
      )}
    </div>
  );
}

function GoogleMenu({ session, linked }: { session: ReturnType<typeof useSession>["data"]; linked: boolean }) {
  const [open, setOpen] = useState(false);
  const box = useRef<HTMLDivElement>(null);
  const menuRef = useClampedMenu(open);
  useEffect(() => {
    if (!open) return;
    const off = (e: MouseEvent | TouchEvent) => { if (!box.current?.contains(e.target as Node)) setOpen(false); };
    document.addEventListener("mousedown", off);
    document.addEventListener("touchstart", off);
    return () => { document.removeEventListener("mousedown", off); document.removeEventListener("touchstart", off); };
  }, [open]);

  const u = session?.user;
  const staff = !!u?.userId;
  return (
    <div ref={box} className="relative" data-testid="agent-avatar">
      <button type="button" onClick={() => setOpen(o => !o)} className="block rounded-full shadow-md ring-2 ring-white" aria-label="תפריט משתמש" aria-expanded={open}>
        <Photo src={u?.image} name={u?.name} email={u?.email} size={64} />
      </button>
      {open && (
        <div ref={menuRef} className={`${MENU_PANEL} left-0`} dir="rtl" role="menu" data-testid="site-account-menu">
          <div className="flex items-center gap-2.5 border-b border-[#F1F5F9] pb-2.5">
            <Photo src={u?.image} name={u?.name} email={u?.email} size={44} />
            <div className="min-w-0">
              <p className="truncate text-sm font-black text-[#0F172A]">{u?.name}</p>
              <p className="truncate text-xs font-semibold text-[#64748B]" dir="ltr">{u?.email}</p>
            </div>
          </div>
          <div className="mt-2 flex flex-col gap-1">
            {staff && (
              <Link href="/messages" className="rounded-xl px-3 py-2 text-sm font-extrabold text-[#334155] hover:bg-[#F8FAFC]">לאתר הניהול</Link>
            )}
            {(!staff || linked) && (
              <Link href="/agent" className="rounded-xl px-3 py-2 text-sm font-extrabold text-[#C2410C] hover:bg-[#FFF7ED]" data-testid="agent-area-link">האזור שלי</Link>
            )}
            <button type="button" onClick={() => signOut({ callbackUrl: window.location.href })} className="rounded-xl px-3 py-2 text-right text-sm font-extrabold text-[#DC2626] hover:bg-[#FEF2F2]" data-testid="agent-logout">יציאה</button>
          </div>
        </div>
      )}
    </div>
  );
}

/**
 * "כניסת סוכן" on the public catalog: opens a code-only prompt (no Google, no phone).
 * After a valid site-issued code, the circle shows the agent's name/code and a logout option.
 * Staff Google sign-in lives in SiteAccountButton, not here.
 */
export default function AgentCircle() {
  const [prompt, setPrompt] = useState(false);
  const [menuOpen, setMenuOpen] = useState(false);
  const [codeMe, setCodeMe] = useState<CodeMe | null>(null);

  useEffect(() => {
    let cancelled = false;
    fetch("/api/agent/me", { cache: "no-store", credentials: "same-origin" })
      .then(r => (r.ok ? r.json() : null))
      .then(d => {
        if (cancelled || !d) return;
        if (d.signedIn && d.via === "code" && d.linked) setCodeMe(d);
        else setCodeMe(null);
      })
      .catch(() => undefined);
    return () => { cancelled = true; };
  }, []);

  if (codeMe) {
    return <CodeMenu me={codeMe} open={menuOpen} setOpen={setMenuOpen} />;
  }

  return (
    <>
      <button
        type="button"
        data-testid="agent-login"
        onClick={() => setPrompt(true)}
        className={CIRCLE}
        style={CIRCLE_BG}
        aria-label="כניסת סוכן"
      >
        <span>כניסת</span>
        <span>סוכן</span>
      </button>
      {prompt && <LoginPrompt onClose={() => setPrompt(false)} />}
    </>
  );
}

/** The regular site-account control: "התחברות" to /login, or the Google avatar/menu when signed in. */
export function SiteAccountButton() {
  const { data: session, status } = useSession();
  if (status === "authenticated") {
    return <GoogleMenu session={session} linked={false} />;
  }
  return (
    <Link
      href="/login"
      data-testid="site-login"
      className="flex h-11 items-center rounded-full bg-white px-3.5 text-sm font-extrabold text-[#0F172A] shadow-md ring-1 ring-[#E2E8F0]"
    >
      התחברות
    </Link>
  );
}

/** Height reserved by AgentCircleRow (circle is h-16 plus vertical padding). Used as scroll offset. */
export const AGENT_TOP_BAR = "5.5rem";

/**
 * Sticky top bar on the public agents catalog (/c, /s, /k):
 * right = "כניסת סוכן" (code-only);
 * left = the regular site-account button (התחברות / avatar).
 * Sits in normal flow so content is not hidden underneath, and stays visible while scrolling.
 */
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
      className="sticky top-0 z-[80] -mx-3 bg-[#F8FAFC]/95 px-3 pb-2 backdrop-blur-md"
      style={{ paddingTop: "max(0.75rem, env(safe-area-inset-top, 0px))" }}
      dir="rtl"
    >
      <div className="flex items-start justify-between">
        <div>
          <AgentCircle />
        </div>
        <div>
          <SiteAccountButton />
        </div>
      </div>
    </div>
  );
}
