"use client";

import React, { useEffect, useState } from "react";
import { Send, X } from "lucide-react";
import { QUOTE_PHONE, quoteUrl } from "@/app/(content)/sochnim/packageData";

export type AgentContact = { agentName: string | null; agentPhone: string | null; agentEmail: string | null };
export type CodeStatus = "idle" | "checking" | "ok" | "bad";

/** Shown whenever sending is blocked because the agent code is missing or not recognized. */
export const AGENT_CODE_REQUIRED = "נא להכניס קוד סוכן";

/**
 * Agent code for a quote request: prefilled from the signed-in agent (code login or bound Google account),
 * confirmed against the server by exact code only; returns only that agent's own contact.
 */
export function useAgentCode() {
  const [code, setCodeState] = useState("");
  const [status, setStatus] = useState<CodeStatus>("idle");
  const [contact, setContact] = useState<AgentContact | null>(null);
  // whether this visitor entered with an agent code (agent-code session or a Google account bound to a code)
  const [sessionChecked, setSessionChecked] = useState(false);
  const [isAgent, setIsAgent] = useState(false);

  useEffect(() => {
    let off = false;
    fetch("/api/agent/me", { cache: "no-store" })
      .then(r => (r.ok ? r.json() : null))
      .then(d => {
        if (off) return;
        if (typeof d?.code === "string" && d.code) {
          setIsAgent(true);
          setCodeState(v => (v.trim() ? v : d.code));
        }
      })
      .catch(() => undefined)
      .finally(() => { if (!off) setSessionChecked(true); });
    return () => { off = true; };
  }, []);

  useEffect(() => {
    const c = code.trim();
    setContact(null);
    if (!c) { setStatus("idle"); return; }
    if (c.length < 4) { setStatus("bad"); return; }
    setStatus("checking");
    let off = false;
    const t = setTimeout(async () => {
      try {
        const r = await fetch("/api/package-quotes/code", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ code: c }) });
        const d = await r.json().catch(() => null);
        if (off) return;
        if (!r.ok || !d || d.error) { setStatus("bad"); return; }
        setContact({ agentName: d.agentName ?? null, agentPhone: d.agentPhone ?? null, agentEmail: d.agentEmail ?? null });
        setStatus("ok");
      } catch {
        if (!off) setStatus("bad");
      }
    }, 350);
    return () => { off = true; clearTimeout(t); };
  }, [code]);

  return { code, setCode: setCodeState, status, contact, sessionChecked, isAgent };
}

/** Regular visitor (no agent code): full name, mobile and email only. */
const PHONE_RE = /^[+\d][\d\s-]{6,19}$/;
const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
export function useVisitorContact() {
  const [name, setName] = useState("");
  const [phone, setPhone] = useState("");
  const [email, setEmail] = useState("");
  const errors = {
    name: name.trim().length < 2 ? "נא לרשום שם מלא" : null,
    phone: !PHONE_RE.test(phone.trim()) || phone.replace(/\D/g, "").length < 9 ? "נא לרשום מספר טלפון נייד תקין" : null,
    email: !EMAIL_RE.test(email.trim()) ? "נא לרשום כתובת מייל תקינה" : null,
  };
  const firstError = errors.name || errors.phone || errors.email;
  return { name, setName, phone, setPhone, email, setEmail, errors, firstError, valid: !firstError };
}
export type VisitorContact = ReturnType<typeof useVisitorContact>;

const field = "w-full rounded-xl bg-white px-3 py-2.5 text-base font-semibold outline-none ring-1 ring-[#CBD5E1] focus:ring-2 focus:ring-[#F95C19]";

