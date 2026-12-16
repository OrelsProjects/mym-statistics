"use client";

import React, { useEffect, useState } from "react";
import { EditablePrice } from "./EditablePrice";

export type AgentPriceEntry = { consumer: number | null; agent: number | null };
export type AgentPricesState =
  | { status: "loading" | "anon"; prices: Record<string, AgentPriceEntry> }
  | { status: "agent"; prices: Record<string, AgentPriceEntry> }
  /** Itzik's staff session: both prices shown and inline-editable (the save API re-checks the owner server-side) */
  | { status: "staff"; prices: Record<string, AgentPriceEntry> };

const ORANGE = "#F95C19";
const AGENT = "#C2410C";

export const fmtAgentShekel = (n: number) => "₪" + n.toLocaleString("en-US");

/** Keep only consumer + agent integers; drop any unexpected fields (e.g. client). */
export function parseAgentPrices(data: unknown): Record<string, AgentPriceEntry> | null {
  if (!data || typeof data !== "object") return null;
  const raw = (data as { prices?: unknown }).prices;
  if (!raw || typeof raw !== "object" || Array.isArray(raw)) return null;
  const out: Record<string, AgentPriceEntry> = {};
  for (const [id, v] of Object.entries(raw as Record<string, unknown>)) {
    if (!v || typeof v !== "object") continue;
    const rec = v as Record<string, unknown>;
    const consumer = typeof rec.consumer === "number" && Number.isFinite(rec.consumer) ? rec.consumer : null;
    const agent = typeof rec.agent === "number" && Number.isFinite(rec.agent) ? rec.agent : null;
    if (consumer == null && agent == null) continue;
    out[id] = { consumer, agent };
  }
  return out;
}

type Listener = (s: AgentPricesState) => void;
let shared: AgentPricesState = { status: "loading", prices: {} };
let started = false;
const listeners = new Set<Listener>();

function start() {
  if (started) return;
  started = true;
  fetch("/api/agent/prices", { cache: "no-store", credentials: "same-origin" })
    .then(async r => {
      if (!r.ok) return null;
      const data = await r.json();
      const prices = parseAgentPrices(data) ?? (data && typeof data === "object" && (data as { staff?: unknown }).staff === true ? {} : null);
      return prices ? { prices, staff: (data as { staff?: unknown }).staff === true } : null;
    })
    .then(res => {
      shared = res ? { status: res.staff ? "staff" : "agent", prices: res.prices } : { status: "anon", prices: {} };
    })
    .catch(() => {
      shared = { status: "anon", prices: {} };
    })
    .finally(() => {
      listeners.forEach(l => l(shared));
    });
}

/** After a staff inline save: update every price for this item on the page. */
export function setSharedPrice(id: string, entry: AgentPriceEntry) {
  if (shared.status !== "staff") return;
  const prices = { ...shared.prices };
  if (entry.consumer == null && entry.agent == null) delete prices[id];
  else prices[id] = entry;
  shared = { status: "staff", prices };
  listeners.forEach(l => l(shared));
}

/** Both agent and staff see the consumer + agent pair. */
export const seesAgentPrices = (s: AgentPricesState) => s.status === "agent" || s.status === "staff";

/** One no-store request, shared by every price on the page. Anonymous / unlinked stays on the SSR consumer price. */
export function useAgentPrices(): AgentPricesState {
  const [s, setS] = useState<AgentPricesState>(shared);
  useEffect(() => {
    listeners.add(setS);
    start();
    setS(shared);
    return () => {
      listeners.delete(setS);
    };
  }, []);
  return s;
}

export function catalogPriceText(catalogPrice?: string | null, level?: string | null, fallback?: string) {
  if (catalogPrice) return catalogPrice.replace(/\.00$/, "");
  return level || fallback || null;
}

function consumerText(id: string, prices: Record<string, AgentPriceEntry>, catalogPrice?: string | null, level?: string | null, fallback?: string) {
  const n = prices[id]?.consumer;
  if (n != null) return fmtAgentShekel(n);
  return catalogPriceText(catalogPrice, level, fallback);
}

function agentText(id: string, prices: Record<string, AgentPriceEntry>) {
  const n = prices[id]?.agent;
  return n != null ? fmtAgentShekel(n) : null;
}

