"use client";

import React, { useMemo, useRef, useState } from "react";
import { ChevronDown, ExternalLink, Phone, Search, Tags, Users, X } from "lucide-react";
import { cn } from "@/lib/utils";
import { PRICE_LISTS, isSimple, type AnyPriceList, type PriceCategory, type PriceItem, type PriceList, type SimplePriceList } from "./priceLists";

const ACCENTS = ["#00C2FF", "#FF2D55", "#FF8A00", "#00D97E", "#7C3AED", "#FFB300", "#2563FF"];

/** "מחיר לעד 50 איש (₪)" -> "עד 50 איש" */
function shortLabel(label: string) {
  return label.replace(/\s*\(₪\)\s*/, "").replace(/^מחיר\s+/, "").replace(/^ל(?=עד|מעל)/, "").trim();
}
const isNumber = (v: string) => /^\d[\d,.]*$/.test(v);
const countItems = (c: PriceCategory) => c.sections.reduce((n, s) => n + s.items.length, 0);
const dateOf = (line?: string) => line?.match(/\d{1,2}\/\d{1,2}\/\d{4}/)?.[0];

function matches(item: PriceItem, q: string) {
  if (!q) return true;
  return [item.name, item.short, ...item.details, ...item.notes].join(" ").toLowerCase().includes(q);
}

export default function PricesPage() {
  const lists = PRICE_LISTS;
  const [active, setActive] = useState(lists[0]?.id ?? "");
  const current = lists.find(l => l.id === active) ?? lists[0];
  const color = (l: AnyPriceList) => l.color ?? ACCENTS[lists.indexOf(l) % ACCENTS.length];

  return (
    <div className="mx-auto flex w-full max-w-3xl flex-col gap-4 pb-24 font-heebo lg:pb-10" dir="rtl">
      <header className="rgb-ring rounded-[1.75rem]">
        <div className="relative overflow-hidden rounded-[1.75rem] bg-[#070B1A] px-5 pb-5 pt-5 text-white">
          <div className="pointer-events-none absolute -left-16 -top-20 h-52 w-52 rounded-full bg-[#FF1744] opacity-25 blur-3xl" />
          <div className="pointer-events-none absolute bottom-[-5rem] right-0 h-52 w-52 rounded-full bg-[#2979FF] opacity-30 blur-3xl" />
          <p className="relative text-xs font-bold tracking-[0.25em] text-white/60">Deep Siam</p>
          <h1 className="rgb-text relative mt-1 text-[1.9rem] font-black leading-tight md:text-4xl">מחירונים</h1>
          <p className="relative mt-1 text-sm font-semibold text-white/70">
            {lists.length > 1 ? `${lists.length} מחירונים` : "כל המחירונים במקום אחד"}
          </p>
        </div>
      </header>

      {lists.length === 0 || !current ? (
        <section className="flex flex-col items-center gap-3 rounded-[1.5rem] bg-white px-6 py-12 text-center shadow-[0_8px_30px_rgba(15,23,42,0.08)] ring-1 ring-[#E2E8F0]">
          <span className="rgb-bg flex h-14 w-14 items-center justify-center rounded-2xl text-white shadow-[0_0_18px_rgba(101,31,255,0.45)]">
            <Tags className="h-7 w-7" />
          </span>
          <h2 className="text-xl font-extrabold text-[#0F172A]">המחירונים יתווספו בקרוב</h2>
        </section>
      ) : (
        <>
          {lists.length > 1 && (
            <nav className="-mx-1 flex gap-2 overflow-x-auto px-1 pb-1 scrollbar-hide" aria-label="בחירת מחירון">
              {lists.map(l => {
                const c = color(l);
                const on = l.id === current.id;
                return (
                  <button
                    key={l.id}
                    onClick={() => setActive(l.id)}
                    className={cn("shrink-0 rounded-full px-4 py-2 text-sm font-extrabold transition", on ? "text-white" : "bg-white text-[#334155] ring-1 ring-[#E2E8F0]")}
                    style={on ? { background: c, boxShadow: `0 4px 14px ${c}66` } : undefined}
                  >
                    {l.tab ?? l.title}
                  </button>
                );
              })}
            </nav>
          )}
          {isSimple(current) ? <SimpleListView key={current.id} list={current} color={color(current)} /> : <PriceListView key={current.id} list={current} />}
        </>
      )}
    </div>
  );
}