/** Required agent code input only. The agent's name, mobile and email stay off the screen. */
export function AgentCodeBlock({ api, showErr }: { api: ReturnType<typeof useAgentCode>; showErr?: boolean }) {
  const { code, setCode, status } = api;
  const missing = showErr && !code.trim();
  return (
    <div className="flex flex-col gap-1.5" data-testid="agent-code-block">
      <label className="flex flex-col gap-1">
        <span className="text-sm font-extrabold text-[#0F172A]">קוד סוכן <span className="text-[#DC2626]">*</span></span>
        <input
          value={code}
          onChange={e => setCode(e.target.value)}
          maxLength={40}
          required
          aria-required="true"
          autoComplete="off"
          autoCapitalize="none"
          spellCheck={false}
          dir="ltr"
          className={`${field} text-right`}
          placeholder="קוד סוכן"
          data-testid="agent-code"
        />
      </label>
      {(missing || (status === "bad" && code.trim())) && (
        <p className="text-sm font-bold text-[#DC2626]" role="alert" data-testid="agent-code-error">{AGENT_CODE_REQUIRED}</p>
      )}
      {status === "checking" && <p className="text-xs font-bold text-[#64748B]">בודקת את הקוד…</p>}
    </div>
  );
}

/** Regular-visitor contact details: full name, mobile and email, all required. Never asks for an ID number. */
export function VisitorFields({ v, showErr }: { v: VisitorContact; showErr?: boolean }) {
  const f = (label: string, err: string | null, input: React.ReactNode) => (
    <label className="flex flex-col gap-1">
      <span className="text-sm font-extrabold text-[#0F172A]">{label} <span className="text-[#DC2626]">*</span></span>
      {input}
      {showErr && err && <p className="text-sm font-bold text-[#DC2626]" role="alert" data-testid="visitor-error">{err}</p>}
    </label>
  );
  return (
    <div className="flex flex-col gap-2.5" data-testid="visitor-fields">
      <p className="text-sm font-extrabold text-[#C2410C]">השאירו פרטים ונחזור אליכם עם הצעת מחיר:</p>
      {f("שם מלא", v.errors.name, <input value={v.name} onChange={e => v.setName(e.target.value)} maxLength={80} autoComplete="name" className={field} placeholder="שם מלא" data-testid="visitor-name" />)}
      {f("טלפון נייד", v.errors.phone, <input value={v.phone} onChange={e => v.setPhone(e.target.value)} maxLength={20} inputMode="tel" autoComplete="tel" dir="ltr" className={`${field} text-right`} placeholder="050-0000000" data-testid="visitor-phone" />)}
      {f("מייל", v.errors.email, <input value={v.email} onChange={e => v.setEmail(e.target.value)} maxLength={120} inputMode="email" autoComplete="email" dir="ltr" className={`${field} text-right`} placeholder="name@example.com" data-testid="visitor-email" />)}
    </div>
  );
}

const BECOME_AGENT_TEXT = "תרצה אולי להיות סוכן ולקבע מחירים מיוחדים של סוכנים? צור איתנו קשר";
export const BECOME_AGENT_WA = `https://wa.me/${QUOTE_PHONE}?text=${encodeURIComponent("שלום איציק, אשמח לשמוע על האפשרות להצטרף כסוכן ולקבל מחירי סוכן")}`;

/** Shown only to a regular visitor (no agent code) after a successful quote request. */
export function BecomeAgentPopup({ onClose }: { onClose: () => void }) {
  return (
    <div className="fixed inset-0 z-[100] flex items-end justify-center bg-black/50 p-3 sm:items-center" dir="rtl" onClick={onClose} data-testid="become-agent-popup">
      <div role="dialog" aria-modal="true" onClick={e => e.stopPropagation()} className="relative flex w-full max-w-sm flex-col gap-3 rounded-3xl bg-white p-5 pt-6 shadow-2xl">
        <button type="button" onClick={onClose} aria-label="סגירה" className="absolute left-3 top-3 rounded-full p-1.5 text-[#64748B]" data-testid="become-agent-close">
          <X className="h-5 w-5" />
        </button>
        <p className="text-lg font-black leading-snug text-[#0F172A]">{BECOME_AGENT_TEXT}</p>
        <a href={BECOME_AGENT_WA} target="_blank" rel="noopener noreferrer" data-testid="become-agent-wa" onClick={onClose}
          className="flex items-center justify-center gap-2 rounded-full px-4 py-3.5 text-base font-black text-white" style={{ background: "linear-gradient(135deg, #25D366 0%, #128C7E 100%)" }}>
          <Send className="h-5 w-5" /> שלחו לנו הודעה בוואטסאפ
        </a>
        <button type="button" onClick={onClose} data-testid="become-agent-back" className="text-center text-sm font-bold text-[#F95C19] underline">
          חזרה לחבילה
        </button>
      </div>
    </div>
  );
}

