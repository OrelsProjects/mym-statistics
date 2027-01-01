"use client";

import { useEffect, useMemo, useState } from "react";
import { Switch } from "@/components/ui/switch";
import {
  ACTIVITY_CHILD_PERMISSIONS,
  PERMISSION_LABELS,
  type Permission,
  type PermissionMap,
} from "@/lib/permissions";

interface Entry {
  email: string;
  note: string | null;
  source: string | null;
  createdAt: string;
  locked: boolean;
  user: { name: string; isActive: boolean } | null;
}

const input =
  "w-full rounded-xl bg-white px-3 py-2.5 text-base font-semibold outline-none ring-1 ring-[#CBD5E1] focus:ring-2 focus:ring-[#cbeae8] text-right";
const aquaBtn =
  "rounded-full border border-[#cbeae8] bg-[#e3f5f4] px-5 py-3 text-base font-black text-[#0b4f5e] disabled:opacity-60";
const ERR: Record<string, string> = {
  email: "צריך אימייל תקין.",
  already: "האימייל הזה כבר ברשימה.",
  owner: "אי אפשר לשנות את חשבון הבעלים.",
  save: "השמירה נכשלה, נסו שוב.",
  permission: "ההרשאה הזאת לא מוכרת.",
};

const TOGGLE_ORDER: Permission[] = [
  "supplier_prices:view",
  "activity",
  "activity:intro",
  "activity:guided",
  "activity:refresher",
  "messages",
];

