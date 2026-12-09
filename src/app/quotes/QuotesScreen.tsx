"use client";

import React, { useEffect, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { FileText, FolderOpen, Plus, Search } from "lucide-react";
import QuoteBuilder, { type CatalogPick } from "./QuoteBuilder";
import { emptyDraft, fmtILS, type QuoteDraft, type QuoteParty } from "./quoteExport";

interface Row {
  id: string;
  status: "draft" | "saved";
  title: string;
  clientName: string;
  clientPhone: string;
  dates: string;
  itemCount: number;
  total: number;
  preview: string;
  updatedAt: string;
}

const when = (iso: string) =>
  new Date(iso).toLocaleString("he-IL", { timeZone: "Asia/Jerusalem", day: "2-digit", month: "2-digit", hour: "2-digit", minute: "2-digit" });

const LOCAL = "mym-quote-builder-v1";

export default function QuotesScreen({
  items,
  me,
  catalogHref,
}: {
  items: CatalogPick[];
  me: QuoteParty;
  catalogHref: string;
}) {
  const params = useSearchParams();
  const id = params.get("id");
  if (id) return <QuoteBuilder items={items} me={me} catalogHref={catalogHref} recordId={id} />;
  return <QuotesFolder me={me} />;
}

function QuotesFolder({ me }: { me: QuoteParty }) {
  const router = useRouter();
  const [q, setQ] = useState("");
  const [rows, setRows] = useState<Row[] | null>(null);
  const [err, setErr] = useState("");

  const load = (query: string) => {
    fetch(`/api/agent-quotes?q=${encodeURIComponent(query)}`, { cache: "no-store", credentials: "same-origin" })
      .then(r => (r.ok ? r.json() : Promise.reject(new Error(String(r.status)))))
      .then(d => {
        setRows(d.quotes || []);
        setErr("");
      })
      .catch(() => setErr("לא נשמר החיבור לתיקייה. רעננו את העמוד."));
  };

  useEffect(() => {
    let cancel = false;
    (async () => {
      try {
        const raw = localStorage.getItem(LOCAL);
        if (raw) {
          const parsed = JSON.parse(raw) as QuoteDraft | { draft?: QuoteDraft };
          const draft = parsed && "lines" in parsed ? parsed : parsed.draft;
          if (draft && Array.isArray(draft.lines) && draft.lines.length) {
            await fetch("/api/agent-quotes", {
              method: "POST",
              credentials: "same-origin",
              headers: { "Content-Type": "application/json" },
              body: JSON.stringify({ draft, status: "draft" }),
            });
          }
          localStorage.removeItem(LOCAL);
        }
      } catch { /* ignore a bad local copy */ }
      if (!cancel) load("");
    })();
    return () => { cancel = true; };
  }, []);

  useEffect(() => {
    const t = setTimeout(() => load(q), 200);
    return () => clearTimeout(t);
  }, [q]);

  const create = async () => {
    const r = await fetch("/api/agent-quotes", {
      method: "POST",
      credentials: "same-origin",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ draft: emptyDraft(me), status: "draft" }),
    });
    const d = await r.json().catch(() => null);
    if (r.ok && d?.quote?.id) router.push(`/quotes?id=${d.quote.id}`);
    else setErr("לא נשמר. נסו שוב.");
  };

  return (
    <div className="min-h-[100dvh] bg-[#F8FAFC] font-heebo text-[#0F172A]" dir="rtl" data-testid="quotes-list">
      <div className="mx-auto flex w-full max-w-3xl flex-col gap-4 px-3 py-4">
        <div className="flex items-center justify-between gap-2">
          <h1 className="text-2xl font-black">הצעות מחיר</h1>
          <button type="button" onClick={create} data-testid="quote-create" className="flex min-h-11 items-center gap-1 rounded-full px-4 text-sm font-black text-white" style={{ background: "linear-gradient(135deg, #FF8A00 0%, #FF4D00 48%, #FF2D55 100%)" }}>
            <Plus className="h-4 w-4" /> הצעה חדשה
          </button>
        </div>
        <label className="flex items-center gap-2 rounded-2xl bg-white px-4 py-3 shadow-sm ring-1 ring-[#E2E8F0] focus-within:ring-2 focus-within:ring-[#F95C19]" data-testid="quotes-search-banner">
          <Search className="h-5 w-5 text-[#94A3B8]" />
          <input value={q} onChange={e => setQ(e.target.value)} placeholder="חיפוש בתיקייה לפי שם, טלפון, פריט, הערות או תאריך" className="min-w-0 flex-1 bg-transparent text-base font-semibold outline-none" data-testid="quotes-search" />
        </label>
        <section className="flex flex-col gap-2 rounded-3xl bg-white p-3 shadow-sm ring-1 ring-[#E2E8F0]" data-testid="quotes-folder">
          <h2 className="flex items-center gap-2 px-1 text-lg font-black text-[#0F172A]">
            <FolderOpen className="h-5 w-5 text-[#F95C19]" /> תיקיית הצעות מחיר
          </h2>
          <p className="px-1 text-xs font-semibold text-[#64748B]">כל ההצעות שסיימתם וכל הטיוטות. טיוטה נשמרת אוטומטית גם אם יוצאים באמצע.</p>
          {err && <p className="px-1 text-sm font-bold text-[#DC2626]">{err}</p>}
          {rows && rows.length === 0 && <p className="px-1 py-6 text-center text-sm font-bold text-[#64748B]">התיקייה ריקה{q ? " — אין התאמה לחיפוש" : ""}.</p>}
          {rows?.map(row => (
            <button key={row.id} type="button" onClick={() => router.push(`/quotes?id=${row.id}`)} data-testid="saved-quote" data-status={row.status} className="flex flex-col gap-1 rounded-2xl bg-[#F8FAFC] p-3 text-right ring-1 ring-[#E2E8F0]">
              <span className="flex items-center justify-between gap-2">
                <span className="truncate text-base font-black">{row.clientName || row.title || "הצעה בלי שם"}</span>
                {row.status === "draft" && <span className="shrink-0 rounded-full bg-[#7C3AED] px-2 py-0.5 text-[11px] font-black text-white" data-testid="draft-badge">טיוטה</span>}
              </span>
              <span className="text-xs font-bold text-[#64748B]">
                {when(row.updatedAt)}
                {row.clientPhone ? ` · ${row.clientPhone}` : ""}
                {row.dates ? ` · ${row.dates}` : ""}
              </span>
              <span className="flex items-center justify-between text-xs font-bold text-[#475569]">
                <span className="flex items-center gap-1"><FileText className="h-3.5 w-3.5" /> {row.preview || `${row.itemCount} פריטים`}</span>
                <span dir="ltr">{fmtILS(row.total)}</span>
              </span>
            </button>
          ))}
        </section>
      </div>
    </div>
  );
}