/** WhatsApp quote request. Agent-code visitors: code required first. Everyone else: name, mobile and email.
 *  Builds the wa.me URL inside this client module — a function cannot be passed in from a Server Component (/k). */
export function WhatsAppQuoteButton({ text }: { text: string }) {
  const api = useAgentCode();
  const visitor = useVisitorContact();
  const [open, setOpen] = useState(false);
  const [tried, setTried] = useState(false);
  const cls = "flex items-center justify-center gap-2 rounded-full px-4 py-3.5 text-base font-black text-white shadow-[0_8px_22px_rgba(37,211,102,0.45)] transition active:scale-95";
  const bg = { background: "linear-gradient(135deg, #25D366 0%, #128C7E 100%)" };
  const label = <><Send className="h-5 w-5" /> בקשת הצעת מחיר בוואטסאפ</>;

  if (!api.sessionChecked) {
    return <button type="button" disabled data-testid="quote" className={`${cls} opacity-60`} style={bg}>{label}</button>;
  }

  if (!api.isAgent) {
    const href = quoteUrl([text, "", "פרטי המבקר:", `שם: ${visitor.name.trim()}`, `נייד: ${visitor.phone.trim()}`, `מייל: ${visitor.email.trim()}`].join("\n"));
    return (
      <div className="flex flex-col gap-2">
        {open && (
          <div className="flex flex-col gap-2 rounded-2xl bg-white p-3 ring-1 ring-[#E2E8F0]" data-testid="wa-visitor">
            <VisitorFields v={visitor} showErr={tried} />
          </div>
        )}
        <button
          type="button"
          data-testid="quote"
          onClick={() => {
            if (!open) { setOpen(true); return; }
            setTried(true);
            if (!visitor.valid) return;
            window.open(href, "_blank", "noopener,noreferrer");
          }}
          className={cls}
          style={bg}
        >
          {label}
        </button>
      </div>
    );
  }

  const ok = api.status === "ok" && !!api.contact;
  const href = ok
    ? quoteUrl([
        text,
        "",
        "פרטי הסוכן:",
        `קוד סוכן: ${api.code.trim().toLowerCase()}`,
        api.contact?.agentName ? `שם: ${api.contact.agentName}` : "",
        api.contact?.agentPhone ? `נייד: ${api.contact.agentPhone}` : "",
        api.contact?.agentEmail ? `אימייל: ${api.contact.agentEmail}` : "",
      ].filter((l, i, a) => l !== "" || a[i - 1] !== "").join("\n"))
    : "";
  return (
    <div className="flex flex-col gap-2">
      {!ok && (
        <button type="button" data-testid="quote" onClick={() => { setOpen(true); setTried(true); }} className={cls} style={bg}>{label}</button>
      )}
      {(open || api.code.trim() || ok) && (
        <div className="flex flex-col gap-2 rounded-2xl bg-white p-3 ring-1 ring-[#E2E8F0]" data-testid="wa-agent-code">
          <p className="text-sm font-extrabold text-[#C2410C]">כדי לבקש הצעת מחיר צריך קוד סוכן.</p>
          <AgentCodeBlock api={api} showErr={tried} />
        </div>
      )}
      {ok && (
        <a href={href} target="_blank" rel="noopener noreferrer" data-testid="quote" className={cls} style={bg}>{label}</a>
      )}
    </div>
  );
}
