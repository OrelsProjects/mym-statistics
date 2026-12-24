"use client";

import { useEffect, useMemo, useState } from "react";
import { createPortal } from "react-dom";
import { Check, Search } from "lucide-react";
import { PricelistShareButton } from "@/components/pricelists/PricelistShareButton";
import { ALL_PRICELIST_SHARE_TARGETS } from "@/lib/pricelistShare";

interface Row {
  id: string;
  name: string;
  cat: string;
  deeptours: boolean;
  catalogPrice: string | null;
  level: string | null;
  thumb: string | null;
  consumer: number | null;
  client: number | null;
  agent: number | null;
}
type Field = "consumer" | "client" | "agent";
const FIELDS: { key: Field; n: number; label: string; color: string }[] = [
  { key: "consumer", n: 1, label: "צרכן", color: "#16A34A" },
  { key: "client", n: 2, label: "לקוח", color: "#2563EB" },
  { key: "agent", n: 3, label: "סוכן", color: "#C2410C" },
];
type Draft = Record<Field, string>;
const toDraft = (r: Row): Draft => ({ consumer: r.consumer?.toString() ?? "", client: r.client?.toString() ?? "", agent: r.agent?.toString() ?? "" });
const valid = (v: string) => v.trim() === "" || /^\d{1,7}$/.test(v.trim());
const FILTERS = [
  { key: "all", label: "הכל" },
  { key: "set", label: "עם מחירון" },
  { key: "missing", label: "בלי מחיר צרכן" },
  { key: "deeptours", label: "DeepTours" },
] as const;

