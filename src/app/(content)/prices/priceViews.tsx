"use client";

import React, { useEffect, useMemo, useRef, useState } from "react";
import { Check, ChevronDown, ExternalLink, Pencil, Phone, Search, Share2, Users, X } from "lucide-react";
import { toast } from "react-toastify";
import { parseShekelPrice, supplierLineId } from "@/lib/supplierPriceOverrides";
import { agentPriceLineId, parseListPrice, setAgentPriceOnList } from "@/lib/agentPriceListOverrides";
import { cn } from "@/lib/utils";
import type { PriceCategory, PriceItem, PriceList, SimpleGroup, SimplePriceList } from "./priceLists";
import { suppliersSharePath, supplierPricelistHash } from "@/lib/pricelistShare";
import { PricelistShareButton } from "@/components/pricelists/PricelistShareButton";

export const ACCENTS = ["#00C2FF", "#FF2D55", "#FF8A00", "#00D97E", "#7C3AED", "#FFB300", "#2563FF"];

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


/** Share one price list: native share sheet on phones (URL only), copy + toast elsewhere. */
export function ShareButton({ token, basePath = "/p", sharePath, label = "שיתוף", prominent = false, className, tone }: { token?: string; title?: string; basePath?: string; sharePath?: string; label?: string; prominent?: boolean; className?: string; tone?: "sea" | "sand" }) {
  const [copied, setCopied] = useState(false);
  if (!token && !sharePath) return null;
  const share = async () => {
    const url = `${window.location.origin}${sharePath ?? `${basePath}/${token}`}`;
    try {
      if (typeof navigator.share === "function") {
        await navigator.share({ url });
        return;
      }
    } catch (e) {
      if ((e as Error)?.name === "AbortError") return;
    }
    try {
      await navigator.clipboard.writeText(url);
      setCopied(true);
      toast.success("הקישור הועתק", { rtl: true });
      window.setTimeout(() => setCopied(false), 2200);
    } catch {
      window.prompt("העתק את הקישור", url);
    }
  };
  return (
    <button
      type="button"
      onClick={share}
      data-testid={prominent ? "price-list-share" : undefined}
      aria-label={label}
      className={cn(
        "flex items-center justify-center font-extrabold text-white transition",
        prominent
          ? "h-12 w-full gap-2 rounded-2xl text-base active:scale-[0.98] sm:h-11 sm:w-auto sm:shrink-0 sm:rounded-full sm:px-6"
          : "min-h-11 shrink-0 gap-1.5 rounded-full px-3.5 text-sm active:scale-95",
        copied ? "bg-[#00B86B]" : tone === "sea" ? "border border-[#7ecfcb] bg-[#9ee0df] text-[#16424b] shadow-[0_6px_16px_rgba(80,170,170,0.28)]" : tone === "sand" ? "bg-[#c2410c] shadow-[0_6px_16px_rgba(194,65,12,0.28)]" : "rgb-bg shadow-[0_0_14px_rgba(101,31,255,0.45)]",
        className,
      )}
    >
      {copied ? <Check className={prominent ? "h-5 w-5" : "h-4 w-4"} /> : <Share2 className={prominent ? "h-5 w-5" : "h-4 w-4"} />}
      {copied ? "הקישור הועתק" : label}
    </button>
  );
}

