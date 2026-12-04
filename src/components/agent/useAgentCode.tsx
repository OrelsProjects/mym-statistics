"use client";

import { useEffect, useState } from "react";
import { Send } from "lucide-react";

export type AgentContact = { agentName: string | null; agentPhone: string | null; agentEmail: string | null };
export type CodeStatus = "idle" | "checking" | "ok" | "bad";

/**
 * Agent code for a quote request: prefilled from the signed-in agent (code login or bound Google account),
 * confirmed against the server by exact code only; returns only that agent's own contact.
 */
export function useAgentCode() {
  const [code, setCodeState] = useState("");
  const [status, setStatus] = useState<CodeStatus>("idle");
  const [contact, setContact] = useState<AgentContact | null>(null);

  useEffect(() => {
    let off = false;
    fetch("/api/agent/me", { cache: "no-store" })
      .then(r => (r.ok ? r.json() : null))
      .then(d => {
        if (!off && typeof d?.code === "string" && d.code) setCodeState(v => (v.trim() ? v : d.code));
      })
      .catch(() => undefined);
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

  return { code, setCode: setCodeState, status, contact };
}

const field = "w-full rounded-xl bg-white px-3 py-2.5 text-base font-semibold outline-none ring-1 ring-[#CBD5E1] focus:ring-2 focus:ring-[#F95C19]";

/** Required agent code input + the agent's details (read-only) once the code is confirmed. */
export function AgentCodeBlock({ api, showErr }: { api: ReturnType<typeof useAgentCode>; showErr?: boolean }) {
  const { code, setCode, status, contact } = api;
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
      {missing && <p className="text-sm font-bold text-[#DC2626]" role="alert" data-testid="agent-code-error">חובה להזין קוד סוכן כדי לבקש הצעת מחיר.</p>}
      {status === "checking" && <p className="text-xs font-bold text-[#64748B]">בודקת את הקוד…</p>}
      {status === "bad" && code.trim() && <p className="text-sm font-bold text-[#DC2626]" role="alert" data-testid="agent-code-error">קוד הסוכן לא מוכר לנו. אפשר לבדוק אותו ולנסות שוב.</p>}
      {status === "ok" && contact && (
        <div className="flex flex-col gap-0.5 rounded-xl bg-[#F0FDF4] p-2.5 text-sm font-bold text-[#166534] ring-1 ring-[#BBF7D0]" data-testid="agent-code-details">
          <span>✅ הקוד אומת. הפרטים שלכם:</span>
          {contact.agentName && <span data-testid="agent-detail-name">שם: {contact.agentName}</span>}
          {contact.agentPhone && <span dir="ltr" className="text-right" data-testid="agent-detail-phone">{contact.agentPhone}</span>}
          {contact.agentEmail && <span dir="ltr" className="text-right" data-testid="agent-detail-email">{contact.agentEmail}</span>}
        </div>
      )}
    </div>
  );
}

/** WhatsApp quote request: the agent code is required first; the message carries the agent's confirmed details. */
export function WhatsAppQuoteButton({ text, url }: { text: string; url: (t: string) => string }) {
  const api = useAgentCode();
  const [open, setOpen] = useState(false);
  const [tried, setTried] = useState(false);
  const ok = api.status === "ok" && !!api.contact;
  const href = ok
    ? url([
        text,
        "",
        "פרטי הסוכן:",
        `קוד סוכן: ${api.code.trim().toLowerCase()}`,
        api.contact?.agentName ? `שם: ${api.contact.agentName}` : "",
        api.contact?.agentPhone ? `נייד: ${api.contact.agentPhone}` : "",
        api.contact?.agentEmail ? `אימייל: ${api.contact.agentEmail}` : "",
      ].filter((l, i, a) => l !== "" || a[i - 1] !== "").join("\n"))
    : "";
  const cls = "flex items-center justify-center gap-2 rounded-full px-4 py-3.5 text-base font-black text-white shadow-[0_8px_22px_rgba(37,211,102,0.45)] transition active:scale-95";
  const bg = { background: "linear-gradient(135deg, #25D366 0%, #128C7E 100%)" };
  return (
    <div className="flex flex-col gap-2">
      {!ok && (
        <button type="button" data-testid="quote" onClick={() => { setOpen(true); setTried(true); }} className={cls} style={bg}>
          <Send className="h-5 w-5" /> בקשת הצעת מחיר בוואטסאפ
        </button>
      )}
      {(open || api.code.trim() || ok) && (
        <div className="flex flex-col gap-2 rounded-2xl bg-white p-3 ring-1 ring-[#E2E8F0]" data-testid="wa-agent-code">
          <p className="text-sm font-extrabold text-[#C2410C]">כדי לבקש הצעת מחיר צריך קוד סוכן.</p>
          <AgentCodeBlock api={api} showErr={tried} />
        </div>
      )}
      {ok && (
        <a href={href} target="_blank" rel="noopener noreferrer" data-testid="quote" className={cls} style={bg}>
          <Send className="h-5 w-5" /> בקשת הצעת מחיר בוואטסאפ
        </a>
      )}
    </div>
  );
}