/** Sum of agent prices only. A missing agent price is not filled in from the consumer price. */
const unitsOf = (i: { qty?: number }) => Math.max(1, i.qty ?? 1);

export function agentOnlyTotal(items: { id: string; qty?: number }[], prices: Record<string, AgentPriceEntry>) {
  let sum = 0;
  let known = 0;
  items.forEach(i => {
    const n = prices[i.id]?.agent;
    if (n == null) return;
    sum += n * unitsOf(i);
    known += 1;
  });
  return { sum, known, unpriced: items.length - known };
}

export function agentTotalOf(items: { id: string; amount: number | null; qty?: number }[], prices: Record<string, AgentPriceEntry>) {
  let consumerSum = 0, agentSum = 0, consumerPriced = 0, agentKnown = 0;
  items.forEach(i => {
    const q = unitsOf(i);
    const e = prices[i.id];
    const consumer = e?.consumer ?? i.amount;
    if (consumer != null) {
      consumerSum += consumer * q;
      consumerPriced += 1;
    }
    if (e?.agent != null) {
      agentSum += e.agent * q;
      agentKnown += 1;
    } else if (consumer != null) {
      agentSum += consumer * q;
      agentKnown += 1;
    }
  });
  return { consumerSum, agentSum, consumerPriced, agentKnown, unpriced: items.length - consumerPriced };
}

type Variant = "card" | "detail" | "inline" | "stack";

/** SSR / anonymous: the existing consumer (or catalog) price only. Linked agents: "מחיר צרכן" + "מחיר סוכן". */
export function AgentProductPrice({
  itemId,
  catalogPrice,
  level,
  fallback,
  variant,
  onlyAgent,
  qty = 1,
}: {
  itemId: string;
  catalogPrice?: string | null;
  level?: string | null;
  fallback?: string;
  variant: Variant;
  /** Quote builder: the agent price alone. No consumer price and no strikethrough. */
  onlyAgent?: boolean;
  /** Units of this line. The shown shekel amount is the unit price times qty. */
  qty?: number;
}) {
  const q = Math.max(1, qty);
  const ap = useAgentPrices();
  if (onlyAgent) {
    if (ap.status === "loading") return <span className="text-[11px] font-semibold text-[#94A3B8]">…</span>;
    if (ap.status === "agent" || ap.status === "staff") {
      const n = ap.prices[itemId]?.agent;
      const text = n != null ? fmtAgentShekel(n * q) : "בהצעה";
      return (
        <span className="text-[11px] font-black tabular-nums text-[#C2410C]" dir="ltr" data-testid="agent-price">
          {text}
        </span>
      );
    }
  }
  if (ap.status === "staff" && q <= 1) return <StaffPair itemId={itemId} prices={ap.prices} catalogPrice={catalogPrice} level={level} fallback={fallback} variant={variant} />;
  if (ap.status !== "agent" && ap.status !== "staff") return <PublicPrice catalogPrice={scalePriceText(catalogPrice, q)} level={level} fallback={fallback} variant={variant} />;
  const consumer = scalePriceText(consumerText(itemId, ap.prices, catalogPrice, level, fallback), q) ?? null;
  const agent = scalePriceText(agentText(itemId, ap.prices), q) ?? null;
  return <Pair consumer={consumer} agent={agent} variant={variant} />;
}

/** numeric shekels of a catalog price text such as "₪1,250.00" (null for levels like "$$") */
export function shekelsOf(text?: string | null): number | null {
  if (!text) return null;
  const m = text.replace(/\.00$/, "").replace(/[₪,\s]/g, "");
  return /^\d+$/.test(m) ? Number(m) : null;
}

/** Line total. qty 1 leaves the unit price text untouched. */
function scalePriceText(text: string | null | undefined, qty: number): string | null | undefined {
  if (!text || qty <= 1) return text;
  const n = shekelsOf(text);
  return n == null ? text : fmtAgentShekel(n * qty);
}

