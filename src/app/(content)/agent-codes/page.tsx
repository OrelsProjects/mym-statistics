"use client";

import { useEffect, useState } from "react";
import { Copy, Pencil, Trash2 } from "lucide-react";
import { CONTACT_ERR, parseRequiredContact } from "@/lib/agentContact";
import { successChime } from "@/lib/successChime";

interface Code {
  id: string;
  code: string;
  list: number;
  agentName: string | null;
  agentPhone: string | null;
  agentEmail: string | null;
  notes: string | null;
  googleEmail: string | null;
  googleName: string | null;
  googlePhoto: string | null;
  linkedAt: string | null;
  lastLoginAt: string | null;
  createdAt: string;
}
const LISTS = [
  { n: 1, label: "מחיר צרכן", color: "#16A34A" },
  { n: 2, label: "מחיר לקוח", color: "#2563EB" },
  { n: 3, label: "מחיר סוכן", color: "#C2410C" },
];
const ERR: Record<string, string> = {
  taken: "הקוד הזה כבר קיים.",
  code: "קוד: 4–40 תווים, אותיות, ספרות, מקף או קו תחתון, בלי רווחים.",
  list: "צריך לבחור מחירון.",
  ...CONTACT_ERR,
};
const input = "w-full rounded-xl bg-white px-3 py-2.5 text-base font-semibold outline-none ring-1 ring-[#CBD5E1] focus:ring-2 focus:ring-[#F95C19]";

function ListPicker({ value, onChange }: { value: number; onChange: (n: number) => void }) {
  return (
    <div className="grid grid-cols-3 gap-1.5" role="radiogroup" aria-label="מחירון">
      {LISTS.map(l => (
        <button key={l.n} type="button" role="radio" aria-checked={value === l.n} onClick={() => onChange(l.n)}
          className={`rounded-xl px-1 py-2 text-sm font-black ring-1 ${value === l.n ? "text-white" : "bg-white text-[#334155] ring-[#E2E8F0]"}`}
          style={value === l.n ? { background: l.color, boxShadow: `0 0 0 1px ${l.color}` } : undefined}>
          {l.n} · {l.label}
        </button>
      ))}
    </div>
  );
}

type Form = { code: string; list: number; agentName: string; agentPhone: string; agentEmail: string; notes: string };
const empty: Form = { code: "", list: 3, agentName: "", agentPhone: "", agentEmail: "", notes: "" };
const missing = (c: Code) => !c.agentName || !c.agentPhone || !c.agentEmail;

function ContactFields({ value, onChange, idPrefix }: { value: Pick<Form, "agentName" | "agentPhone" | "agentEmail">; onChange: (p: Partial<Form>) => void; idPrefix: string }) {
  return (
    <>
      <label className="flex flex-col gap-1">
        <span className="text-sm font-extrabold text-[#0F172A]">שם מלא <span className="text-[#DC2626]">*</span></span>
        <input id={`${idPrefix}-name`} value={value.agentName} onChange={e => onChange({ agentName: e.target.value })} maxLength={80} autoComplete="name" className={input} placeholder="שם מלא" />
      </label>
      <label className="flex flex-col gap-1">
        <span className="text-sm font-extrabold text-[#0F172A]">טלפון נייד <span className="text-[#DC2626]">*</span></span>
        <input id={`${idPrefix}-phone`} value={value.agentPhone} onChange={e => onChange({ agentPhone: e.target.value })} maxLength={20} inputMode="tel" autoComplete="tel" dir="ltr" className={`${input} text-right`} placeholder="050-0000000" />
      </label>
      <label className="flex flex-col gap-1">
        <span className="text-sm font-extrabold text-[#0F172A]">אימייל <span className="text-[#DC2626]">*</span></span>
        <input id={`${idPrefix}-email`} value={value.agentEmail} onChange={e => onChange({ agentEmail: e.target.value })} maxLength={120} inputMode="email" autoComplete="email" dir="ltr" className={`${input} text-right`} placeholder="name@example.com" />
      </label>
    </>
  );
}