export function PriceListView({ list: initialList, shareToken, canEdit }: { list: PriceList; shareToken?: string; canEdit?: boolean }) {
  const [list, setList] = useState(initialList);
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
      {/* logo: transparent, frameless, blends into the page */}
      {list.banner && (
        <img
          src={list.banner}
          alt="Deep תיירות מדבר וים"
          className="pointer-events-none mx-auto -mb-1 block h-auto w-[78%] max-w-[22rem] select-none object-contain brightness-110 saturate-[1.15] drop-shadow-[0_6px_18px_rgba(0,194,255,0.25)]"
        />
      )}
      {/* list hero */}
      <section className="overflow-hidden rounded-[1.5rem] bg-white shadow-[0_8px_30px_rgba(15,23,42,0.08)] ring-1 ring-[#E2E8F0]">
        <div className="rgb-bar h-1.5 w-full" />
        <div className="px-4 pb-4 pt-2">
          <div className="flex flex-col gap-3">
            <h2 className="min-w-0 text-xl font-black leading-tight text-[#0F172A]" dir="auto">{list.title}</h2>
            <ShareButton token={shareToken} prominent />
          </div>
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
                  <ItemCard
                    key={it.link || `${ii}-${it.name}`}
                    item={it}
                    category={c}
                    color={col}
                    canEdit={canEdit}
                    onPriceSaved={(lineId, price) => setList(cur => setAgentPriceOnList(cur, lineId, price))}
                  />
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

function ItemCard({ item, category, color, canEdit, onPriceSaved }: { item: PriceItem; category: PriceCategory; color: string; canEdit?: boolean; onPriceSaved?: (lineId: string, price: string) => void }) {
  const prices = category.priceColumns
    .map((label, i) => ({ label: shortLabel(label), col: i, lines: item.prices[i] ?? [] }))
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
              {p.lines.map((v, j) => {
                const lineId = agentPriceLineId(item, p.col, j);
                if (v === "*") return null;
                if (canEdit && (isNumber(v) || v)) {
                  return (
                    <EditableSupplierPrice
                      key={j}
                      lineId={lineId}
                      price={isNumber(v) ? v : ""}
                      canEdit
                      endpoint="/api/agent-price-list"
                      parsePrice={parseListPrice}
                      testId="agent-price"
                      onSaved={price => onPriceSaved?.(lineId, price)}
                    />
                  );
                }
                return (
                  <span key={j} className={cn("tabular-nums", isNumber(v) ? "text-lg font-black text-[#0F172A]" : "text-sm font-bold text-[#334155]")}>
                    {isNumber(v) ? `${v} ₪` : v}
                  </span>
                );
              })}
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

function EditableSupplierPrice({
  lineId,
  price,
  canEdit,
  onSaved,
  endpoint = "/api/supplier-prices",
  parsePrice = parseShekelPrice,
  testId = "supplier-price",
}: {
  lineId: string;
  price: string;
  canEdit?: boolean;
  onSaved: (price: string) => void;
  endpoint?: string;
  parsePrice?: (value: unknown) => string | number | undefined;
  testId?: string;
}) {
  const [editing, setEditing] = useState(false);
  const [draft, setDraft] = useState(price);
  const [saving, setSaving] = useState(false);
  const inputRef = useRef<HTMLInputElement>(null);

  const start = () => {
    setDraft(price);
    setEditing(true);
    setTimeout(() => inputRef.current?.focus(), 0);
  };
  const cancel = () => {
    setEditing(false);
    setDraft(price);
  };
  const save = async () => {
    const n = parsePrice(draft);
    if (n === undefined) {
      toast.error("נא להזין מחיר בשקלים", { rtl: true });
      return;
    }
    if (String(n) === String(price)) {
      setEditing(false);
      return;
    }
    setSaving(true);
    try {
      const res = await fetch(endpoint, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ lineId, price: n }),
      });
      if (!res.ok) throw new Error("save");
      onSaved(String(n));
      setEditing(false);
      toast.success("המחיר עודכן", { rtl: true });
    } catch {
      toast.error("השמירה נכשלה", { rtl: true });
    } finally {
      setSaving(false);
    }
  };

  if (!canEdit) {
    return <span className="shrink-0 text-lg font-black tabular-nums text-[#0F172A]">{price} ₪</span>;
  }
  if (editing) {
    return (
      <form
        onSubmit={e => {
          e.preventDefault();
          void save();
        }}
        className="flex shrink-0 items-center gap-1"
      >
        <input
          ref={inputRef}
          data-testid={`${testId}-input`}
          value={draft}
          onChange={e => setDraft(e.target.value.replace(/[^\d.]/g, ""))}
          onKeyDown={e => e.key === "Escape" && cancel()}
          inputMode="numeric"
          dir="ltr"
          aria-label="מחיר בשקלים"
          disabled={saving}
          className="h-11 w-[4.75rem] rounded-lg bg-white px-2 text-center text-lg font-black tabular-nums outline-none ring-2 ring-[#0F172A]"
        />
        <span className="text-lg font-black">₪</span>
        <button type="submit" disabled={saving} aria-label="שמירה" data-testid={`${testId}-save`} className="flex h-11 w-11 items-center justify-center rounded-lg bg-[#0F172A] text-white">
          <Check className="h-5 w-5" />
        </button>
        <button type="button" onClick={cancel} aria-label="ביטול" className="flex h-11 w-11 items-center justify-center rounded-lg text-[#334155] ring-1 ring-[#CBD5E1]">
          <X className="h-5 w-5" />
        </button>
      </form>
    );
  }
  return (
    <button
      type="button"
      data-testid={`${testId}-edit`}
      onClick={start}
      aria-label={price ? `עריכת מחיר ${price} שקל` : "הוספת מחיר"}
      className="flex shrink-0 items-center gap-1 rounded-lg py-1 pl-1 pr-0.5"
    >
      {price ? <span className="text-lg font-black tabular-nums text-[#0F172A]">{price} ₪</span> : <span className="text-xs font-extrabold text-[#64748B]">הוספת מחיר</span>}
      <Pencil className="h-4 w-4 text-[#64748B]" aria-hidden />
    </button>
  );
}