/** Owner only: pick an email and turn permission toggles on or off. */
export default function MessagesAccessPage() {
  const [rows, setRows] = useState<Entry[] | null>(null);
  const [known, setKnown] = useState<string[]>([]);
  const [error, setError] = useState<"" | "forbidden" | "load">("");
  const [email, setEmail] = useState("");
  const [note, setNote] = useState("");
  const [formErr, setFormErr] = useState("");
  const [busy, setBusy] = useState(false);
  const [query, setQuery] = useState("");
  const [selected, setSelected] = useState("");
  const [typed, setTyped] = useState("");
  const [perms, setPerms] = useState<PermissionMap | null>(null);
  const [locked, setLocked] = useState(false);
  const [toggleErr, setToggleErr] = useState("");
  const [saving, setSaving] = useState<Permission | "">("");
  const [catalogMsg, setCatalogMsg] = useState("");

  const load = () =>
    fetch("/api/messages-allowlist", { cache: "no-store" })
      .then(r => (r.status === 403 ? Promise.reject("forbidden") : r.ok ? r.json() : Promise.reject("load")))
      .then(d => setRows(d.emails))
      .catch(e => setError(e === "forbidden" ? "forbidden" : "load"));

  const loadKnown = () =>
    fetch("/api/user-permissions", { cache: "no-store" })
      .then(r => (r.ok ? r.json() : null))
      .then(d => {
        if (Array.isArray(d?.emails)) setKnown(d.emails);
      })
      .catch(() => {});

  useEffect(() => {
    load();
    loadKnown();
  }, []);

  const matches = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return known.slice(0, 12);
    return known.filter(e => e.includes(q)).slice(0, 12);
  }, [known, query]);

  const openEmail = async (raw: string) => {
    const next = raw.trim().toLowerCase();
    setSelected(next);
    setToggleErr("");
    setPerms(null);
    if (!next) return;
    const r = await fetch(`/api/user-permissions?email=${encodeURIComponent(next)}`, { cache: "no-store" }).catch(() => null);
    const d = await r?.json().catch(() => null);
    if (!r?.ok) {
      setToggleErr(ERR[d?.error] ?? "לא הצלחתי לטעון את ההרשאות.");
      return;
    }
    setPerms(d.permissions);
    setLocked(!!d.locked);
  };

  const toggle = async (permission: Permission, enabled: boolean) => {
    if (!selected || locked || !perms) return;
    const previous = perms;
    setPerms({ ...perms, [permission]: enabled });
    setSaving(permission);
    setToggleErr("");
    const r = await fetch("/api/user-permissions", {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ email: selected, permission, enabled }),
    }).catch(() => null);
    const d = await r?.json().catch(() => null);
    setSaving("");
    if (!r?.ok) {
      setPerms(previous);
      setToggleErr(ERR[d?.error] ?? ERR.save);
      return;
    }
    setPerms(d.permissions);
    await load();
    await loadKnown();
  };

  const add = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusy(true);
    setFormErr("");
    const r = await fetch("/api/messages-allowlist", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ email, note }),
    }).catch(() => null);
    setBusy(false);
    const d = await r?.json().catch(() => null);
    if (!r?.ok) return setFormErr(ERR[d?.error] ?? ERR.save);
    setEmail("");
    setNote("");
    await load();
    await loadKnown();
  };

  const remove = async (row: Entry) => {
    if (row.locked) return;
    if (!window.confirm(`להסיר את ${row.email} מעמוד ההודעות? המשתמש לא יימחק.`)) return;
    const r = await fetch("/api/messages-allowlist", {
      method: "DELETE",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ email: row.email }),
    }).catch(() => null);
    if (r?.ok) {
      setRows(cs => (cs ?? []).filter(x => x.email !== row.email));
      if (selected === row.email) await openEmail(row.email);
    }
  };

  return (
    <div className="mx-auto flex w-full max-w-lg flex-col gap-5 px-4 pb-16 pt-4" dir="rtl">
      <h1 className="text-2xl font-black text-[#0F172A]">הרשאות</h1>
      <p className="text-sm font-semibold leading-relaxed text-[#64748B]">
        בוחרים מייל, ואז מדליקים מתג לכל פריט. מיילים שכבר ברשימת ההודעות ממשיכים לקבל את הגישה שהייתה להם.
      </p>
      {error === "forbidden" && <p className="rounded-xl bg-[#FEF2F2] p-3 text-sm font-bold text-[#B91C1C]">המסך הזה זמין רק לבעל האתר.</p>}
      {error === "load" && <p className="rounded-xl bg-[#FEF2F2] p-3 text-sm font-bold text-[#B91C1C]">לא הצלחתי לטעון את הרשימה.</p>}
      {!error && (
        <>
          <section className="flex flex-col gap-3 rounded-2xl bg-white p-4 ring-1 ring-[#E2E8F0]" data-testid="permissions-picker">
            <span className="text-sm font-extrabold text-[#0F172A]">בחירת משתמש</span>
            <input
              value={query}
              onChange={e => setQuery(e.target.value)}
              dir="ltr"
              className={input}
              placeholder="חיפוש מייל"
              aria-label="חיפוש מייל"
              data-testid="permissions-search"
            />
            <ul className="flex flex-col gap-1" data-testid="permissions-email-list">
              {matches.map(item => (
                <li key={item}>
                  <button
                    type="button"
                    onClick={() => openEmail(item)}
                    className={`w-full rounded-xl px-3 py-2 text-right text-sm font-bold ${selected === item ? "border border-[#cbeae8] bg-[#e3f5f4] text-[#0b4f5e]" : "bg-[#F8FAFC] text-[#0F172A]"}`}
                    data-testid="permissions-email-option"
                  >
                    <span dir="ltr">{item}</span>
                  </button>
                </li>
              ))}
            </ul>
            <div className="flex flex-col gap-2">
              <input
                value={typed}
                onChange={e => setTyped(e.target.value)}
                dir="ltr"
                className={input}
                placeholder="או הקלידו מייל חדש"
                aria-label="מייל חדש"
                data-testid="permissions-new-email"
              />
              <button type="button" className={aquaBtn} onClick={() => openEmail(typed)} data-testid="permissions-open-typed">
                הצגת הרשאות
              </button>
            </div>
          </section>

          {selected && (
            <section className="flex flex-col gap-2 rounded-2xl bg-white p-4 ring-1 ring-[#E2E8F0]" data-testid="permissions-toggles">
              <p className="font-black text-[#0F172A]" dir="ltr">{selected}</p>
              {locked && <p className="text-xs font-extrabold text-[#15803D]">חשבון בעלים — ההרשאות נעולות ופתוחות</p>}
              {toggleErr && <p className="text-sm font-bold text-[#B91C1C]" data-testid="permissions-error">{toggleErr}</p>}
              {!perms && !toggleErr && <p className="text-sm font-semibold text-[#64748B]">טוען…</p>}
              {perms &&
                TOGGLE_ORDER.map(key => {
                  const child = (ACTIVITY_CHILD_PERMISSIONS as readonly string[]).includes(key);
                  const disabled = locked || saving === key || (child && !perms.activity);
                  return (
                    <div
                      key={key}
                      className={`flex items-center justify-between gap-3 rounded-xl px-3 py-2.5 ${child ? "mr-4 bg-[#F8FAFC]" : "bg-white"}`}
                      data-testid={`permission-row-${key}`}
                    >
                      <span className="text-sm font-extrabold text-[#0F172A]">
                        {PERMISSION_LABELS[key]}
                        {key === "supplier_prices:view" ? <span className="mr-1 text-xs font-semibold text-[#64748B]">צפייה בלבד</span> : null}
                      </span>
                      <Switch
                        key={`${key}-${perms[key] ? "1" : "0"}`}
                        checked={!!perms[key]}
                        defaultChecked={!!perms[key]}
                        disabled={disabled}
                        onCheckedChange={checked => toggle(key, checked)}
                        aria-label={PERMISSION_LABELS[key]}
                        className="data-[state=checked]:bg-[#0b4f5e] data-[state=unchecked]:bg-[#E2E8F0]"
                      />
                    </div>
                  );
                })}
            </section>
          )}

          <section className="flex flex-col gap-2 rounded-2xl bg-white p-4 ring-1 ring-[#E2E8F0]" data-testid="supplier-catalog-upload">
            <span className="text-sm font-extrabold text-[#0F172A]">ייבוא מחירון ספקים</span>
            <p className="text-xs font-semibold leading-relaxed text-[#64748B]">
              הקובץ נשמר במסד הנתונים ולא נשאר באתר הציבורי. רק בעל האתר יכול להעלות.
            </p>
            <input
              type="file"
              accept="application/json,.json"
              aria-label="קובץ מחירון ספקים"
              className="text-sm"
              onChange={async e => {
                const file = e.target.files?.[0];
                if (!file) return;
                setCatalogMsg("");
                try {
                  const payload = JSON.parse(await file.text());
                  const r = await fetch("/api/supplier-prices/catalog", {
                    method: "PUT",
                    headers: { "Content-Type": "application/json" },
                    body: JSON.stringify(payload),
                  });
                  setCatalogMsg(r.ok ? "המחירון נשמר." : "השמירה נכשלה, נסו שוב.");
                } catch {
                  setCatalogMsg("הקובץ לא תקין.");
                }
              }}
            />
            {catalogMsg && <p className="text-sm font-bold text-[#0b4f5e]">{catalogMsg}</p>}
          </section>

          <form onSubmit={add} className="flex flex-col gap-2 rounded-2xl bg-[#F8FAFC] p-4 ring-1 ring-[#E2E8F0]" data-testid="messages-allowlist-form">
            <span className="text-sm font-extrabold text-[#0F172A]">הוספת מייל לרשימת ההודעות</span>
            <input value={email} onChange={e => setEmail(e.target.value)} maxLength={120} inputMode="email" autoComplete="email" dir="ltr" className={input} placeholder="name@example.com" aria-label="אימייל" />
            <input value={note} onChange={e => setNote(e.target.value)} maxLength={120} className={input} placeholder="הערה (לא חובה)" aria-label="הערה" />
            {formErr && <p className="text-sm font-bold text-[#B91C1C]">{formErr}</p>}
            <button type="submit" disabled={busy} className={aquaBtn}>
              {busy ? "מוסיף…" : "הוספה לרשימה"}
            </button>
          </form>
          <ul className="flex flex-col gap-2" data-testid="messages-allowlist">
            {(rows ?? []).map(row => (
              <li key={row.email} className="rounded-2xl bg-white p-3 ring-1 ring-[#E2E8F0]" data-testid="messages-allowlist-row">
                <div className="flex items-start justify-between gap-2">
                  <div className="min-w-0">
                    <p className="truncate font-black text-[#0F172A]" dir="ltr">{row.email}</p>
                    {row.user && (
                      <p className="text-sm font-semibold text-[#475569]">
                        {row.user.name}
                        {!row.user.isActive ? " · לא פעיל" : ""}
                      </p>
                    )}
                    {row.note && row.note !== "owner" && <p className="text-xs font-semibold text-[#64748B]">{row.note}</p>}
                    {row.locked && <p className="mt-1 text-xs font-extrabold text-[#15803D]">חשבון בעלים — לא ניתן להסרה</p>}
                  </div>
                  {!row.locked && (
                    <button type="button" onClick={() => remove(row)} className="shrink-0 rounded-full px-3 py-1 text-xs font-extrabold text-[#DC2626] ring-1 ring-[#FECACA]" data-testid="messages-allowlist-remove">
                      הסרה
                    </button>
                  )}
                </div>
              </li>
            ))}
          </ul>
        </>
      )}
    </div>
  );
}