/** Owner only: a code a travel agent types in the quote form; each maps to price list 1/2/3. */
export default function AgentCodesPage() {
  const [codes, setCodes] = useState<Code[] | null>(null);
  const [error, setError] = useState<"" | "forbidden" | "load">("");
  const [form, setForm] = useState<Form>(empty);
  const [formErr, setFormErr] = useState("");
  const [busy, setBusy] = useState(false);
  const [edit, setEdit] = useState<(Form & { id: string }) | null>(null);
  const [editErr, setEditErr] = useState("");
  const [copied, setCopied] = useState("");
  const [created, setCreated] = useState<{ code: string; name: string } | null>(null);

  useEffect(() => {
    fetch("/api/agent-codes", { cache: "no-store" })
      .then(r => (r.status === 403 ? Promise.reject("forbidden") : r.ok ? r.json() : Promise.reject("load")))
      .then(d => setCodes(d.codes))
      .catch(e => setError(e === "forbidden" ? "forbidden" : "load"));
  }, []);

  const create = async (e: React.FormEvent) => {
    e.preventDefault();
    const parsed = parseRequiredContact(form);
    if (!parsed.ok) return setFormErr(ERR[parsed.error]);
    setBusy(true);
    setFormErr("");
    const r = await fetch("/api/agent-codes", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(form) }).catch(() => null);
    setBusy(false);
    const d = await r?.json().catch(() => null);
    if (!r?.ok) return setFormErr(ERR[d?.error] ?? "היצירה נכשלה, נסו שוב.");
    setCodes(c => [d.code, ...(c ?? [])]);
    setForm(empty);
    setCreated({ code: d.code.code, name: d.code.agentName ?? "" });
    successChime();
  };
  useEffect(() => {
    if (!created) return;
    const t = setTimeout(() => setCreated(null), 6000);
    return () => clearTimeout(t);
  }, [created]);
  const unlink = async (c: Code) => {
    if (!window.confirm(`לנתק את חשבון הגוגל מהקוד ${c.code}?`)) return;
    const r = await fetch("/api/agent-codes/unlink", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ id: c.id }) }).catch(() => null);
    const d = await r?.json().catch(() => null);
    if (r?.ok) setCodes(cs => (cs ?? []).map(x => (x.id === c.id ? d.code : x)));
  };
  const saveEdit = async () => {
    if (!edit) return;
    const parsed = parseRequiredContact(edit);
    if (!parsed.ok) return setEditErr(ERR[parsed.error]);
    setEditErr("");
    const r = await fetch("/api/agent-codes", { method: "PATCH", headers: { "Content-Type": "application/json" }, body: JSON.stringify(edit) }).catch(() => null);
    const d = await r?.json().catch(() => null);
    if (!r?.ok) return setEditErr(ERR[d?.error] ?? "השמירה נכשלה.");
    setCodes(c => (c ?? []).map(x => (x.id === edit.id ? d.code : x)));
    setEdit(null);
  };
  const remove = async (c: Code) => {
    if (!window.confirm(`למחוק את הקוד ${c.code}? סוכן שישתמש בו יקבל מחירים לצרכן.`)) return;
    const r = await fetch(`/api/agent-codes?id=${encodeURIComponent(c.id)}`, { method: "DELETE" }).catch(() => null);
    if (r?.ok) setCodes(cs => (cs ?? []).filter(x => x.id !== c.id));
  };
  const copy = async (c: Code) => {
    await navigator.clipboard?.writeText(c.code).catch(() => undefined);
    setCopied(c.id);
    setTimeout(() => setCopied(""), 1500);
  };

  return (
    <div className="mx-auto flex w-full max-w-3xl flex-col gap-3 pb-24 font-heebo" dir="rtl">
      <style>{`
        @keyframes ac-pop { 0% { transform: translate(-50%, -24px) scale(.85); opacity: 0 } 60% { transform: translate(-50%, 0) scale(1.04); opacity: 1 } 100% { transform: translate(-50%, 0) scale(1); opacity: 1 } }
        @keyframes ac-ring { 0% { transform: scale(.4); opacity: .8 } 100% { transform: scale(1.7); opacity: 0 } }
        @keyframes ac-draw { to { stroke-dashoffset: 0 } }
        @media (prefers-reduced-motion: reduce) { .ac-anim, .ac-anim * { animation-duration: 1ms !important; animation-delay: 0s !important } }
      `}</style>
      {created && (
        <div role="status" aria-live="polite" data-testid="code-created" onClick={() => setCreated(null)} className="ac-anim fixed left-1/2 top-4 z-[100] flex w-[min(92vw,22rem)] cursor-pointer items-center gap-3 rounded-2xl bg-white p-3.5 shadow-[0_12px_40px_rgba(22,163,74,0.35)] ring-2 ring-[#16A34A]" style={{ animation: "ac-pop .45s cubic-bezier(.2,.9,.3,1.2) both" }}>
          <span className="relative flex h-12 w-12 shrink-0 items-center justify-center rounded-full bg-[#16A34A]">
            <span className="absolute inset-0 rounded-full bg-[#16A34A]" style={{ animation: "ac-ring .9s ease-out .1s both" }} />
            <svg viewBox="0 0 24 24" className="relative h-7 w-7" fill="none" stroke="#fff" strokeWidth="3.2" strokeLinecap="round" strokeLinejoin="round">
              <path d="M5 12.5l4.5 4.5L19 7.5" strokeDasharray="24" strokeDashoffset="24" style={{ animation: "ac-draw .45s ease-out .25s forwards" }} />
            </svg>
          </span>
          <div className="min-w-0">
            <p className="text-base font-black text-[#15803D]">הקוד נרשם בהצלחה</p>
            <p className="truncate font-mono text-lg font-black text-[#0F172A]" dir="ltr">{created.code}</p>
            {created.name && <p className="truncate text-xs font-semibold text-[#64748B]">{created.name}</p>}
          </div>
        </div>
      )}
      <div className="flex items-start justify-between gap-2">
        <div>
          <h1 className="text-2xl font-extrabold text-[#0F172A]">קוד סוכן</h1>
          <p className="text-sm font-medium text-[#64748B]">לכל קוד חובה שם מלא, טלפון נייד ואימייל. סוכן שמקליד את הקוד בטופס הצעת המחיר מקבל קובץ לפי המחירון, והפרטים נשמרים בבקשה. בלי קוד, או עם קוד לא מוכר: מחירים לצרכן. אותיות גדולות/קטנות לא משנות.</p>
        </div>
        <a href="/catalog-prices" className="shrink-0 rounded-full bg-white px-3 py-1.5 text-sm font-extrabold text-[#C2410C] ring-1 ring-[#FED7AA]">💲 מחירונים</a>
      </div>
      {error === "forbidden" && <p className="rounded-xl bg-[#FEF2F2] p-3 text-sm font-bold text-[#B91C1C]">המסך הזה זמין רק לבעל האתר.</p>}
      {error === "load" && <p className="text-sm font-bold text-[#DC2626]">לא הצלחתי לטעון את הקודים.</p>}
      {codes && (
        <>
          <form onSubmit={create} noValidate className="flex flex-col gap-2.5 rounded-2xl bg-white p-3 shadow-sm ring-1 ring-[#E2E8F0]" data-testid="new-code">
            <p className="text-base font-black text-[#0F172A]">קוד חדש</p>
            <ListPicker value={form.list} onChange={n => setForm(f => ({ ...f, list: n }))} />
            <input value={form.code} onChange={e => { setForm(f => ({ ...f, code: e.target.value })); setFormErr(""); }} maxLength={40} dir="ltr" autoCapitalize="none" spellCheck={false} className={`${input} text-right`} placeholder="קוד (ריק = קוד אקראי שאי אפשר לנחש)" />
            <ContactFields value={form} onChange={p => { setForm(f => ({ ...f, ...p })); setFormErr(""); }} idPrefix="new" />
            <input value={form.notes} onChange={e => setForm(f => ({ ...f, notes: e.target.value }))} maxLength={500} className={input} placeholder="הערות (לא חובה)" />
            {formErr && <p className="text-sm font-bold text-[#DC2626]" role="alert">{formErr}</p>}
            <button disabled={busy} className="rounded-xl py-3 text-base font-black text-white disabled:opacity-60" style={{ background: "linear-gradient(135deg, #FF8A00 0%, #FF4D00 48%, #FF2D55 100%)" }}>
              {busy ? "יוצרת…" : "יצירת קוד"}
            </button>
          </form>
          {codes.length === 0 && <p className="text-sm font-bold text-[#64748B]">עוד אין קודים.</p>}
          {codes.map(c => {
            const l = LISTS.find(x => x.n === c.list) ?? LISTS[0];
            if (edit?.id === c.id)
              return (
                <article key={c.id} className="flex flex-col gap-2 rounded-2xl bg-white p-3 ring-2 ring-[#F95C19]">
                  <ListPicker value={edit.list} onChange={n => setEdit(e => e && { ...e, list: n })} />
                  <input value={edit.code} onChange={e => setEdit(x => x && { ...x, code: e.target.value })} maxLength={40} dir="ltr" className={`${input} text-right`} aria-label="קוד" />
                  <ContactFields value={edit} onChange={p => { setEdit(x => x && { ...x, ...p }); setEditErr(""); }} idPrefix="edit" />
                  <input value={edit.notes} onChange={e => setEdit(x => x && { ...x, notes: e.target.value })} maxLength={500} className={input} placeholder="הערות" />
                  {editErr && <p className="text-sm font-bold text-[#DC2626]" role="alert">{editErr}</p>}
                  <div className="flex gap-2">
                    <button onClick={saveEdit} className="flex-1 rounded-xl bg-[#F95C19] py-2.5 font-black text-white">שמירה</button>
                    <button onClick={() => setEdit(null)} className="flex-1 rounded-xl bg-white py-2.5 font-black text-[#334155] ring-1 ring-[#E2E8F0]">ביטול</button>
                  </div>
                </article>
              );
            return (
              <article key={c.id} className="flex flex-col gap-1.5 rounded-2xl bg-white p-3 shadow-sm ring-1 ring-[#E2E8F0]" data-testid="code-row">
                <div className="flex items-center justify-between gap-2">
                  <button onClick={() => copy(c)} className="flex min-w-0 items-center gap-1.5 font-mono text-base font-black text-[#0F172A]" dir="ltr" title="העתקה">
                    <span className="truncate">{c.code}</span>
                    {copied === c.id ? <span className="text-xs font-bold text-[#16A34A]">הועתק</span> : <Copy className="h-4 w-4 shrink-0 text-[#94A3B8]" />}
                  </button>
                  <span className="shrink-0 rounded-full px-2 py-0.5 text-xs font-black text-white" style={{ background: l.color }}>{l.n} · {l.label}</span>
                </div>
                {missing(c) ? (
                  <p className="text-sm font-bold text-[#C2410C]">חסרים פרטים חובה — יש להשלים בעריכה.</p>
                ) : (
                  <div className="flex flex-col gap-0.5 text-sm font-semibold text-[#334155]">
                    <span className="font-extrabold text-[#0F172A]">{c.agentName}</span>
                    <a href={`tel:${c.agentPhone}`} dir="ltr" className="text-[#2979FF]">{c.agentPhone}</a>
                    <a href={`mailto:${c.agentEmail}`} dir="ltr" className="text-[#2979FF]">{c.agentEmail}</a>
                  </div>
                )}
                {c.notes && <p className="text-sm font-semibold text-[#64748B]">{c.notes}</p>}
                {c.googleEmail ? (
                  <div className="flex items-center justify-between gap-2 rounded-xl bg-[#F0FDF4] px-2.5 py-1.5 text-xs font-bold text-[#15803D]" data-testid="code-linked">
                    <span className="min-w-0 truncate">מקושר לגוגל · <span dir="ltr">{c.googleEmail}</span>{c.lastLoginAt ? ` · כניסה אחרונה ${new Date(c.lastLoginAt).toLocaleString("he-IL", { timeZone: "Asia/Jerusalem", day: "2-digit", month: "2-digit", hour: "2-digit", minute: "2-digit" })}` : ""}</span>
                    <button onClick={() => unlink(c)} className="shrink-0 rounded-full bg-white px-2 py-0.5 text-[11px] font-extrabold text-[#DC2626] ring-1 ring-[#FECACA]">ניתוק</button>
                  </div>
                ) : (
                  <p className="text-xs font-semibold text-[#94A3B8]" data-testid="code-unlinked">לא מקושר לחשבון גוגל</p>
                )}
                <div className="flex items-center justify-between">
                  <span className="text-xs font-semibold text-[#94A3B8]">נוצר {new Date(c.createdAt).toLocaleDateString("he-IL", { timeZone: "Asia/Jerusalem" })}</span>
                  <div className="flex gap-1">
                    <button onClick={() => { setEditErr(""); setEdit({ id: c.id, code: c.code, list: c.list, agentName: c.agentName ?? "", agentPhone: c.agentPhone ?? "", agentEmail: c.agentEmail ?? "", notes: c.notes ?? "" }); }} className="rounded-full p-2 text-[#334155] ring-1 ring-[#E2E8F0]" aria-label="עריכה"><Pencil className="h-4 w-4" /></button>
                    <button onClick={() => remove(c)} className="rounded-full p-2 text-[#DC2626] ring-1 ring-[#FECACA]" aria-label="מחיקה"><Trash2 className="h-4 w-4" /></button>
                  </div>
                </div>
              </article>
            );
          })}
        </>
      )}
    </div>
  );
}