function PriceListView({ list }: { list: PriceList }) {
  const [query, setQuery] = useState("");
  const q = query.trim().toLowerCase();
  const refs = useRef<Record<string, HTMLElement | null>>({});
  const total = list.categories.reduce((n, c) => n + countItems(c), 0);
  const date = dateOf(list.dateLine);

  const filtered = useMemo(
    () =>
      list.categories
        .map(c => ({ ...c, sections: c.sections.map(s => ({ ...s, items: s.items.filter(i => matches(i, q)) })).filter(s => s.items.length) }))
        .filter(c => c.sections.length),
    [list, q],
  );
  const found = filtered.reduce((n, c) => n + countItems(c), 0);

  const jump = (id: string) => {
    refs.current[id]?.scrollIntoView({ behavior: "smooth", block: "start" });
  };

  return (
    <div className="flex flex-col gap-4">
      {/* list hero */}
      <section className="overflow-hidden rounded-[1.5rem] bg-white shadow-[0_8px_30px_rgba(15,23,42,0.08)] ring-1 ring-[#E2E8F0]">
        <div className="rgb-bar h-1.5 w-full" />
        {list.banner && <img src={list.banner} alt="" className="mx-auto block max-h-32 w-full object-contain px-6 pt-3" />}
        <div className="px-4 pb-4 pt-2">
          <h2 className="text-xl font-black leading-tight text-[#0F172A]" dir="auto">{list.title}</h2>
          {list.subtitle && <p className="mt-0.5 text-sm font-semibold text-[#64748B]">{list.subtitle}</p>}
          <div className="mt-3 flex flex-wrap gap-2 text-xs font-bold">
            {date && <span className="rounded-full bg-[#F1F5F9] px-3 py-1 text-[#334155]">עדכון {date}</span>}
            <span className="rounded-full bg-[#00C2FF1F] px-3 py-1 text-[#0369A1]">{total} מוצרים</span>
            <span className="rounded-full bg-[#7C3AED1A] px-3 py-1 text-[#6D28D9]">{list.categories.length} קטגוריות</span>
          </div>
        </div>
      </section>

      {/* sticky search + category chips */}
      <div className="sticky top-0 z-20 -mx-3 flex flex-col gap-2 bg-[#F8FAFC]/90 px-3 pb-2 pt-2 backdrop-blur md:-mx-0 md:rounded-2xl md:px-2">
        <label className="flex items-center gap-2 rounded-2xl bg-white px-3 py-2.5 shadow-sm ring-1 ring-[#E2E8F0] focus-within:ring-2 focus-within:ring-[#00C2FF]">
          <Search className="h-5 w-5 shrink-0 text-[#94A3B8]" />
          <input
            value={query}
            onChange={e => setQuery(e.target.value)}
            placeholder="חיפוש מוצר, אטרקציה או סדנה"
            className="min-w-0 flex-1 bg-transparent text-base font-semibold text-[#0F172A] outline-none placeholder:text-[#94A3B8]"
          />
          {query && (
            <button onClick={() => setQuery("")} aria-label="ניקוי חיפוש" className="rounded-full p-1 text-[#64748B]">
              <X className="h-4 w-4" />
            </button>
          )}
        </label>
        <nav className="-mx-1 flex gap-2 overflow-x-auto px-1 scrollbar-hide" aria-label="קטגוריות">
          {list.categories.map((c, i) => {
            const col = ACCENTS[i % ACCENTS.length];
            const n = filtered.find(f => f.id === c.id);
            return (
              <button
                key={c.id}
                onClick={() => jump(c.id)}
                disabled={!n}
                className="flex shrink-0 items-center gap-1.5 rounded-full bg-white px-3 py-1.5 text-sm font-extrabold text-[#0F172A] ring-1 ring-[#E2E8F0] disabled:opacity-40"
              >
                <span className="h-2.5 w-2.5 rounded-full" style={{ background: col, boxShadow: `0 0 8px ${col}` }} />
                {c.title.split(/\s[–-]\s/)[0]}
                <span className="text-xs font-bold text-[#94A3B8]">{n ? countItems(n) : 0}</span>
              </button>
            );
          })}
        </nav>
      </div>

      {q && <p className="px-1 text-sm font-semibold text-[#64748B]">{found ? `נמצאו ${found} מוצרים` : "לא נמצאו מוצרים מתאימים"}</p>}

      {filtered.map(c => {
        const col = ACCENTS[list.categories.findIndex(x => x.id === c.id) % ACCENTS.length];
        return (
          <section key={c.id} ref={el => { refs.current[c.id] = el; }} className="flex scroll-mt-36 flex-col gap-3">
            <div className="flex items-center gap-3 rounded-2xl px-4 py-3 text-white" style={{ background: `linear-gradient(135deg, ${col}, #070B1A 140%)`, boxShadow: `0 6px 20px ${col}55` }}>
              <h3 className="min-w-0 flex-1 text-lg font-black leading-tight">{c.title}</h3>
              <span className="shrink-0 rounded-full bg-white/20 px-2.5 py-0.5 text-xs font-extrabold">{countItems(c)}</span>
            </div>
            {c.sections.map((s, si) => (
              <div key={si} className="flex flex-col gap-3">
                {s.title && (
                  <h4 className="flex items-center gap-2 px-1 pt-1 text-base font-extrabold text-[#0F172A]">
                    <span className="h-4 w-1 rounded-full" style={{ background: col }} />
                    {s.title}
                  </h4>
                )}
                {s.items.map((it, ii) => (
                  <ItemCard key={ii} item={it} category={c} color={col} />
                ))}
              </div>
            ))}
          </section>
        );
      })}

      {list.contact?.length ? (
        <a
          href={`tel:${(list.contact.join(" ").match(/0\d[\d-]{7,}/)?.[0] ?? "").replace(/-/g, "")}`}
          className="rgb-ring mt-2 rounded-[1.5rem]"
        >
          <span className="flex items-center gap-3 rounded-[1.5rem] bg-[#070B1A] px-4 py-4 text-white">
            <span className="rgb-bg flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl">
              <Phone className="h-5 w-5" />
            </span>
            <span className="flex flex-col">
              {list.contact.map((l, i) => (
                <span key={i} className={i ? "text-sm font-semibold text-white/75" : "text-base font-extrabold"}>{l}</span>
              ))}
            </span>
          </span>
        </a>
      ) : null}
    </div>
  );
}