/** Staff only: the consumer + agent pair, each a tap-to-edit price. Same chips/layout as an agent sees. */
function StaffPair({
  itemId,
  prices,
  catalogPrice,
  level,
  fallback,
  variant,
}: {
  itemId: string;
  prices: Record<string, AgentPriceEntry>;
  catalogPrice?: string | null;
  level?: string | null;
  fallback?: string;
  variant: Variant;
}) {
  const e = prices[itemId];
  const consumerNum = e?.consumer ?? shekelsOf(catalogPrice);
  const agentNum = e?.agent ?? null;
  const consumerShown = consumerText(itemId, prices, catalogPrice, level, fallback);
  const agentShown = agentText(itemId, prices);
  const popover = variant === "inline" || variant === "stack";
  const entry = { consumer: e?.consumer ?? null, agent: e?.agent ?? null };
  const c = (v: React.ReactNode) => (
    <EditablePrice itemId={itemId} field="consumer" value={consumerNum} label="מחיר צרכן" popover={popover} entry={entry}>
      {v}
    </EditablePrice>
  );
  const a = (v: React.ReactNode) => (
    <EditablePrice itemId={itemId} field="agent" value={agentNum} label="מחיר סוכן" popover={popover} entry={entry}>
      {v}
    </EditablePrice>
  );
  return <Pair consumer={consumerShown} agent={agentShown} variant={variant} consumerNode={c} agentNode={a} />;
}

function PublicPrice({
  catalogPrice,
  level,
  fallback,
  variant,
}: {
  catalogPrice?: string | null;
  level?: string | null;
  fallback?: string;
  variant: Variant;
}) {
  const text = catalogPriceText(catalogPrice);
  const hint = level || fallback;
  if (variant === "card") {
    if (text) {
      return (
        <span className="rounded-xl px-3 py-1 text-lg font-black tabular-nums text-[#0F172A]" style={{ background: `${ORANGE}17`, boxShadow: `inset 0 0 0 1px ${ORANGE}40` }} dir="ltr">
          {catalogPrice}
        </span>
      );
    }
    if (hint) {
      return (
        <span className="rounded-xl px-3 py-1 text-sm font-black text-[#0F172A]" style={{ background: `${ORANGE}17`, boxShadow: `inset 0 0 0 1px ${ORANGE}40` }}>
          {hint}
        </span>
      );
    }
    return <span className="text-xs font-semibold text-[#94A3B8]">ללא מחיר באתר</span>;
  }
  if (variant === "detail") {
    if (text || hint) {
      return (
        <span className="flex flex-col rounded-2xl px-4 py-2" style={{ background: `${ORANGE}14`, boxShadow: `inset 0 0 0 1px ${ORANGE}40` }}>
          <span className="text-[0.7rem] font-bold text-[#64748B]">{text ? "מחיר" : "רמת מחירים"}</span>
          <span className={`${text ? "text-2xl tabular-nums" : "text-xl"} font-black text-[#0F172A]`} dir={text ? "ltr" : undefined}>
            {text ?? hint}
          </span>
        </span>
      );
    }
    return <span className="text-sm font-semibold text-[#94A3B8]">ללא מחיר באתר</span>;
  }
  if (variant === "stack") {
    if (text) return <span className="text-base font-black tabular-nums text-[#0F172A]" dir="ltr" style={{ textAlign: "right" }}>{text}</span>;
    return <span className="text-xs font-bold text-[#64748B]">{hint ?? "מחיר לפי פנייה"}</span>;
  }
  // inline
  if (text) return <span className="text-[11px] font-semibold text-[#94A3B8]" dir="ltr">{text}</span>;
  return <span className="text-[11px] font-semibold text-[#94A3B8]">{hint ?? "מחיר לפי פנייה"}</span>;
}

