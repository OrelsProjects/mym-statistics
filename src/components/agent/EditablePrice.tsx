"use client";

import React, { useEffect, useLayoutEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { Check, Pencil, X } from "lucide-react";
import { setSharedPrice, type AgentPriceEntry } from "./AgentProductPrice";

/**
 * STAFF ONLY (rendered only when /api/agent/prices answered { staff: true }): tap a price to edit it.
 * Saves one field via PATCH /api/catalog-prices, which re-checks the owner session server-side.
 * `popover` = the price sits inside a link/button (search rows, package builder lists), so the editor opens in a small
 * floating box instead of inside the row. Every event is stopped so the parent link/button never fires.
 */
export function EditablePrice({
  itemId,
  field,
  value,
  label,
  popover,
  entry,
  children,
}: {
  itemId: string;
  field: "consumer" | "agent";
  value: number | null;
  label: string;
  popover?: boolean;
  entry: AgentPriceEntry;
  children: React.ReactNode;
}) {
  const [open, setOpen] = useState(false);
  const [draft, setDraft] = useState("");
  const [saving, setSaving] = useState(false);
  const [err, setErr] = useState<string | null>(null);
  const [pos, setPos] = useState<{ top: number; left: number } | null>(null);
  const triggerRef = useRef<HTMLSpanElement>(null);
  const boxRef = useRef<HTMLFormElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);

  const stop = (e: React.SyntheticEvent) => {
    e.stopPropagation();
  };
  const begin = (e: React.SyntheticEvent) => {
    e.preventDefault();
    e.stopPropagation();
    setDraft(value != null ? String(value) : "");
    setErr(null);
    setOpen(true);
  };
  const cancel = () => {
    setOpen(false);
    setErr(null);
  };

  useEffect(() => {
    if (open) setTimeout(() => inputRef.current?.select(), 0);
  }, [open]);

  useLayoutEffect(() => {
    if (!open || !popover) return;
    const place = () => {
      const r = triggerRef.current?.getBoundingClientRect();
      if (!r) return;
      const w = 248;
      const left = Math.min(Math.max(8, r.left + r.width / 2 - w / 2), window.innerWidth - w - 8);
      const below = r.bottom + 6;
      const top = below + 120 > window.innerHeight ? Math.max(8, r.top - 126) : below;
      setPos({ top, left });
    };
    place();
    window.addEventListener("scroll", place, true);
    window.addEventListener("resize", place);
    return () => {
      window.removeEventListener("scroll", place, true);
      window.removeEventListener("resize", place);
    };
  }, [open, popover]);

  useEffect(() => {
    if (!open || !popover) return;
    const onDown = (e: PointerEvent) => {
      if (boxRef.current && !boxRef.current.contains(e.target as Node)) cancel();
    };
    document.addEventListener("pointerdown", onDown, true);
    return () => document.removeEventListener("pointerdown", onDown, true);
  }, [open, popover]);

  const save = async () => {
    const t = draft.trim();
    const n = t === "" ? null : Number(t);
    if (n != null && !(Number.isInteger(n) && n >= 0 && n <= 1_000_000)) {
      setErr("מחיר בשקלים שלמים");
      return;
    }
    if (n === value) {
      cancel();
      return;
    }
    setSaving(true);
    setErr(null);
    try {
      const res = await fetch("/api/catalog-prices", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        credentials: "same-origin",
        body: JSON.stringify({ itemId, field, value: n }),
      });
      if (res.status === 401 || res.status === 403) throw new Error("auth");
      if (!res.ok) throw new Error("save");
      const d = (await res.json()) as { consumer?: number | null; agent?: number | null };
      setSharedPrice(itemId, { consumer: d.consumer ?? null, agent: d.agent ?? null });
      setOpen(false);
    } catch (e) {
      setErr((e as Error).message === "auth" ? "אין הרשאה – התחבר כצוות" : "השמירה נכשלה");
    } finally {
      setSaving(false);
    }
  };

  const editor = (
    <form
      ref={boxRef}
      data-testid={`price-edit-${field}`}
      dir="rtl"
      onSubmit={e => {
        e.preventDefault();
        e.stopPropagation();
        void save();
      }}
      onClick={stop}
      onPointerDown={stop}
      onMouseDown={stop}
      onKeyDown={e => {
        e.stopPropagation();
        if (e.key === "Escape") {
          e.preventDefault();
          cancel();
        }
      }}
      className={
        popover
          ? "fixed z-[1000] flex w-[248px] flex-col gap-1.5 rounded-2xl bg-white p-2.5 text-right shadow-[0_12px_40px_rgba(15,23,42,0.25)] ring-1 ring-[#E2E8F0]"
          : "flex flex-col gap-1 rounded-2xl bg-white p-1.5 ring-2 ring-[#0F172A]"
      }
      style={popover ? { top: pos?.top ?? -9999, left: pos?.left ?? -9999 } : undefined}
    >
      <span className="text-[11px] font-bold text-[#64748B]">{label}</span>
      <span className="flex items-center gap-1">
        <span className="text-base font-black text-[#0F172A]">₪</span>
        <input
          ref={inputRef}
          value={draft}
          onChange={e => setDraft(e.target.value.replace(/[^\d]/g, ""))}
          inputMode="numeric"
          dir="ltr"
          aria-label={`${label} בשקלים`}
          placeholder={field === "consumer" ? "מחיר הקטלוג" : "ללא"}
          disabled={saving}
          className="h-11 w-[5.5rem] min-w-0 rounded-lg bg-[#F8FAFC] px-2 text-center text-base font-black tabular-nums text-[#0F172A] outline-none ring-1 ring-[#CBD5E1] focus:ring-2 focus:ring-[#0F172A]"
        />
        <button type="submit" disabled={saving} aria-label="שמירה" data-testid="price-edit-save" className="flex h-11 w-11 shrink-0 items-center justify-center rounded-lg bg-[#0F172A] text-white disabled:opacity-60">
          <Check className="h-5 w-5" />
        </button>
        <button
          type="button"
          onClick={e => {
            e.stopPropagation();
            cancel();
          }}
          aria-label="ביטול"
          data-testid="price-edit-cancel"
          className="flex h-11 w-11 shrink-0 items-center justify-center rounded-lg text-[#334155] ring-1 ring-[#CBD5E1]"
        >
          <X className="h-5 w-5" />
        </button>
      </span>
      {err && <span className="text-[11px] font-bold text-[#DC2626]">{err}</span>}
      {!err && field === "consumer" && <span className="text-[10px] font-semibold text-[#94A3B8]">ריק = מחיר הקטלוג</span>}
    </form>
  );

  if (open && !popover) return editor;
  return (
    <>
      <span
        ref={triggerRef}
        role="button"
        tabIndex={0}
        data-testid={`price-editable-${field}`}
        aria-label={`עריכת ${label}`}
        title={`עריכת ${label}`}
        onClick={begin}
        onKeyDown={e => {
          if (e.key === "Enter" || e.key === " ") begin(e);
        }}
        className="relative inline-flex cursor-pointer items-center gap-1 rounded-xl outline-none focus-visible:ring-2 focus-visible:ring-[#0F172A]"
      >
        {children}
        <Pencil className="h-3.5 w-3.5 shrink-0 text-[#64748B]" aria-hidden />
      </span>
      {open && popover && typeof document !== "undefined" ? createPortal(editor, document.body) : null}
    </>
  );
}
