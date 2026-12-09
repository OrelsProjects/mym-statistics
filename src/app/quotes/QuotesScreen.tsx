"use client";

import React, { useEffect, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { FileText, Plus, Search } from "lucide-react";
import QuoteBuilder, { type CatalogPick } from "./QuoteBuilder";
import { emptyDraft, fmtILS, type QuoteParty } from "./quoteExport";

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

export default function QuotesScreen({
  items,
  me,
  catalogHref,
  canSave,
}: {
  items: CatalogPick[];
  me: QuoteParty;
  catalogHref: string;
  canSave: boolean;
}) {
  const params = useSearchParams();
  const id = params.get("id");
  if (!canSave || id) return <QuoteBuilder items={items} me={me} catalogHref={catalogHref} recordId={canSave ? id : null} />;
  return <QuotesHome me={me} />;
}

function QuotesHome({ me }: { me: QuoteParty }) {
  const router = useRouter();
  const [q, setQ] = useState("");
  const [rows, setRows] = useState<Row[] | null>(null);
  const [err, setErr] = useState(false);

  useEffect(() => {
    const t = setTimeout(() => {
      fetch(`/api/agent-quotes?q=${encodeURIComponent(q)}`, { cache: "no-store", credentials: "same-origin" })
        .then(r => (r.ok ? r.json() : Promise.reject()))
        .then(d => {
          setRows(d.quotes || []);
          setErr(false);
        })
        .catch(() => setErr(true));
    }, 200);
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
  };

  return (
    <div className="min-h-[100dvh] bg-[#F8FAFC] font-heebo text-[#0F172A]" dir="rtl" data-testid="quotes-list">
      <div className="mx-auto flex w-full max-w-3xl flex-col gap-3 px-3 py-4">
        <div className="flex items-center justify-between gap-2">
          <h1 className="text-2xl font-black">הצעות מחיר</h1>
          <button type="button" onClick={create} data-testid="quote-create" className="flex min-h-11 items-center gap-1 rounded-full px-4 text-sm font-black text-white" style={{ background: "linear-gradient(135deg, #FF8A00 0%, #FF4D00 48%, #FF2D55 100%)" }}>
            <Plus className="h-4 w-4" /> הצעה חדשה
          </button>
        </div>
        <label className="flex items-center gap-2 rounded-xl bg-white px-3 py-2 ring-1 ring-[#E2E8F0] focus-within:ring-2 focus-within:ring-[#F95C19]">
          <Search className="h-5 w-5 text-[#94A3B8]" />
          <input value={q} onChange={e => setQ(e.target.value)} placeholder="חיפוש לפי שם, טלפון, פריט, הערות או תאריך" className="min-w-0 flex-1 bg-transparent text-base font-semibold outline-none" data-testid="quotes-search" />
        </label>
        {err && <p className="text-sm font-bold text-[#DC2626]">לא הצלחתי לטעון את ההצעות.</p>}
        {rows && rows.length === 0 && <p className="text-sm font-bold text-[#64748B]">אין עדיין הצעות{q ? " שמתאימות לחיפוש" : ""}.</p>}
        {rows?.map(row => (
          <button key={row.id} type="button" onClick={() => router.push(`/quotes?id=${row.id}`)} data-testid="saved-quote" data-status={row.status} className="flex flex-col gap-1 rounded-2xl bg-white p-3 text-right shadow-sm ring-1 ring-[#E2E8F0]">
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
      </div>
    </div>
  );
}