function Pair({
  consumer,
  agent,
  variant,
  consumerNode,
  agentNode,
}: {
  consumer: string | null;
  agent: string | null;
  variant: Variant;
  /** staff: the editable wrappers around each value */
  consumerNode?: (v: React.ReactNode) => React.ReactNode;
  agentNode?: (v: React.ReactNode) => React.ReactNode;
}) {
  const C = (v: React.ReactNode) => (consumerNode ? consumerNode(v) : v);
  const A = (v: React.ReactNode) => (agentNode ? agentNode(v) : v);
  if (variant === "detail") {
    return (
      <span className="flex flex-wrap items-stretch gap-2" data-testid="agent-price-pair">
        {C(<PriceChip label="מחיר צרכן" value={consumer} tone="consumer" size="lg" />)}
        {A(<PriceChip label="מחיר סוכן" value={agent} tone="agent" size="lg" />)}
      </span>
    );
  }
  if (variant === "card") {
    return (
      <span className="flex min-w-0 flex-col gap-1" data-testid="agent-price-pair">
        {C(<PriceChip label="מחיר צרכן" value={consumer} tone="consumer" size="sm" />)}
        {A(<PriceChip label="מחיר סוכן" value={agent} tone="agent" size="sm" />)}
      </span>
    );
  }
  if (variant === "stack") {
    return (
      <span className="flex flex-col gap-0.5" data-testid="agent-price-pair">
        <span className="flex items-baseline justify-between gap-2">
          <span className="text-[10px] font-bold text-[#64748B]">מחיר צרכן</span>
          {C(<span className="text-base font-black tabular-nums text-[#0F172A]" dir="ltr">{consumer ?? "—"}</span>)}
        </span>
        <span className="flex items-baseline justify-between gap-2">
          <span className="text-[10px] font-bold" style={{ color: AGENT }}>מחיר סוכן</span>
          {A(<span className={`text-base font-black tabular-nums ${agent ? "text-[#0F172A]" : "text-[#94A3B8]"}`} dir="ltr">{agent ?? "—"}</span>)}
        </span>
      </span>
    );
  }
  return (
    <span className="flex flex-col leading-tight" data-testid="agent-price-pair">
      {C(
        <span className="text-[11px] font-semibold text-[#64748B]">
          צרכן {consumer ? <span dir="ltr">{consumer}</span> : "—"}
        </span>,
      )}
      {A(
        <span className="text-[11px] font-semibold" style={{ color: agent ? AGENT : "#94A3B8" }}>
          סוכן {agent ? <span dir="ltr">{agent}</span> : "—"}
        </span>,
      )}
    </span>
  );
}

function PriceChip({ label, value, tone, size }: { label: string; value: string | null; tone: "consumer" | "agent"; size: "sm" | "lg" }) {
  const color = tone === "consumer" ? ORANGE : AGENT;
  const muted = !value;
  return (
    <span
      className={`flex flex-col rounded-2xl ${size === "lg" ? "px-4 py-2" : "rounded-xl px-3 py-1"}`}
      style={{ background: `${color}14`, boxShadow: `inset 0 0 0 1px ${color}40` }}
      data-testid={tone === "consumer" ? "consumer-price" : "agent-price"}
    >
      <span className={`font-bold ${size === "lg" ? "text-[0.7rem]" : "text-[10px] leading-tight"}`} style={{ color: muted ? "#94A3B8" : tone === "agent" ? AGENT : "#64748B" }}>
        {label}
      </span>
      <span className={`${size === "lg" ? "text-2xl" : "text-base"} font-black tabular-nums ${muted ? "text-[#94A3B8]" : "text-[#0F172A]"}`} dir="ltr">
        {value ?? "—"}
      </span>
    </span>
  );
}

