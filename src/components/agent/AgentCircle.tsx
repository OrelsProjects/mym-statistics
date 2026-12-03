"use client";

import React, { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { signIn, signOut, useSession } from "next-auth/react";

/** Start the Google sign-in for a travel agent (the cookie tells the server this is an agent, not staff). */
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

/**
 * Top-right circle on the public pages: "כניסת סוכן" (Google sign-in) while signed out,
 * the agent's Google photo (with a small menu) once signed in.
 */
export default function AgentCircle() {
  const { data: session, status } = useSession();
  const [open, setOpen] = useState(false);
  const [busy, setBusy] = useState(false);
  const [linked, setLinked] = useState(false);
  const box = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (status !== "authenticated") { setLinked(false); return; }
    let cancelled = false;
    fetch("/api/agent/me", { cache: "no-store" })
      .then(r => (r.ok ? r.json() : null))
      .then(d => { if (!cancelled) setLinked(!!d?.linked); })
      .catch(() => undefined);
    return () => { cancelled = true; };
  }, [status]);

  useEffect(() => {
    if (!open) return;
    const off = (e: MouseEvent | TouchEvent) => { if (!box.current?.contains(e.target as Node)) setOpen(false); };
    document.addEventListener("mousedown", off);
    document.addEventListener("touchstart", off);
    return () => { document.removeEventListener("mousedown", off); document.removeEventListener("touchstart", off); };
  }, [open]);

  // Signed-out markup is also used while the session is loading, so the first HTML already shows "כניסת סוכן"
  // (no grey placeholder flash) and the live entry page has a visible, clickable login circle.
  if (status !== "authenticated") {
    return (
      <button
        type="button"
        data-testid="agent-login"
        disabled={busy}
        onClick={() => { setBusy(true); startAgentLogin().catch(() => setBusy(false)); }}
        className="flex h-16 w-16 flex-col items-center justify-center rounded-full text-xs font-black leading-[1.05] text-white shadow-lg ring-2 ring-white disabled:opacity-70"
        style={{ background: "linear-gradient(135deg, #FF8A00 0%, #FF4D00 55%, #FF2D55 100%)" }}
        aria-label="כניסת סוכן עם Google"
      >
        <span>כניסת</span>
        <span>סוכן</span>
      </button>
    );
  }

  const u = session?.user;
  const staff = !!u?.userId;
  return (
    <div ref={box} className="relative" data-testid="agent-avatar">
      <button type="button" onClick={() => setOpen(o => !o)} className="block rounded-full shadow-md ring-2 ring-white" aria-label="תפריט משתמש" aria-expanded={open}>
        <Photo src={u?.image} name={u?.name} email={u?.email} size={64} />
      </button>
      {open && (
        <div className="absolute right-0 top-[calc(100%+8px)] z-50 w-64 rounded-2xl bg-white p-3 text-right shadow-xl ring-1 ring-[#E2E8F0]" dir="rtl" role="menu">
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

/** Prominent circle pinned to the viewport's top-right corner (כניסת סוכן / Google avatar). */
export function AgentCircleRow() {
  return (
    <>
      <div className="h-16 shrink-0" aria-hidden />
      <div className="fixed top-3 right-3 z-50" dir="rtl">
        <AgentCircle />
      </div>
    </>
  );
}