function ItemCard({ item, category, color }: { item: PriceItem; category: PriceCategory; color: string }) {
  const prices = category.priceColumns
    .map((label, i) => ({ label: shortLabel(label), lines: item.prices[i] ?? [] }))
    // "*" in the file marks a column that does not apply to this item: leave it out.
    .filter(p => p.lines.some(v => v !== "*"));
  const min = item.min.filter(v => v !== "*");
  const hasPrice = prices.some(p => p.lines.some(isNumber));
  const extra = item.details.length + item.notes.length > 0;
  const [open, setOpen] = useState(!hasPrice && item.notes.length > 0);

  return (
    <article className="overflow-hidden rounded-[1.25rem] bg-white shadow-[0_4px_18px_rgba(15,23,42,0.07)] ring-1 ring-[#E2E8F0]">
      <div className="flex gap-3 p-3">
        {item.image ? (
          <img src={item.image} alt="" loading="lazy" className="h-[4.5rem] w-[4.5rem] shrink-0 rounded-2xl object-cover ring-1 ring-black/5" />
        ) : (
          <span className="h-[4.5rem] w-[4.5rem] shrink-0 rounded-2xl" style={{ background: `${color}22` }} />
        )}
        <div className="flex min-w-0 flex-1 flex-col">
          <h5 className="break-words text-base font-extrabold leading-snug text-[#0F172A]">{item.name}</h5>
          {item.short && <p className="mt-0.5 break-words text-sm font-medium leading-snug text-[#64748B]">{item.short}</p>}
        </div>
      </div>

      {(prices.length > 0 || min.length > 0) && (
        <div className="flex flex-wrap gap-2 px-3 pb-3">
          {prices.map((p, i) => (
            <span key={i} className="flex min-w-[5.5rem] flex-col rounded-xl px-3 py-1.5" style={{ background: `${color}14`, boxShadow: `inset 0 0 0 1px ${color}40` }}>
              <span className="text-[0.7rem] font-bold text-[#64748B]">{p.label}</span>
              {p.lines.map((v, j) => (
                <span key={j} className={cn("tabular-nums", isNumber(v) ? "text-lg font-black text-[#0F172A]" : "text-sm font-bold text-[#334155]")}>
                  {isNumber(v) ? `${v} ₪` : v}
                </span>
              ))}
            </span>
          ))}
          {min.length > 0 && (
            <span className="flex flex-col justify-center rounded-xl bg-[#F1F5F9] px-3 py-1.5">
              <span className="flex items-center gap-1 text-[0.7rem] font-bold text-[#64748B]">
                <Users className="h-3 w-3" /> {category.minLabel ?? "כמות"}
              </span>
              <span className="text-sm font-extrabold text-[#0F172A]">{min.join(" · ")}</span>
            </span>
          )}
        </div>
      )}

      {open && extra && (
        <div className="flex flex-col gap-1.5 border-t border-[#EEF2F7] bg-[#F8FAFC] px-4 py-3 text-sm leading-relaxed text-[#334155]">
          {item.details.map((d, i) => <p key={`d${i}`}>{d}</p>)}
          {item.notes.map((n, i) => <p key={`n${i}`} className="font-semibold text-[#475569]">{n}</p>)}
        </div>
      )}

      {(extra || item.link) && (
        <div className="flex items-center justify-between gap-2 border-t border-[#EEF2F7] px-3 py-2">
          {extra ? (
            <button onClick={() => setOpen(o => !o)} className="flex items-center gap-1 rounded-full px-2 py-1 text-sm font-extrabold" style={{ color }}>
              {open ? "הסתר פרטים" : "פרטים והערות"}
              <ChevronDown className={cn("h-4 w-4 transition", open && "rotate-180")} />
            </button>
          ) : <span />}
          {item.link && (
            <a href={item.link} target="_blank" rel="noopener noreferrer" className="flex items-center gap-1 rounded-full bg-[#0F172A] px-3 py-1.5 text-xs font-extrabold text-white">
              לצפייה באתר <ExternalLink className="h-3.5 w-3.5" />
            </a>
          )}
        </div>
      )}
    </article>
  );
}

