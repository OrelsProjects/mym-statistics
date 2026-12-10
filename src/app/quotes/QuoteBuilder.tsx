"use client";

import React, { useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import { ArrowRight, FileText, Mail, MessageCircle, Minus, Plus, Search, Trash2, X, PencilLine, RotateCcw, Check } from "lucide-react";
import { useAgentPrices, fmtAgentShekel } from "@/components/agent/AgentProductPrice";
import { prefillNote } from "@/lib/itemNotes";
import {
  docxName,
  emptyDraft,
  fmtILS,
  lineTotal,
  quoteDocx,
  quoteTotals,
  goldGiftLine,
  waPhone,
  customerEmail,
  gmailComposeUrl,
  mailtoUrl,
  whatsappTargets,
  type QuoteDraft,
  type QuoteLine,
  type QuoteParty,
} from "./quoteExport";

export interface CatalogPick {
  id: string;
  name: string;
  short: string;
  cat: string;
  thumb: string | null;
  /** consumer price (whole shekels) or null */
  amount: number | null;
  level: string | null;
  href: string;
}

const STORE = "mym-quote-builder-v1";
const GRAD = "linear-gradient(135deg, #FF8A00 0%, #FF4D00 48%, #FF2D55 100%)";
const card = "rounded-2xl bg-white p-4 shadow-sm ring-1 ring-[#E2E8F0]";
const input =
  "w-full min-w-0 rounded-xl bg-[#F8FAFC] px-3 py-2.5 text-base font-semibold text-[#0F172A] outline-none ring-1 ring-[#E2E8F0] placeholder:text-[#94A3B8] focus:bg-white focus:ring-2 focus:ring-[#F95C19]";
const norm = (t: string) => t.toLowerCase().replace(/['"`׳״’‘”“]/g, "");
const uid = () => Math.random().toString(36).slice(2, 10);
const toInt = (v: string): number | null => {
  const d = v.replace(/[^\d.]/g, "");
  if (!d) return null;
  const n = Math.round(Number(d));
  return Number.isFinite(n) ? n : null;
};

function loadDraft(me: QuoteParty): QuoteDraft {
  try {
    const raw = localStorage.getItem(STORE);
    if (raw) {
      const d = JSON.parse(raw) as QuoteDraft;
      if (d && d.v === 1 && Array.isArray(d.lines)) return d;
    }
  } catch {
    /* ignore */
  }
  return emptyDraft(me);
}

export default function QuoteBuilder({ items, me, catalogHref, recordId }: { items: CatalogPick[]; me: QuoteParty; catalogHref: string; recordId?: string | null }) {
  const [q, setQ] = useState<QuoteDraft | null>(null);
  const [status, setStatus] = useState<"draft" | "saved">("draft");
  const [hydrated, setHydrated] = useState(false);
  const [pickerOpen, setPickerOpen] = useState(false);
  const [busy, setBusy] = useState(false);
  const [toast, setToast] = useState<string | null>(null);
  const [saveState, setSaveState] = useState<"idle" | "saving" | "saved" | "error">("idle");
  const prices = useAgentPrices();
  const priceTouched = useRef(new Set<string>());
  const noteTouched = useRef(new Set<string>());
  const pendingPrefill = useRef(new Set<string>());
  const remembered = useRef<Record<string, string>>({});
  const latest = useRef<QuoteDraft | null>(null);

  useEffect(() => {
    let cancel = false;
    setHydrated(false);
    if (!recordId) {
      setQ(loadDraft(me));
      setStatus("draft");
      setHydrated(true);
      return;
    }
    fetch(`/api/agent-quotes/${recordId}`, { cache: "no-store", credentials: "same-origin" })
      .then(r => (r.ok ? r.json() : null))
      .then(d => {
        if (cancel) return;
        const draft = d?.quote?.draft;
        setQ(draft && draft.v === 1 && Array.isArray(draft.lines) ? draft : emptyDraft(me));
        setStatus(d?.quote?.status === "saved" ? "saved" : "draft");
        setHydrated(true);
      })
      .catch(() => {
        if (cancel) return;
        setQ(emptyDraft(me));
        setHydrated(true);
      });
    return () => {
      cancel = true;
    };
  }, [recordId, me]);
  useEffect(() => {
    latest.current = q;
    if (q && !recordId) localStorage.setItem(STORE, JSON.stringify(q));
  }, [q, recordId]);
  useEffect(() => {
    if (!recordId || !q || !hydrated) return;
    const body = JSON.stringify({ draft: q, status });
    const t = setTimeout(() => {
      setSaveState("saving");
      fetch(`/api/agent-quotes/${recordId}`, { method: "PUT", credentials: "same-origin", headers: { "Content-Type": "application/json" }, body, keepalive: true })
        .then(r => setSaveState(r.ok ? "saved" : "error"))
        .catch(() => setSaveState("error"));
      try { localStorage.setItem(STORE, body); } catch { /* private mode */ }
    }, 700);
    return () => clearTimeout(t);
  }, [q, status, recordId, hydrated]);
  useEffect(() => {
    if (!recordId) return;
    const flush = () => {
      const d = latest.current;
      if (!d) return;
      fetch(`/api/agent-quotes/${recordId}`, { method: "PUT", credentials: "same-origin", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ draft: d, status }), keepalive: true }).catch(() => undefined);
    };
    window.addEventListener("pagehide", flush);
    const onHide = () => { if (document.visibilityState === "hidden") flush(); };
    document.addEventListener("visibilitychange", onHide);
    return () => {
      window.removeEventListener("pagehide", flush);
      document.removeEventListener("visibilitychange", onHide);
    };
  }, [recordId, status]);
  useEffect(() => {
    let cancel = false;
    fetch("/api/agent-quotes/item-notes", { cache: "no-store", credentials: "same-origin" })
      .then(r => (r.ok ? r.json() : null))
      .then(d => {
        if (cancel || !d?.notes || typeof d.notes !== "object") return;
        const notes = d.notes as Record<string, string>;
        remembered.current = notes;
        setQ(cur => {
          if (!cur) return cur;
          let changed = false;
          const lines = cur.lines.map(l => {
            if (!l.itemId || !pendingPrefill.current.has(l.key)) return l;
            pendingPrefill.current.delete(l.key);
            const note = prefillNote(l.note, notes[l.itemId], noteTouched.current.has(l.key));
            if (note === l.note) return l;
            changed = true;
            return { ...l, note };
          });
          return changed ? { ...cur, lines } : cur;
        });
      })
      .catch(() => undefined);
    return () => {
      cancel = true;
    };
  }, []);
  useEffect(() => {
    if (!toast) return;
    const t = setTimeout(() => setToast(null), 3500);
    return () => clearTimeout(t);
  }, [toast]);

  const byId = useMemo(() => new Map(items.map(i => [i.id, i])), [items]);
  const agentOf = (id: string) => prices.prices[id]?.agent ?? null;
  useEffect(() => {
    if (prices.status !== "agent" && prices.status !== "staff") return;
    setQ(d => {
      if (!d) return d;
      let changed = false;
      const lines = d.lines.map(l => {
        if (!l.itemId || l.price != null || priceTouched.current.has(l.key)) return l;
        const a = prices.prices[l.itemId]?.agent;
        if (a == null) return l;
        changed = true;
        return { ...l, price: a };
      });
      return changed ? { ...d, lines } : d;
    });
  }, [prices]);

  if (!q) return <div className="min-h-[100dvh] bg-[#F8FAFC]" dir="rtl" />;

  const set = (patch: Partial<QuoteDraft>) => setQ(d => (d ? { ...d, ...patch } : d));
  const setLine = (key: string, patch: Partial<QuoteLine>) => {
    if ("price" in patch) priceTouched.current.add(key);
    if ("note" in patch) noteTouched.current.add(key);
    setQ(d => (d ? { ...d, lines: d.lines.map(l => (l.key === key ? { ...l, ...patch } : l)) } : d));
  };
  const removeLine = (key: string) => setQ(d => (d ? { ...d, lines: d.lines.filter(l => l.key !== key) } : d));
  const addCatalog = (i: CatalogPick) => {
    setQ(d => {
      if (!d) return d;
      const have = d.lines.find(l => l.itemId === i.id);
      if (have) return { ...d, lines: d.lines.map(l => (l.key === have.key ? { ...l, qty: l.qty + 1 } : l)) };
      const key = uid();
      const note = prefillNote("", remembered.current[i.id], false);
      if (!note) pendingPrefill.current.add(key);
      return { ...d, lines: [...d.lines, { key, itemId: i.id, name: i.name, note, qty: 1, price: agentOf(i.id) }] };
    });
    setToast(`נוסף: ${i.name}`);
  };
  const addCustom = (name: string, price: number | null, qty: number) =>
    setQ(d => (d ? { ...d, lines: [...d.lines, { key: uid(), itemId: null, name, note: "", qty, price }] } : d));
  const reset = () => {
    if (q.lines.length && !window.confirm("להתחיל הצעה חדשה? ההצעה הנוכחית תימחק מהמכשיר.")) return;
    setQ(emptyDraft(me));
  };

  const totals = quoteTotals(q.lines);
  const ready = q.lines.length > 0;

  const exportWord = async () => {
    if (!ready) return setToast("קודם מוסיפים פריטים להצעה");
    setBusy(true);
    try {
      const blob = await quoteDocx(q);
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = docxName(q);
      document.body.appendChild(a);
      a.click();
      a.remove();
      setTimeout(() => URL.revokeObjectURL(url), 4000);
      setToast("קובץ Word ירד למכשיר");
    } catch {
      setToast("לא הצלחנו ליצור את הקובץ. נסו שוב.");
    } finally {
      setBusy(false);
    }
  };
  const exportWhatsApp = () => {
    if (!ready) return setToast("קודם מוסיפים פריטים להצעה");
    const t = whatsappTargets(q);
    if (!t.phone) {
      setToast("מלאו את הטלפון של הלקוח בשדה לכבוד");
      document.querySelector<HTMLInputElement>("[data-testid=client-phone]")?.focus();
      return;
    }
    const ua = navigator.userAgent || "";
    if (/Android/i.test(ua)) {
      window.location.href = t.intent;
      return;
    }
    if (/iPhone|iPad|iPod/i.test(ua)) {
      window.location.href = t.app;
      return;
    }
    // Desktop: whatsapp:// opens Business when that is the installed app. If nothing grabs the page, open WhatsApp Web.
    let left = false;
    const mark = () => { left = true; };
    window.addEventListener("blur", mark, { once: true });
    document.addEventListener("visibilitychange", () => { if (document.hidden) mark(); }, { once: true });
    window.location.href = t.app;
    window.setTimeout(() => {
      if (!left) window.location.href = t.web;
    }, 1500);
  };
  const exportMail = () => {
    if (!ready) return setToast("קודם מוסיפים פריטים להצעה");
    if (!customerEmail(q)) {
      setToast("מלאו את האימייל של הלקוח בשדה לכבוד");
      document.querySelector<HTMLInputElement>("[data-testid=client-email]")?.focus();
      return;
    }
    const ua = navigator.userAgent || "";
    const phone = /Android|iPhone|iPad|iPod/i.test(ua);
    if (phone) {
      const a = document.createElement("a");
      a.href = mailtoUrl(q);
      document.body.appendChild(a);
      a.click();
      a.remove();
      return;
    }
    window.open(gmailComposeUrl(q), "_blank", "noopener,noreferrer");
  };

  const exportBar = (compact: boolean) => (
    <div className={compact ? "grid grid-cols-3 gap-2" : "flex flex-col gap-2"} data-testid={compact ? "quote-export-bar" : "quote-export"}>
      <button type="button" onClick={exportWord} disabled={busy} data-testid="export-word" className={`flex items-center justify-center gap-2 rounded-xl bg-[#2B579A] font-black text-white transition active:scale-95 disabled:opacity-60 ${compact ? "min-h-11 px-2 text-sm" : "min-h-12 px-4 text-base"}`}>
        <FileText className="h-5 w-5 shrink-0" /> {compact ? "Word" : "הורדת קובץ Word"}
      </button>
      <button type="button" onClick={exportWhatsApp} data-testid="export-whatsapp" className={`flex items-center justify-center gap-2 rounded-xl bg-[#25D366] font-black text-white transition active:scale-95 ${compact ? "min-h-11 px-2 text-sm" : "min-h-12 px-4 text-base"}`}>
        <MessageCircle className="h-5 w-5 shrink-0" /> {compact ? "וואטסאפ" : "שליחה בוואטסאפ"}
      </button>
      <button type="button" onClick={exportMail} data-testid="export-email" className={`flex items-center justify-center gap-2 rounded-xl bg-[#0F172A] font-black text-white transition active:scale-95 ${compact ? "min-h-11 px-2 text-sm" : "min-h-12 px-4 text-base"}`}>
        <Mail className="h-5 w-5 shrink-0" /> {compact ? "מייל" : "שליחה במייל"}
      </button>
    </div>
  );

  return (
    <div className="min-h-[100dvh] bg-[#F8FAFC] font-heebo text-[#0F172A]" dir="rtl" data-testid="quotes-page">
      {/* top bar */}
      <header className="sticky top-0 z-30 border-b border-[#E2E8F0] bg-white/95 backdrop-blur" style={{ paddingTop: "env(safe-area-inset-top, 0px)" }}>
        <div className="mx-auto flex max-w-[1400px] items-center gap-3 px-3 py-2.5 lg:px-6">
          <Link href={recordId ? "/quotes" : catalogHref} aria-label={recordId ? "לתיקיית הצעות מחיר" : "חזרה לקטלוג"} className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-[#F1F5F9] text-[#334155]">
            <ArrowRight className="h-5 w-5" />
          </Link>
          <div className="min-w-0 flex-1">
            <h1 className="text-xl font-black leading-tight lg:text-2xl">הצעות מחיר</h1>
            <p className="truncate text-xs font-bold text-[#64748B] lg:text-sm">
              הצעה {q.number}
              {me.name ? ` · ${me.name}` : ""}
              {recordId && status === "draft" ? " · טיוטה" : ""}
              {recordId && saveState === "saving" ? " · שומר…" : ""}
              {recordId && saveState === "saved" ? " · נשמר" : ""}
              {recordId && saveState === "error" ? " · לא נשמר" : ""}
            </p>
          </div>
          {recordId && (
            <button
              type="button"
              onClick={() => {
                setStatus("saved");
                const d = latest.current;
                if (!d) return;
                setSaveState("saving");
                fetch(`/api/agent-quotes/${recordId}`, { method: "PUT", credentials: "same-origin", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ draft: d, status: "saved" }) })
                  .then(r => {
                    if (!r.ok) { setSaveState("error"); setToast("לא נשמר"); return; }
                    setSaveState("saved");
                    setToast("ההצעה נשמרה");
                  })
                  .catch(() => { setSaveState("error"); setToast("לא נשמר"); });
              }}
              data-testid="quote-save"
              className="flex min-h-10 shrink-0 items-center rounded-full bg-[#0F172A] px-3 text-sm font-extrabold text-white"
            >
              {status === "saved" ? "נשמרה" : "שמירת הצעה"}
            </button>
          )}
          <button type="button" onClick={reset} data-testid="quote-new" className="flex min-h-10 shrink-0 items-center gap-1.5 rounded-full bg-[#F1F5F9] px-3 text-sm font-extrabold text-[#334155]">
            <RotateCcw className="h-4 w-4" /> הצעה חדשה
          </button>
        </div>
      </header>

      <div className="mx-auto grid max-w-[1400px] gap-4 px-3 pb-36 pt-4 lg:grid-cols-[minmax(0,1fr)_400px] lg:gap-6 lg:px-6 lg:pb-12 xl:grid-cols-[minmax(0,1fr)_460px]">
        {/* main column */}
        <main className="flex min-w-0 flex-col gap-4">
          <section className={card} aria-label="פרטי הלקוח" data-testid="quote-client">
            <h2 className="mb-3 text-lg font-black">פרטי הלקוח</h2>
            <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
              <Field label="שם הלקוח">
                <input className={input} value={q.client.name} onChange={e => set({ client: { ...q.client, name: e.target.value } })} placeholder="שם מלא / שם הקבוצה" data-testid="client-name" />
              </Field>
              <Field label="טלפון" hint={q.client.phone && !waPhone(q.client.phone) ? "מספר לא תקין לוואטסאפ" : undefined}>
                <input className={input} value={q.client.phone} onChange={e => set({ client: { ...q.client, phone: e.target.value } })} placeholder="050-0000000" inputMode="tel" dir="ltr" style={{ textAlign: "right" }} data-testid="client-phone" />
              </Field>
              <Field label="אימייל">
                <input className={input} value={q.client.email} onChange={e => set({ client: { ...q.client, email: e.target.value } })} placeholder="name@example.com" inputMode="email" dir="ltr" style={{ textAlign: "right" }} data-testid="client-email" />
              </Field>
              <Field label="תאריכים">
                <input className={input} value={q.dates} onChange={e => set({ dates: e.target.value })} placeholder="למשל 12–14.1.2027" data-testid="client-dates" />
              </Field>
              <Field label="כמות משתתפים">
                <input
                  className={input}
                  type="number"
                  min={1}
                  step={1}
                  inputMode="numeric"
                  value={q.participants ?? ""}
                  onChange={e => {
                    const n = toInt(e.target.value);
                    set({ participants: n != null && n >= 1 ? Math.min(9999, n) : null });
                  }}
                  placeholder="למשל 12"
                  dir="ltr"
                  style={{ textAlign: "right" }}
                  data-testid="client-participants"
                />
              </Field>
            </div>
          </section>

          <section className={card} aria-label="פריטים בהצעה" data-testid="quote-lines">
            <div className="mb-3 flex items-center justify-between gap-2">
              <h2 className="text-lg font-black">
                פריטים בהצעה <span className="text-sm font-bold text-[#64748B]">({q.lines.length})</span>
              </h2>
              <button type="button" onClick={() => setPickerOpen(true)} className="flex min-h-10 items-center gap-1.5 rounded-full px-4 text-sm font-black text-white lg:hidden" style={{ background: GRAD }} data-testid="open-picker">
                <Plus className="h-4 w-4" /> הוספת פריט
              </button>
            </div>
            {q.lines.length === 0 && (
              <p className="rounded-xl bg-[#F8FAFC] p-4 text-center text-sm font-bold text-[#64748B]">
                <span className="lg:hidden">עוד אין פריטים. לחצו על ״הוספת פריט״ ובחרו מהקטלוג או הוסיפו פריט חופשי.</span>
                <span className="hidden lg:inline">עוד אין פריטים. בחרו מוצרים מהקטלוג שבצד או הוסיפו פריט חופשי.</span>
              </p>
            )}
            {q.lines.length > 0 && (
              <div className="hidden grid-cols-[minmax(0,1fr)_120px_130px_110px_40px] gap-3 border-b border-[#E2E8F0] px-1 pb-2 text-xs font-black text-[#64748B] lg:grid">
                <span>פריט</span>
                <span className="text-center">כמות</span>
                <span className="text-center">מחיר ליחידה</span>
                <span className="text-center">סה״כ</span>
                <span />
              </div>
            )}
            <ul className="flex flex-col divide-y divide-[#F1F5F9]">
              {q.lines.map(l => (
                <LineRow
                  key={l.key}
                  line={l}
                  pick={l.itemId ? byId.get(l.itemId) : undefined}
                  agentPrice={l.itemId ? agentOf(l.itemId) : null}
                  onChange={p => setLine(l.key, p)}
                  onRemove={() => removeLine(l.key)}
                />
              ))}
            </ul>
            <CustomItem onAdd={addCustom} />
          </section>

          <section className={card} aria-label="הערות">
            <h2 className="mb-2 text-lg font-black">הערות להצעה</h2>
            <textarea className={`${input} min-h-[96px] resize-y`} value={q.notes} onChange={e => set({ notes: e.target.value })} placeholder="מה כלול, תנאי תשלום, תוקף ההצעה…" data-testid="quote-notes" />
          </section>

          <details className={card}>
            <summary className="cursor-pointer text-base font-black">פרטי מגיש ההצעה וכותרת</summary>
            <div className="mt-3 grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
              <Field label="כותרת ההצעה">
                <input className={input} value={q.title} onChange={e => set({ title: e.target.value })} />
              </Field>
              <Field label="שם הסוכן">
                <input className={input} value={q.agent.name} onChange={e => set({ agent: { ...q.agent, name: e.target.value } })} />
              </Field>
              <Field label="טלפון הסוכן">
                <input className={input} value={q.agent.phone} onChange={e => set({ agent: { ...q.agent, phone: e.target.value } })} dir="ltr" style={{ textAlign: "right" }} />
              </Field>
              <Field label="אימייל הסוכן">
                <input className={input} value={q.agent.email} onChange={e => set({ agent: { ...q.agent, email: e.target.value } })} dir="ltr" style={{ textAlign: "right" }} />
              </Field>
            </div>
          </details>

          {/* phone/tablet: summary card at the end too */}
          <section className={`${card} lg:hidden`} aria-label="סיכום">
            <Summary totals={totals} />
            <p className="mt-2 text-xs font-semibold text-[#64748B]">המייל נפתח באפליקציית המייל שלכם עם ההצעה בגוף ההודעה. כדי לצרף קובץ, הורידו קודם את קובץ ה-Word.</p>
          </section>
        </main>

        {/* desktop side column: summary + export, then catalog picker */}
        <aside className="hidden min-w-0 lg:block">
          <div className="sticky top-[76px] flex max-h-[calc(100dvh-92px)] flex-col gap-4">
            <section className={card} aria-label="סיכום וייצוא" data-testid="quote-summary">
              <Summary totals={totals} />
              <div className="mt-3">{exportBar(false)}</div>
              <p className="mt-2 text-xs font-semibold text-[#64748B]">המייל נפתח בתוכנת המייל שלכם עם ההצעה בגוף ההודעה. לצירוף קובץ, הורידו קודם את קובץ ה-Word וצרפו אותו.</p>
            </section>
            <section className={`${card} flex min-h-0 flex-1 flex-col`} aria-label="קטלוג">
              <Picker items={items} agentOf={agentOf} onPick={addCatalog} inLines={new Set(q.lines.map(l => l.itemId ?? ""))} />
            </section>
          </div>
        </aside>
      </div>

      {/* phone/tablet: sticky total + export */}
      <div className="fixed inset-x-0 bottom-0 z-30 border-t border-[#E2E8F0] bg-white/95 px-3 pt-2 backdrop-blur lg:hidden" style={{ paddingBottom: "max(0.5rem, env(safe-area-inset-bottom, 0px))" }}>
        <div className="mx-auto max-w-2xl">
          <div className="mb-2 flex items-baseline justify-between">
            <span className="text-sm font-black text-[#334155]">סה״כ{totals.missing ? ` · ${totals.missing} ללא מחיר` : ""}</span>
            <span className="text-xl font-black tabular-nums text-[#C2410C]" dir="ltr" data-testid="quote-total-mobile">{fmtILS(totals.sum)}</span>
          </div>
          {exportBar(true)}
        </div>
      </div>

      {/* phone/tablet: catalog picker sheet */}
      {pickerOpen && (
        <div className="fixed inset-0 z-50 flex flex-col bg-black/40 lg:hidden" role="dialog" aria-label="הוספת פריט מהקטלוג" onClick={() => setPickerOpen(false)}>
          <div className="mt-auto flex h-[88dvh] flex-col rounded-t-3xl bg-white p-4" onClick={e => e.stopPropagation()} style={{ paddingBottom: "max(1rem, env(safe-area-inset-bottom, 0px))" }}>
            <div className="mb-2 flex items-center justify-between">
              <h2 className="text-lg font-black">הוספה מהקטלוג</h2>
              <button type="button" onClick={() => setPickerOpen(false)} aria-label="סגירה" className="flex h-10 items-center gap-1 rounded-full bg-[#F1F5F9] px-3 text-sm font-extrabold">
                <Check className="h-4 w-4" /> סיום
              </button>
            </div>
            <Picker items={items} agentOf={agentOf} onPick={addCatalog} inLines={new Set(q.lines.map(l => l.itemId ?? ""))} />
          </div>
        </div>
      )}

      {toast && (
        <div className="pointer-events-none fixed inset-x-0 bottom-36 z-[60] flex justify-center px-4 lg:bottom-8" aria-live="polite">
          <span className="rounded-full bg-[#0F172A] px-4 py-2 text-sm font-bold text-white shadow-lg">{toast}</span>
        </div>
      )}
    </div>
  );
}