/** Owner only: Itzik's three price lists per agents'-catalog item. Only list 1 (consumer) is ever shown publicly. */
export default function CatalogPricesPage() {
  const [rows, setRows] = useState<Row[] | null>(null);
  const [error, setError] = useState<"" | "forbidden" | "load">("");
  const [q, setQ] = useState("");
  const [filter, setFilter] = useState<(typeof FILTERS)[number]["key"]>("all");
  const [drafts, setDrafts] = useState<Record<string, Draft>>({});
  const [state, setState] = useState<Record<string, "saving" | "saved" | "error">>({});
  const [confirm, setConfirm] = useState<Row | null>(null);
  const [removing, setRemoving] = useState(false);
  const [removeErr, setRemoveErr] = useState("");

  useEffect(() => {
    fetch("/api/catalog-prices", { cache: "no-store" })
      .then(r => (r.status === 403 ? Promise.reject("forbidden") : r.ok ? r.json() : Promise.reject("load")))
      .then(d => setRows(d.items))
      .catch(e => setError(e === "forbidden" ? "forbidden" : "load"));
  }, []);

  const shown = useMemo(() => {
    const t = q.trim().toLowerCase();
    return (rows ?? []).filter(r => {
      if (t && !`${r.name} ${r.cat}`.toLowerCase().includes(t)) return false;
      if (filter === "set") return r.consumer != null || r.client != null || r.agent != null;
      if (filter === "missing") return r.consumer == null;
      if (filter === "deeptours") return r.deeptours;
      return true;
    });
  }, [rows, q, filter]);

  const draftOf = (r: Row) => drafts[r.id] ?? toDraft(r);
  const dirty = (r: Row) => {
    const d = drafts[r.id];
    if (!d) return false;
    const o = toDraft(r);
    return FIELDS.some(f => d[f.key].trim() !== o[f.key]);
  };
  const setField = (r: Row, k: Field, v: string) => {
    setDrafts(s => ({ ...s, [r.id]: { ...draftOf(r), [k]: v.replace(/[^\d]/g, "") } }));
    setState(s => ({ ...s, [r.id]: undefined as never }));
  };
  const save = async (r: Row) => {
    const d = draftOf(r);
    if (!FIELDS.every(f => valid(d[f.key]))) return;
    setState(s => ({ ...s, [r.id]: "saving" }));
    const body = { itemId: r.id, ...Object.fromEntries(FIELDS.map(f => [f.key, d[f.key].trim() === "" ? null : Number(d[f.key])])) };
    const res = await fetch("/api/catalog-prices", { method: "PUT", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) }).catch(() => null);
    if (!res?.ok) return setState(s => ({ ...s, [r.id]: "error" }));
    const saved = await res.json();
    setRows(rs => (rs ?? []).map(x => (x.id === r.id ? { ...x, consumer: saved.consumer, client: saved.client, agent: saved.agent } : x)));
    setDrafts(s => {
      const n = { ...s };
      delete n[r.id];
      return n;
    });
    setState(s => ({ ...s, [r.id]: "saved" }));
  };

  const remove = async (r: Row) => {
    setRemoving(true);
    setRemoveErr("");
    const res = await fetch("/api/catalog-prices/remove", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ itemId: r.id }) }).catch(() => null);
    setRemoving(false);
    if (!res?.ok) return setRemoveErr("ההסרה נכשלה, נסו שוב.");
    setRows(rs => (rs ?? []).filter(x => x.id !== r.id));
    setConfirm(null);
  };

  const count = rows?.filter(r => r.consumer != null).length ?? 0;
  return (
    <div className="mx-auto flex w-full max-w-3xl flex-col gap-3 pb-24 font-heebo" dir="rtl">
      <div className="flex items-start justify-between gap-2">
        <div>
          <h1 className="text-2xl font-extrabold text-[#0F172A]">מחירונים לאתר הסוכנים</h1>
          <p className="text-sm font-medium text-[#64748B]">
            <b className="text-[#16A34A]">צרכן</b> מוצג לכולם באתר (ריק = מחיר הקטלוג). <b className="text-[#2563EB]">לקוח</b> ו<b className="text-[#C2410C]">סוכן</b> לא מוצגים באתר, רק בהצעת מחיר עם קוד סוכן. בשקלים.
          </p>
        </div>
        <a href="/agent-codes" className="shrink-0 rounded-full bg-white px-3 py-1.5 text-sm font-extrabold text-[#C2410C] ring-1 ring-[#FED7AA]">🔑 קוד סוכן</a>
      </div>
      <div className="flex flex-col gap-2 rounded-2xl bg-white p-3 ring-1 ring-[#cbeae8]" data-testid="catalog-pricelist-share">
        <p className="text-sm font-extrabold text-[#0b4f5e]">שיתוף מחירונים</p>
        <div className="flex flex-wrap gap-2">
          {ALL_PRICELIST_SHARE_TARGETS.filter(t => t.id === "consumer" || t.id === "agents").map(t => (
            <div key={t.id} className="flex items-center gap-1.5 rounded-full bg-[#F8FAFC] py-1 pl-1 pr-3 ring-1 ring-[#cbeae8]">
              <span className="text-sm font-extrabold text-[#0b4f5e]">{t.name}</span>
              <PricelistShareButton target={t} compact />
            </div>
          ))}
        </div>
        <p className="text-xs font-semibold text-[#64748B]">מחירון לקוח נשאר פנימי ואין לו עמוד לשיתוף. מחירון ספקים משותף ממסך המחירונים.</p>
      </div>
      {error === "forbidden" && <p className="rounded-xl bg-[#FEF2F2] p-3 text-sm font-bold text-[#B91C1C]">המסך הזה זמין רק לבעל האתר.</p>}
      {error === "load" && <p className="text-sm font-bold text-[#DC2626]">לא הצלחתי לטעון את המחירונים.</p>}
      {rows && (
        <>
          <div className="sticky top-0 z-10 -mx-1 flex flex-col gap-2 bg-[#F8FAFC]/95 px-1 py-2 backdrop-blur">
            <label className="flex items-center gap-2 rounded-xl bg-white px-3 py-2 ring-1 ring-[#CBD5E1] focus-within:ring-2 focus-within:ring-[#F95C19]">
              <Search className="h-4 w-4 text-[#94A3B8]" />
              <input value={q} onChange={e => setQ(e.target.value)} placeholder="חיפוש פריט או קטגוריה" className="w-full bg-transparent text-base font-semibold outline-none" />
            </label>
            <div className="flex gap-1.5 overflow-x-auto pb-0.5">
              {FILTERS.map(f => (
                <button key={f.key} onClick={() => setFilter(f.key)} className={`shrink-0 rounded-full px-3 py-1 text-sm font-extrabold ring-1 ${filter === f.key ? "bg-[#0F172A] text-white ring-[#0F172A]" : "bg-white text-[#334155] ring-[#E2E8F0]"}`}>
                  {f.label}
                </button>
              ))}
              <span className="shrink-0 self-center px-1 text-xs font-bold text-[#94A3B8]">{shown.length} פריטים · {count} עם מחיר צרכן</span>
            </div>
          </div>
          {shown.map(r => {
            const d = draftOf(r);
            const st = state[r.id];
            const isDirty = dirty(r);
            return (
              <article key={r.id} className="flex flex-col gap-2 rounded-2xl bg-white p-3 shadow-sm ring-1 ring-[#E2E8F0]" data-testid="price-row">
                <div className="flex items-center gap-2.5">
                  {r.thumb ? <img src={r.thumb} alt="" className="h-11 w-11 shrink-0 rounded-xl object-cover" /> : <span className="h-11 w-11 shrink-0 rounded-xl bg-[#F1F5F9]" />}
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-[15px] font-black text-[#0F172A]">{r.name}</p>
                    <p className="truncate text-xs font-semibold text-[#64748B]">{r.cat}{r.deeptours ? " · DeepTours" : ""}</p>
                    <p className="truncate text-xs font-bold text-[#334155]">
                      מחיר בקטלוג: <span dir="ltr">{r.catalogPrice?.replace(/\.00$/, "") ?? "—"}</span>
                      {!r.catalogPrice && r.level ? <span className="font-semibold text-[#94A3B8]"> · {r.level}</span> : null}
                    </p>
                  </div>
                </div>
                <div className="grid grid-cols-[1fr_1fr_1fr_auto] items-end gap-1.5">
                  {FIELDS.map(f => (
                    <label key={f.key} className="flex min-w-0 flex-col gap-0.5">
                      <span className="text-[11px] font-extrabold" style={{ color: f.color }}>{f.n} · {f.label}</span>
                      <input
                        value={d[f.key]}
                        onChange={e => setField(r, f.key, e.target.value)}
                        onKeyDown={e => e.key === "Enter" && isDirty && save(r)}
                        inputMode="numeric"
                        dir="ltr"
                        placeholder={f.key === "consumer" ? r.catalogPrice?.replace(/^₪|\.00$/g, "") ?? "—" : "—"}
                        aria-label={`${r.name} מחיר ${f.label}`}
                        className="w-full min-w-0 rounded-lg bg-[#F8FAFC] px-2 py-2 text-center text-base font-black tabular-nums outline-none ring-1 ring-[#CBD5E1] placeholder:font-semibold placeholder:text-[#CBD5E1] focus:bg-white focus:ring-2"
                      />
                    </label>
                  ))}
                  <button
                    onClick={() => save(r)}
                    disabled={!isDirty || st === "saving"}
                    className={`flex h-[42px] min-w-[54px] items-center justify-center rounded-lg px-2 text-sm font-black ${isDirty ? "bg-[#F95C19] text-white" : st === "saved" ? "bg-[#DCFCE7] text-[#16A34A]" : "bg-[#F1F5F9] text-[#94A3B8]"}`}
                  >
                    {st === "saving" ? "…" : st === "saved" && !isDirty ? <Check className="h-5 w-5" /> : "שמירה"}
                  </button>
                </div>
                {st === "error" && <p className="text-xs font-bold text-[#DC2626]">השמירה נכשלה, נסו שוב.</p>}
                <button
                  type="button"
                  data-testid="remove-product"
                  onClick={() => { setRemoveErr(""); setConfirm(r); }}
                  className="self-start rounded-full px-3 py-1 text-xs font-extrabold text-[#DC2626] ring-1 ring-[#FECACA]"
                >
                  הסרת מוצר
                </button>
              </article>
            );
          })}
        </>
      )}
      {confirm && createPortal(
        <div className="fixed inset-0 z-[200] flex items-center justify-center bg-black/40 px-4 md:max-lg:pl-4 md:max-lg:pr-[calc(5.5rem+1rem)]" role="dialog" aria-modal="true" aria-labelledby="remove-product-title" data-testid="remove-product-confirm">
          <div className="w-full max-w-sm rounded-3xl bg-white p-5 text-center shadow-xl ring-1 ring-[#E2E8F0]">
            <h2 id="remove-product-title" className="text-lg font-black text-[#0F172A]">האם להסיר את המוצר לצמיתות?</h2>
            <p className="mt-2 text-sm font-semibold text-[#475569]">{confirm.name}</p>
            <p className="mt-1 text-xs font-medium text-[#94A3B8]">המוצר ייעלם מהקטלוג, מדף המוצר, מהחבילות ומהמחירון. אפשר לשחזר אותו מהשרת.</p>
            {removeErr && <p className="mt-2 text-xs font-bold text-[#DC2626]">{removeErr}</p>}
            <div className="mt-4 flex gap-2">
              <button type="button" onClick={() => setConfirm(null)} disabled={removing} className="flex-1 rounded-full bg-[#F1F5F9] px-4 py-2.5 text-sm font-black text-[#334155]" data-testid="remove-product-cancel">ביטול</button>
              <button type="button" onClick={() => remove(confirm)} disabled={removing} className="flex-1 rounded-full bg-[#DC2626] px-4 py-2.5 text-sm font-black text-white disabled:opacity-60" data-testid="remove-product-ok">{removing ? "מסיר…" : "הסרה לצמיתות"}</button>
            </div>
          </div>
        </div>,
        document.body,
      )}
    </div>
  );
}