function SimpleListView({ list, color }: { list: SimplePriceList; color: string }) {
  const accents = [color, "#00C2FF", "#FF8A00", "#00D97E", "#7C3AED", "#FFB300", "#2563FF"];
  return (
    <div className="flex flex-col gap-3">
      <section className="overflow-hidden rounded-[1.5rem] bg-white shadow-[0_8px_30px_rgba(15,23,42,0.08)] ring-1 ring-[#E2E8F0]">
        <div className="rgb-bar h-1.5 w-full" />
        <div className="px-4 pb-4 pt-3">
          <h2 className="text-xl font-black leading-tight text-[#0F172A]">{list.title}</h2>
          {list.subtitle && <p className="mt-1 text-sm font-bold" style={{ color }}>{list.subtitle}</p>}
          <div className="mt-3 flex flex-wrap gap-2 text-xs font-bold">
            <span className="rounded-full bg-[#F1F5F9] px-3 py-1 text-[#334155]">{list.groups.length} פריטים</span>
          </div>
        </div>
      </section>

      {list.groups.map((g, gi) => {
        const col = accents[gi % accents.length];
        const priced = g.rows.some(r => r.price);
        return (
          <article key={gi} className="overflow-hidden rounded-[1.25rem] bg-white shadow-[0_4px_18px_rgba(15,23,42,0.07)] ring-1 ring-[#E2E8F0]">
            <div className="flex">
              <span className="w-1.5 shrink-0" style={{ background: col, boxShadow: `0 0 12px ${col}` }} />
              <div className="flex min-w-0 flex-1 flex-col gap-2 p-3.5">
                <h3 className="text-base font-extrabold leading-snug text-[#0F172A]">{g.title}</h3>
                {g.rows.length === 0 && <p className="text-sm font-semibold text-[#94A3B8]">לא צוין מחיר בקובץ</p>}
                {g.rows.map((r, ri) =>
                  r.price ? (
                    <div key={ri} className="flex items-center justify-between gap-3 rounded-xl px-3 py-2" style={{ background: `${col}12`, boxShadow: `inset 0 0 0 1px ${col}33` }}>
                      <span className="min-w-0 break-words text-sm font-bold text-[#334155]">{r.label}</span>
                      <span className="shrink-0 text-lg font-black tabular-nums text-[#0F172A]">{r.price} ₪</span>
                    </div>
                  ) : (
                    <p key={ri} className="break-words rounded-xl bg-[#F8FAFC] px-3 py-2 text-sm font-semibold text-[#334155]">{r.text}</p>
                  ),
                )}
                {g.rows.length > 0 && !priced && g.rows.some(r => r.price === null) && (
                  <p className="text-xs font-semibold text-[#94A3B8]">לא צוינו מחירים בקובץ</p>
                )}
              </div>
            </div>
          </article>
        );
      })}

    </div>
  );
}
