"use client";

import { useEffect, useState } from "react";
import { FileText } from "lucide-react";

interface Quote {
  id: string;
  agentName: string;
  agentPhone: string | null;
  agentEmail: string | null;
  format: string;
  packageUrl: string;
  groupType: string | null;
  tier: string | null;
  people: string | null;
  dates: string | null;
  days: string | null;
  hours: string | null;
  itemCount: number;
  totalFixed: number;
  agentCode: string | null;
  priceList: number | null;
  createdAt: string;
}

const when = (iso: string) =>
  new Date(iso).toLocaleString("he-IL", { timeZone: "Asia/Jerusalem", day: "2-digit", month: "2-digit", hour: "2-digit", minute: "2-digit" });

/** Logged-in list of quote requests made by travel agents in "הרכיבו חבילה". */
export default function PackageQuotesPage() {
  const [quotes, setQuotes] = useState<Quote[] | null>(null);
  const [error, setError] = useState(false);
  useEffect(() => {
    fetch("/api/package-quotes", { cache: "no-store" })
      .then(r => (r.ok ? r.json() : Promise.reject()))
      .then(d => setQuotes(d.quotes))
      .catch(() => setError(true));
  }, []);
  return (
    <div className="mx-auto flex w-full max-w-3xl flex-col gap-3 pb-10" dir="rtl">
      <h1 className="text-2xl font-extrabold text-[#0F172A]">בקשות הצעת מחיר מסוכנים</h1>
      <p className="text-sm font-medium text-[#64748B]">כל בקשה שסוכן הוריד כקובץ מ״הרכיבו חבילה״, מהחדשה לישנה. שעון ישראל.</p>
      {error && <p className="text-sm font-bold text-[#DC2626]">לא הצלחתי לטעון את הרשימה.</p>}
      {quotes && quotes.length === 0 && <p className="text-sm font-bold text-[#64748B]">עוד אין בקשות.</p>}
      {quotes?.map(q => (
        <article key={q.id} className="flex flex-col gap-1 rounded-2xl bg-white p-3 shadow-sm ring-1 ring-[#E2E8F0]">
          <div className="flex items-center justify-between gap-2">
            <span className="text-base font-black text-[#0F172A]">{q.agentName}</span>
            <span className="flex items-center gap-1 rounded-full bg-[#FFF7ED] px-2 py-0.5 text-xs font-black text-[#C2410C]">
              <FileText className="h-3.5 w-3.5" /> {q.format === "pdf" ? "PDF" : "Word"}
            </span>
          </div>
          <div className="flex flex-wrap gap-x-3 text-sm font-semibold text-[#334155]">
            {q.agentPhone && <a href={`tel:${q.agentPhone}`} dir="ltr" className="text-[#2979FF]">{q.agentPhone}</a>}
            {q.agentEmail && <a href={`mailto:${q.agentEmail}`} dir="ltr" className="text-[#2979FF]">{q.agentEmail}</a>}
            {q.agentCode && <span className="text-[#C2410C]">קוד <span dir="ltr">{q.agentCode}</span> · {q.priceList === 3 ? "מחיר סוכן" : q.priceList === 2 ? "מחיר לקוח" : "מחיר צרכן"}</span>}
          </div>
          <p className="text-xs font-semibold text-[#64748B]">
            {[q.groupType, q.tier, q.people && `${q.people} אנשים`, q.dates, q.days, q.hours].filter(Boolean).join(" · ")}
          </p>
          <div className="flex items-center justify-between gap-2 text-xs font-bold text-[#64748B]">
            <span>{when(q.createdAt)} · {q.itemCount} פריטים · ₪{q.totalFixed.toLocaleString("en-US")}{q.agentCode ? "" : " במחירים קבועים"}</span>
            <a href={q.packageUrl} target="_blank" rel="noopener noreferrer" className="shrink-0 text-[#F95C19] underline">לחבילה</a>
          </div>
        </article>
      ))}
    </div>
  );
}