export function AgentPackageTotal({
  items,
  note,
  onlyAgent,
}: {
  items: { id: string; amount: number | null; qty?: number }[];
  note?: string;
  onlyAgent?: boolean;
}) {
  const ap = useAgentPrices();
  if (onlyAgent && (ap.status === "agent" || ap.status === "staff")) {
    const t = agentOnlyTotal(items, ap.prices);
    return (
      <div className="rounded-2xl bg-[#070B1A] p-3.5 text-white" data-testid="agent-total">
        <div className="flex items-baseline justify-between gap-2">
          <span className="text-sm font-bold text-white/70">סה״כ מחיר סוכן ({items.length} פריטים)</span>
          <span className="text-2xl font-black tabular-nums" dir="ltr" data-testid="total">{fmtAgentShekel(t.sum)}</span>
        </div>
        {t.unpriced > 0 && <p className="mt-1 text-xs font-semibold text-white/60">{t.unpriced} פריטים בלי מחיר סוכן, המחיר בהצעה.</p>}
        {note && <p className="mt-1 text-xs font-semibold text-white/50">{note}</p>}
      </div>
    );
  }
  const consumerPriced = items.filter(i => i.amount != null);
  const consumerSum = consumerPriced.reduce((s, i) => s + (i.amount ?? 0) * unitsOf(i), 0);
  const unpriced = items.length - consumerPriced.length;
  if (!seesAgentPrices(ap)) {
    return (
      <div className="rounded-2xl bg-[#070B1A] p-3.5 text-white">
        <div className="flex items-baseline justify-between gap-2">
          <span className="text-sm font-bold text-white/70">סה״כ ({items.length} פריטים)</span>
          <span className="text-2xl font-black tabular-nums" dir="ltr" data-testid="total">
            {fmtAgentShekel(consumerSum)}
          </span>
        </div>
        {unpriced > 0 && <p className="mt-1 text-xs font-semibold text-white/60">{unpriced} פריטים ללא מחיר קבוע, המחיר בהצעה אישית.</p>}
        {note && <p className="mt-1 text-xs font-semibold text-white/50">{note}</p>}
      </div>
    );
  }
  const t = agentTotalOf(items, ap.prices);
  return (
    <div className="rounded-2xl bg-[#070B1A] p-3.5 text-white" data-testid="agent-total">
      <p className="text-sm font-bold text-white/70">סה״כ ({items.length} פריטים)</p>
      <div className="mt-1.5 flex flex-col gap-1">
        <div className="flex items-baseline justify-between gap-2">
          <span className="text-xs font-bold text-white/70">מחיר צרכן</span>
          <span className="text-xl font-black tabular-nums" dir="ltr">{fmtAgentShekel(t.consumerSum)}</span>
        </div>
        <div className="flex items-baseline justify-between gap-2">
          <span className="text-xs font-bold text-[#FDBA74]">מחיר סוכן</span>
          <span className="text-2xl font-black tabular-nums" dir="ltr">{fmtAgentShekel(t.agentSum)}</span>
        </div>
      </div>
      {t.unpriced > 0 && <p className="mt-1 text-xs font-semibold text-white/60">{t.unpriced} פריטים ללא מחיר קבוע, המחיר בהצעה אישית.</p>}
      {note && <p className="mt-1 text-xs font-semibold text-white/50">{note}</p>}
    </div>
  );
}

export function AgentTierSum({ items, highlight, onlyAgent }: { items: { id: string; amount: number | null; qty?: number }[]; highlight?: boolean; onlyAgent?: boolean }) {
  const ap = useAgentPrices();
  if (onlyAgent && (ap.status === "agent" || ap.status === "staff")) {
    const t = agentOnlyTotal(items, ap.prices);
    return (
      <>
        <span className="text-base font-black tabular-nums" dir="ltr" data-testid="agent-price">{t.known ? fmtAgentShekel(t.sum) : "—"}</span>
        <span className={`text-[11px] font-bold ${highlight ? "text-white/85" : "text-[#94A3B8]"}`}>
          {items.length} פריטים{t.unpriced ? ` · ${t.unpriced} בהצעה` : ""}
        </span>
      </>
    );
  }
  const priced = items.filter(i => i.amount != null);
  const sum = priced.reduce((s, i) => s + (i.amount ?? 0) * unitsOf(i), 0);
  const unpriced = items.length - priced.length;
  if (!seesAgentPrices(ap)) {
    return (
      <>
        <span className="text-base font-black tabular-nums" dir="ltr">{priced.length ? fmtAgentShekel(sum) : "—"}</span>
        <span className={`text-[11px] font-bold ${highlight ? "text-white/85" : "text-[#94A3B8]"}`}>
          {items.length} פריטים{unpriced ? ` · ${unpriced} בהצעה` : ""}
        </span>
      </>
    );
  }
  const t = agentTotalOf(items, ap.prices);
  return (
    <>
      <span className="flex flex-col items-center leading-tight" data-testid="agent-price-pair">
        <span className="text-[10px] font-bold opacity-80">צרכן</span>
        <span className="text-sm font-black tabular-nums" dir="ltr">{t.consumerPriced ? fmtAgentShekel(t.consumerSum) : "—"}</span>
        <span className="text-[10px] font-bold opacity-80">סוכן</span>
        <span className="text-base font-black tabular-nums" dir="ltr">{t.agentKnown ? fmtAgentShekel(t.agentSum) : "—"}</span>
      </span>
      <span className={`text-[11px] font-bold ${highlight ? "text-white/85" : "text-[#94A3B8]"}`}>
        {items.length} פריטים{t.unpriced ? ` · ${t.unpriced} בהצעה` : ""}
      </span>
    </>
  );
}
