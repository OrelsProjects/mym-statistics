"use client";

import { useEffect, useState } from "react";
import { ChevronDown, FileText } from "lucide-react";
import { lodgingReference } from "@/app/(content)/deepsiam/lodgingReference";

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
  requesterType: string | null;
  priceList: number | null;
  createdAt: string;
  viewedAt: string | null;
  items?: { id?: string; name?: string; price?: number | null; note?: string }[];
}

const when = (iso: string) =>
  new Date(iso).toLocaleString("he-IL", { timeZone: "Asia/Jerusalem", day: "2-digit", month: "2-digit", hour: "2-digit", minute: "2-digit" });

const isLodging = (q: Quote) => q.format === "lodging";

const announceUnread = (n: number) =>
  window.dispatchEvent(new CustomEvent("package-quotes-unread", { detail: n }));

/** Logged-in list of quote requests made by travel agents in "הרכיבו חבילה". Opening a request marks it as viewed. */
export default function PackageQuotesPage() {
  const [quotes, setQuotes] = useState<Quote[] | null>(null);
  const [error, setError] = useState(false);
  const [openId, setOpenId] = useState<string | null>(null);

  useEffect(() => {
    fetch("/api/package-quotes", { cache: "no-store" })
      .then(r => (r.ok ? r.json() : Promise.reject()))
      .then(d => setQuotes(d.quotes))
      .catch(() => setError(true));
  }, []);

  const openQuote = async (q: Quote) => {
    const closing = openId === q.id;
    setOpenId(closing ? null : q.id);
    if (closing || q.viewedAt) return;
    setQuotes(list => (list ?? []).map(x => (x.id === q.id ? { ...x, viewedAt: new Date().toISOString() } : x)));
    try {
      const r = await fetch("/api/package-quotes", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ id: q.id }),
      });
      const d = await r.json().catch(() => null);
      if (r.ok && typeof d?.unread === "number") announceUnread(d.unread);
      else window.dispatchEvent(new Event("package-quotes-unread"));
    } catch {
      window.dispatchEvent(new Event("package-quotes-unread"));
    }
  };

  return (
    <div className="mx-auto flex w-full max-w-3xl flex-col gap-3 pb-10" dir="rtl">
      <h1 className="text-2xl font-extrabold text-[#0F172A]">בקשות הצעת מחיר מסוכנים</h1>
      <p className="text-sm font-medium text-[#64748B]">כל בקשה שסוכן הוריד כקובץ מ״הרכיבו חבילה״, מהחדשה לישנה. שעון ישראל. בקשה חדשה מסומנת בסגול עד שפותחים אותה.</p>
      {error && <p className="text-sm font-bold text-[#DC2626]">לא הצלחתי לטעון את הרשימה.</p>}
      {quotes && quotes.length === 0 && <p className="text-sm font-bold text-[#64748B]">עוד אין בקשות.</p>}
      {quotes?.map(q => {
        const open = openId === q.id;
        const fresh = !q.viewedAt;
        const lodging = isLodging(q);
        return (
          <article
            key={q.id}
            data-testid="quote-row"
            data-viewed={fresh ? "new" : "opened"}
            className={`flex flex-col gap-1 rounded-2xl bg-white p-3 shadow-sm ring-1 ${fresh ? "ring-[#7C3AED]/60" : "ring-[#E2E8F0]"}`}
          >
            <button
              type="button"
              onClick={() => openQuote(q)}
              className="flex w-full items-center justify-between gap-2 text-right"
              aria-expanded={open}
            >
              <span className="flex min-w-0 items-center gap-2">
                {fresh && (
                  <span className="shrink-0 rounded-full bg-[#7C3AED] px-2 py-0.5 text-[11px] font-black text-white">חדש</span>
                )}
                <span className="truncate text-base font-black text-[#0F172A]">{q.agentName}</span>
              </span>
              <span className="flex shrink-0 items-center gap-1.5">
                <span className="flex items-center gap-1 rounded-full bg-[#FFF7ED] px-2 py-0.5 text-xs font-black text-[#C2410C]">
                  <FileText className="h-3.5 w-3.5" /> {lodging ? "לינה" : q.format === "pdf" ? "PDF" : "Word"}
                </span>
                <ChevronDown className={`h-4 w-4 text-[#94A3B8] transition-transform ${open ? "rotate-180" : ""}`} />
              </span>
            </button>
            <p className="text-xs font-bold text-[#475569]" data-testid="quote-agent-line">
              {lodging ? <b className="text-[#2E5763]">בקשת לינה</b> : q.requesterType === "visitor" ? <b className="text-[#7C3AED]">מבקר (ללא קוד סוכן)</b> : q.agentCode ? <>סוכן · קוד <span dir="ltr">{q.agentCode}</span></> : "ללא קוד סוכן (בקשה ישנה)"}
              {q.agentPhone && <> · <span dir="ltr">{q.agentPhone}</span></>}
            </p>
            <p className="text-xs font-bold text-[#64748B]">
              {lodging
                ? `${when(q.createdAt)} · ${q.dates ?? ""} · ${q.days ?? ""} לילות · ${lodgingReference(q.id)}`
                : <>{when(q.createdAt)} · {q.itemCount} פריטים · ₪{q.totalFixed.toLocaleString("en-US")}{q.agentCode ? "" : " במחירי האתר"}</>}
            </p>
            {open && (
              <div className="mt-1 flex flex-col gap-1 border-t border-[#E2E8F0] pt-2">
                <div className="flex flex-col gap-0.5 rounded-xl bg-[#FFF7ED] p-2 text-sm font-semibold text-[#334155]" data-testid="quote-agent-details">
                  <span className="text-xs font-black text-[#C2410C]">{lodging ? "בקשת לינה" : q.requesterType === "visitor" ? "מבקר (ללא קוד סוכן)" : "פרטי הסוכן"}</span>
                  <span>שם: <b>{q.agentName}</b></span>
                  {q.requesterType === "visitor" ? (
                    <>
                      <span>טלפון נייד: <b dir="ltr">{q.agentPhone}</b></span>
                      {q.agentEmail && <span>מייל: <b dir="ltr">{q.agentEmail}</b></span>}
                    </>
                  ) : (
                    <span>קוד סוכן: {q.agentCode ? <b dir="ltr">{q.agentCode}</b> : "אין (בקשה ישנה)"}</span>
                  )}
                </div>
                <div className="flex flex-wrap gap-x-3 text-sm font-semibold text-[#334155]">
                  {q.agentPhone && <a href={`tel:${q.agentPhone}`} dir="ltr" className="text-[#2979FF]">{q.agentPhone}</a>}
                  {q.agentEmail && <a href={`mailto:${q.agentEmail}`} dir="ltr" className="text-[#2979FF]">{q.agentEmail}</a>}
                  {q.agentCode && <span className="text-[#C2410C]">{q.priceList === 3 ? "מחיר סוכן" : q.priceList === 2 ? "מחיר לקוח" : "מחיר צרכן"}</span>}
                </div>
                <p className="text-xs font-semibold text-[#64748B]">
                  {lodging
                    ? [q.groupType, q.tier, q.people, q.dates, q.days && `${q.days} לילות`].filter(Boolean).join(" · ")
                    : [q.groupType, q.tier, q.people && `${q.people} אנשים`, q.dates, q.days, q.hours].filter(Boolean).join(" · ")}
                </p>
                {Array.isArray(q.items) && q.items.length > 0 && (
                  <ul className="flex flex-col gap-1" data-testid="quote-items">
                    {q.items.map((item, i) => (
                      <li key={item.id || i} className="rounded-lg bg-[#F8FAFC] px-2 py-1.5 text-sm">
                        <span className="font-extrabold text-[#0F172A]">{item.name}</span>
                        {item.price != null && <span className="font-black text-[#C2410C]" dir="ltr"> · ₪{item.price.toLocaleString("en-US")}</span>}
                        {item.note?.trim() && <p className="mt-0.5 whitespace-pre-wrap text-xs font-semibold text-[#334155]" data-testid="request-item-note">{lodging ? item.note : `הערות פריט: ${item.note}`}</p>}
                      </li>
                    ))}
                  </ul>
                )}
                {lodging && <p className="text-xs font-black text-[#2E5763]" dir="ltr">{lodgingReference(q.id)}</p>}
                <a href={q.packageUrl} target="_blank" rel="noopener noreferrer" className="self-start text-xs font-bold text-[#F95C19] underline">{lodging ? "למודול ההזמנה" : "לחבילה"}</a>
              </div>
            )}
          </article>
        );
      })}
    </div>
  );
}