function clusterSupplierGroups(groups: SimpleGroup[]) {
  const clusters: { name: string | null; groups: { group: SimpleGroup; index: number }[] }[] = [];
  groups.forEach((group, index) => {
    const name = group.supplier ?? null;
    const last = clusters[clusters.length - 1];
    if (last && last.name === name) last.groups.push({ group, index });
    else clusters.push({ name, groups: [{ group, index }] });
  });
  return clusters;
}

function contactHref(value: string): string | null {
  const trimmed = value.trim();
  if (/^\S+@\S+\.\S+$/.test(trimmed)) return `mailto:${trimmed}`;
  const digits = trimmed.replace(/[-\s]/g, "");
  if (/^0\d{8,9}$/.test(digits)) return `tel:${digits}`;
  return null;
}

export function SimpleListView({ list, color, shareToken, canEdit }: { list: SimplePriceList; color: string; shareToken?: string; canEdit?: boolean }) {
  const accents = [color, "#00C2FF", "#FF8A00", "#00D97E", "#7C3AED", "#FFB300", "#2563FF"];
  const [local, setLocal] = useState(list);
  const setRowPrice = (lineId: string, price: string) => {
    setLocal(cur => ({
      ...cur,
      groups: cur.groups.map(g => ({
        ...g,
        rows: g.rows.map((r, ri) => {
          if (supplierLineId(g.title, r, ri) !== lineId) return r;
          const label = (r.label || r.text).trim();
          return { ...r, id: lineId, label, price, text: `${label} ${price} שקל` };
        }),
      })),
    }));
  };
  const clusters = clusterSupplierGroups(local.groups);
  const hasNamedSupplier = local.groups.some(g => g.supplier);
  const fallbackSupplier = local.subtitle?.replace(/^שם ספק:\s*/, "") ?? null;
  useEffect(() => {
    const hash = window.location.hash.replace(/^#/, "");
    if (!hash) return;
    const t = window.setTimeout(() => document.getElementById(hash)?.scrollIntoView({ behavior: "smooth", block: "start" }), 80);
    return () => window.clearTimeout(t);
  }, [list.id]);
  return (
    <div className="flex flex-col gap-3">
      <section className="overflow-hidden rounded-[1.5rem] bg-white shadow-[0_8px_30px_rgba(15,23,42,0.08)] ring-1 ring-[#E2E8F0]">
        <div className="rgb-bar h-1.5 w-full" />
        <div className="px-4 pb-4 pt-3">
          <div className="flex flex-col gap-3">
            <h2 className="min-w-0 text-xl font-black leading-tight text-[#0F172A]">{local.title}</h2>
            <ShareButton token={shareToken} prominent />
          </div>
          {local.subtitle && !hasNamedSupplier && <p className="mt-1 text-sm font-bold" style={{ color }}>{local.subtitle}</p>}
          <div className="mt-3 flex flex-wrap gap-2 text-xs font-bold">
            <span className="rounded-full bg-[#F1F5F9] px-3 py-1 text-[#334155]">{local.groups.length} פריטים</span>
          </div>
        </div>
      </section>

      {clusters.map((cluster, ci) => {
        const heading = cluster.name ?? (hasNamedSupplier ? fallbackSupplier : null);
        const contact = cluster.groups.flatMap(({ group }) => group.contact ?? []);
        const notes = cluster.groups.flatMap(({ group }) => group.notes ?? []);
        return (
          <div key={cluster.name ?? `cluster-${ci}`} className="flex flex-col gap-3">
            {heading && (
              <section id={supplierPricelistHash(heading)} className="scroll-mt-24 px-1 pt-1">
                <div className="flex items-center justify-between gap-2">
                  <h2 className="min-w-0 text-lg font-black leading-tight text-[#0F172A]">{heading}</h2>
                  {shareToken && supplierPricelistHash(heading) && (
                    <PricelistShareButton
                      compact
                      target={{ name: heading, path: suppliersSharePath(supplierPricelistHash(heading)) }}
                    />
                  )}
                </div>
                {contact.length > 0 && (
                  <div className="mt-1.5 flex flex-col gap-1 text-sm font-semibold text-[#334155]">
                    {contact.map((line, i) => {
                      const href = contactHref(line);
                      if (!href) return <p key={i}>{line}</p>;
                      const isTel = href.startsWith("tel:");
                      return (
                        <a key={i} href={href} className="flex items-center gap-1.5 font-bold" style={{ color }}>
                          {isTel && <Phone className="h-3.5 w-3.5" aria-hidden />}
                          {line}
                        </a>
                      );
                    })}
                  </div>
                )}
                {notes.length > 0 && (
                  <div className="mt-1.5 flex flex-col gap-1 text-xs font-semibold leading-relaxed text-[#64748B]">
                    {notes.map((line, i) => <p key={i}>{line}</p>)}
                  </div>
                )}
              </section>
            )}
            {cluster.groups.map(({ group: g, index: gi }) => {
              const col = accents[gi % accents.length];
              const priced = g.rows.some(r => r.price);
              return (
                <article key={gi} className="overflow-hidden rounded-[1.25rem] bg-white shadow-[0_4px_18px_rgba(15,23,42,0.07)] ring-1 ring-[#E2E8F0]">
                  <div className="flex">
                    <span className="w-1.5 shrink-0" style={{ background: col, boxShadow: `0 0 12px ${col}` }} />
                    <div className="flex min-w-0 flex-1 flex-col gap-2 p-3.5">
                      <h3 className="text-base font-extrabold leading-snug text-[#0F172A]">{g.title}</h3>
                      {g.rows.length === 0 && <p className="text-sm font-semibold text-[#94A3B8]">לא צוין מחיר בקובץ</p>}
                      {g.rows.map((r, ri) => {
                        const lineId = supplierLineId(g.title, r, ri);
                        const note = r.note ? <p className="mt-0.5 text-xs font-semibold leading-relaxed text-[#64748B]">{r.note}</p> : null;
                        return r.price ? (
                          <div key={lineId} className="flex flex-wrap items-center justify-between gap-2 rounded-xl px-3 py-2" style={{ background: `${col}12`, boxShadow: `inset 0 0 0 1px ${col}33` }}>
                            <div className="min-w-[9rem] flex-1">
                              <span className="break-words text-sm font-bold text-[#334155]">{r.label}</span>
                              {note}
                            </div>
                            <EditableSupplierPrice lineId={lineId} price={r.price} canEdit={canEdit} onSaved={p => setRowPrice(lineId, p)} />
                          </div>
                        ) : canEdit ? (
                          <div key={lineId} className="flex flex-wrap items-center justify-between gap-2 rounded-xl bg-[#F8FAFC] px-3 py-2">
                            <div className="min-w-0 flex-1">
                              <span className="break-words text-sm font-semibold text-[#334155]">{r.text}</span>
                              {note}
                            </div>
                            <EditableSupplierPrice lineId={lineId} price="" canEdit onSaved={p => setRowPrice(lineId, p)} />
                          </div>
                        ) : (
                          <div key={lineId} className="rounded-xl bg-[#F8FAFC] px-3 py-2">
                            <p className="break-words text-sm font-semibold text-[#334155]">{r.text}</p>
                            {note}
                          </div>
                        );
                      })}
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
      })}

    </div>
  );
}