function Field({ label, hint, children }: { label: string; hint?: string; children: React.ReactNode }) {
  return (
    <label className="flex min-w-0 flex-col gap-1">
      <span className="text-xs font-black text-[#475569]">{label}</span>
      {children}
      {hint && <span className="text-xs font-bold text-[#DC2626]">{hint}</span>}
    </label>
  );
}

function Summary({ totals }: { totals: ReturnType<typeof quoteTotals> }) {
  return (
    <div>
      <div className="flex items-baseline justify-between gap-2">
        <span className="text-base font-black">סה״כ להצעה</span>
        <span className="text-3xl font-black tabular-nums text-[#C2410C]" dir="ltr" data-testid="quote-total">{fmtILS(totals.sum)}</span>
      </div>
      <p className="mt-1 text-xs font-bold text-[#64748B]">
        {totals.count} פריטים{totals.missing ? ` · ${totals.missing} עדיין בלי מחיר (לא נכללים בסה״כ)` : ""}
      </p>
    </div>
  );
}

function LineRow({
  line,
  pick,
  agentPrice,
  onChange,
  onRemove,
}: {
  line: QuoteLine;
  pick?: CatalogPick;
  agentPrice: number | null;
  onChange: (p: Partial<QuoteLine>) => void;
  onRemove: () => void;
}) {
  const total = lineTotal(line);
  const qty = (
    <div className="flex items-center justify-center gap-1" data-testid="line-qty">
      <button type="button" aria-label="פחות" onClick={() => onChange({ qty: Math.max(1, line.qty - 1) })} className="flex h-9 w-9 items-center justify-center rounded-lg bg-[#F1F5F9]">
        <Minus className="h-4 w-4" />
      </button>
      <input
        value={line.qty}
        onChange={e => onChange({ qty: Math.max(1, Math.min(9999, toInt(e.target.value) ?? 1)) })}
        inputMode="numeric"
        aria-label="כמות"
        className="h-9 w-12 rounded-lg bg-[#F8FAFC] text-center text-base font-black tabular-nums outline-none ring-1 ring-[#E2E8F0] focus:ring-2 focus:ring-[#F95C19]"
      />
      <button type="button" aria-label="עוד" onClick={() => onChange({ qty: Math.min(9999, line.qty + 1) })} className="flex h-9 w-9 items-center justify-center rounded-lg bg-[#F1F5F9]">
        <Plus className="h-4 w-4" />
      </button>
    </div>
  );
  const price = (
    <label className="flex items-center gap-1 rounded-lg bg-[#F8FAFC] px-2 ring-1 ring-[#E2E8F0] focus-within:ring-2 focus-within:ring-[#F95C19]">
      <span className="text-sm font-black text-[#64748B]">₪</span>
      <input
        value={line.price ?? ""}
        onChange={e => onChange({ price: toInt(e.target.value) })}
        inputMode="numeric"
        placeholder="מחיר"
        aria-label="מחיר ליחידה"
        data-testid="line-price"
        className="h-9 w-full min-w-0 bg-transparent text-base font-black tabular-nums outline-none placeholder:text-[#94A3B8]"
        dir="ltr"
      />
    </label>
  );
  return (
    <li className="py-3" data-testid="quote-line">
      <div className="grid grid-cols-[minmax(0,1fr)_auto] gap-x-3 gap-y-2 lg:grid-cols-[minmax(0,1fr)_120px_130px_110px_40px] lg:items-center">
        <div className="flex min-w-0 items-start gap-3">
          {pick?.thumb ? <img src={pick.thumb} alt="" className="h-12 w-12 shrink-0 rounded-xl object-cover" /> : <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-[#FFF1E8] text-[#C2410C]"><PencilLine className="h-5 w-5" /></span>}
          <div className="min-w-0 flex-1">
            <input value={line.name} onChange={e => onChange({ name: e.target.value })} aria-label="שם הפריט" className="w-full min-w-0 rounded-md bg-transparent text-[15px] font-extrabold leading-snug outline-none focus:bg-[#F8FAFC] focus:ring-1 focus:ring-[#E2E8F0]" />
            {goldGiftLine(line) && <p className="mt-1 text-sm font-semibold leading-snug text-[#0F172A]" data-testid="gold-gift-line">{goldGiftLine(line)}</p>}
            <div className="mt-0.5 flex flex-wrap items-center gap-x-2 gap-y-0.5 text-xs font-bold text-[#64748B]">
              {pick ? <a href={pick.href} target="_blank" rel="noreferrer" className="text-[#2979FF]">{pick.cat || "בקטלוג"}</a> : <span>פריט חופשי</span>}
              {agentPrice != null && <span className="text-[#C2410C]">מחיר סוכן {fmtAgentShekel(agentPrice)}</span>}
            </div>
            {line.itemId && (
              <label className="mt-1.5 flex flex-col gap-1">
                <span className="text-[11px] font-black text-[#475569]">הערות פריט</span>
                <textarea
                  value={line.note}
                  onChange={e => onChange({ note: e.target.value.slice(0, 500) })}
                  rows={2}
                  placeholder="למשל: limited to X people"
                  aria-label="הערות פריט"
                  data-testid="item-note"
                  className="w-full resize-y rounded-lg bg-[#F8FAFC] px-2 py-1.5 text-sm font-semibold outline-none ring-1 ring-[#E2E8F0] focus:ring-2 focus:ring-[#F95C19]"
                />
              </label>
            )}
          </div>
        </div>
        <button type="button" onClick={onRemove} aria-label="הסרה מההצעה" className="flex h-9 w-9 items-center justify-center self-start rounded-lg text-[#94A3B8] hover:bg-[#FEF2F2] hover:text-[#DC2626] lg:order-last lg:self-center">
          <Trash2 className="h-4 w-4" />
        </button>
        {/* phone: qty / price / total on one row */}
        <div className="col-span-2 grid grid-cols-[auto_minmax(0,1fr)_auto] items-center gap-2 lg:contents">
          {qty}
          {price}
          <span className="min-w-[72px] text-left text-base font-black tabular-nums lg:text-center" dir="ltr" data-testid="line-total">
            {total == null ? <span className="text-sm text-[#94A3B8]">—</span> : fmtILS(total)}
          </span>
        </div>
      </div>
    </li>
  );
}

function CustomItem({ onAdd }: { onAdd: (name: string, price: number | null, qty: number) => void }) {
  const [name, setName] = useState("");
  const [price, setPrice] = useState("");
  const [qty, setQty] = useState("1");
  const ref = useRef<HTMLInputElement>(null);
  const add = () => {
    if (!name.trim()) return ref.current?.focus();
    onAdd(name.trim(), toInt(price), Math.max(1, toInt(qty) ?? 1));
    setName("");
    setPrice("");
    setQty("1");
    ref.current?.focus();
  };
  return (
    <div className="mt-3 rounded-xl border border-dashed border-[#CBD5E1] p-3" data-testid="custom-item">
      <p className="mb-2 text-sm font-black text-[#334155]">פריט חופשי (לא מהקטלוג)</p>
      <div className="grid grid-cols-[minmax(0,1fr)_72px_100px] gap-2 lg:grid-cols-[minmax(0,1fr)_90px_130px_auto]">
        <input ref={ref} className={`${input} col-span-3 lg:col-span-1`} value={name} onChange={e => setName(e.target.value)} onKeyDown={e => e.key === "Enter" && add()} placeholder="למשל: הסעה מהשדה, מדריך צמוד…" data-testid="custom-name" />
        <input className={input} value={qty} onChange={e => setQty(e.target.value)} inputMode="numeric" aria-label="כמות" placeholder="כמות" data-testid="custom-qty" />
        <input className={input} value={price} onChange={e => setPrice(e.target.value)} onKeyDown={e => e.key === "Enter" && add()} inputMode="numeric" placeholder="₪ ליחידה" aria-label="מחיר ליחידה" data-testid="custom-price" />
        <button type="button" onClick={add} className="flex min-h-11 items-center justify-center gap-1 rounded-xl bg-[#0F172A] px-4 text-sm font-black text-white" data-testid="custom-add">
          <Plus className="h-4 w-4" /> הוספה
        </button>
      </div>
    </div>
  );
}

function Picker({
  items,
  agentOf,
  onPick,
  inLines,
}: {
  items: CatalogPick[];
  agentOf: (id: string) => number | null;
  onPick: (i: CatalogPick) => void;
  inLines: Set<string>;
}) {
  const [term, setTerm] = useState("");
  const [cat, setCat] = useState("");
  const cats = useMemo(() => {
    const m = new Map<string, number>();
    items.forEach(i => i.cat && m.set(i.cat, (m.get(i.cat) ?? 0) + 1));
    return Array.from(m.entries()).sort((a, b) => b[1] - a[1]).map(e => e[0]);
  }, [items]);
  const query = norm(term.trim());
  const shown = useMemo(() => {
    let list = items;
    if (cat) list = list.filter(i => i.cat === cat);
    if (query) list = list.filter(i => norm(`${i.name} ${i.short} ${i.cat}`).includes(query));
    return list.slice(0, 80);
  }, [items, cat, query]);
  return (
    <div className="flex min-h-0 flex-1 flex-col gap-2" data-testid="quote-picker">
      <h2 className="hidden text-lg font-black lg:block">הוספה מהקטלוג</h2>
      <label className="flex items-center gap-2 rounded-xl bg-[#F8FAFC] px-3 py-2 ring-1 ring-[#E2E8F0] focus-within:ring-2 focus-within:ring-[#F95C19]">
        <Search className="h-5 w-5 shrink-0 text-[#94A3B8]" />
        <input value={term} onChange={e => setTerm(e.target.value)} placeholder="חיפוש מוצר בקטלוג" className="min-w-0 flex-1 bg-transparent text-base font-semibold outline-none placeholder:text-[#94A3B8]" data-testid="picker-search" />
        {term && (
          <button type="button" onClick={() => setTerm("")} aria-label="ניקוי" className="rounded-full p-1 text-[#64748B]">
            <X className="h-4 w-4" />
          </button>
        )}
      </label>
      <select value={cat} onChange={e => setCat(e.target.value)} className="rounded-xl bg-white px-3 py-2 text-sm font-bold ring-1 ring-[#E2E8F0]" aria-label="קטגוריה">
        <option value="">כל הקטגוריות ({items.length})</option>
        {cats.map(c => (
          <option key={c} value={c}>
            {c}
          </option>
        ))}
      </select>
      <ul className="-mx-1 min-h-0 flex-1 overflow-y-auto px-1">
        {shown.map(i => {
          const a = agentOf(i.id);
          const added = inLines.has(i.id);
          return (
            <li key={i.id}>
              <button type="button" onClick={() => onPick(i)} className="flex w-full items-center gap-3 rounded-xl p-2 text-right hover:bg-[#F8FAFC] active:bg-[#FFF1E8]" data-testid="picker-item">
                {i.thumb ? <img src={i.thumb} alt="" loading="lazy" className="h-12 w-12 shrink-0 rounded-lg object-cover" /> : <span className="h-12 w-12 shrink-0 rounded-lg bg-[#F1F5F9]" />}
                <span className="flex min-w-0 flex-1 flex-col">
                  <span className="text-sm font-extrabold leading-snug">{i.name}</span>
                  <span className="truncate text-xs font-semibold text-[#94A3B8]">{i.cat}</span>
                </span>
                <span className="shrink-0 text-sm font-black tabular-nums text-[#C2410C]" dir="ltr" data-testid="picker-agent-price">
                  {a != null ? fmtAgentShekel(a) : <span className="text-xs text-[#94A3B8]">בהצעה</span>}
                </span>
                <span className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-full ${added ? "bg-[#DCFCE7] text-[#16A34A]" : "bg-[#FFF1E8] text-[#C2410C]"}`}>
                  {added ? <Check className="h-4 w-4" /> : <Plus className="h-4 w-4" />}
                </span>
              </button>
            </li>
          );
        })}
        {!shown.length && <li className="p-4 text-center text-sm font-bold text-[#64748B]">לא נמצאו מוצרים</li>}
      </ul>
    </div>
  );
}
