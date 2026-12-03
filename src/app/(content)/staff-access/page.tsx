"use client";

import { useEffect, useState } from "react";

interface Entry {
  email: string;
  note: string | null;
  source: string | null;
  createdAt: string;
  locked: boolean;
  fromEnv: boolean;
  user: { name: string; isActive: boolean; hasGoogle: boolean } | null;
}

const input = "w-full rounded-xl bg-white px-3 py-2.5 text-base font-semibold outline-none ring-1 ring-[#CBD5E1] focus:ring-2 focus:ring-[#F95C19] text-right";
const ERR: Record<string, string> = {
  email: "צריך אימייל תקין.",
  already: "האימייל הזה כבר ברשימה.",
  owner: "אי אפשר להסיר את חשבון הבעלים.",
  save: "השמירה נכשלה, נסו שוב.",
};

/** Owner only: which Google emails may sign in as staff via /login. */
export default function StaffAccessPage() {
  const [rows, setRows] = useState<Entry[] | null>(null);
  const [error, setError] = useState<"" | "forbidden" | "load">("");
  const [email, setEmail] = useState("");
  const [note, setNote] = useState("");
  const [formErr, setFormErr] = useState("");
  const [busy, setBusy] = useState(false);

  const load = () =>
    fetch("/api/staff-allowlist", { cache: "no-store" })
      .then(r => (r.status === 403 ? Promise.reject("forbidden") : r.ok ? r.json() : Promise.reject("load")))
      .then(d => setRows(d.emails))
      .catch(e => setError(e === "forbidden" ? "forbidden" : "load"));

  useEffect(() => {
    load();
  }, []);

  const add = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusy(true);
    setFormErr("");
    const r = await fetch("/api/staff-allowlist", {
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
  };

  const remove = async (row: Entry) => {
    if (row.locked) return;
    if (!window.confirm(`להסיר את ${row.email} מהרשימה? חשבון המשתמש לא יימחק, אבל הוא לא יוכל להיכנס יותר לאזור הצוות.`)) return;
    const r = await fetch("/api/staff-allowlist", {
      method: "DELETE",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ email: row.email }),
    }).catch(() => null);
    if (r?.ok) setRows(cs => (cs ?? []).filter(x => x.email !== row.email));
  };

  return (
    <div className="mx-auto flex w-full max-w-lg flex-col gap-4 px-4 pb-16 pt-4" dir="rtl">
      <h1 className="text-2xl font-black text-[#0F172A]">הרשאות צוות</h1>
      <p className="text-sm font-semibold leading-relaxed text-[#64748B]">
        רק המיילים ברשימה הזאת יכולים להיכנס לאזור הצוות דרך עמוד ההתחברות. הסרה מהרשימה חוסמת כניסה, בלי למחוק את המשתמש. סוכנים נכנסים בנפרד, דרך כניסת סוכן בקטלוג.
      </p>
      {error === "forbidden" && <p className="rounded-xl bg-[#FEF2F2] p-3 text-sm font-bold text-[#B91C1C]">המסך הזה זמין רק לבעל האתר.</p>}
      {error === "load" && <p className="rounded-xl bg-[#FEF2F2] p-3 text-sm font-bold text-[#B91C1C]">לא הצלחתי לטעון את הרשימה.</p>}
      {!error && (
        <>
          <form onSubmit={add} className="flex flex-col gap-2 rounded-2xl bg-[#F8FAFC] p-4 ring-1 ring-[#E2E8F0]" data-testid="staff-allowlist-form">
            <span className="text-sm font-extrabold text-[#0F172A]">הוספת מייל</span>
            <input value={email} onChange={e => setEmail(e.target.value)} maxLength={120} inputMode="email" autoComplete="email" dir="ltr" className={input} placeholder="name@example.com" aria-label="אימייל" />
            <input value={note} onChange={e => setNote(e.target.value)} maxLength={120} className={input} placeholder="הערה (לא חובה)" aria-label="הערה" />
            {formErr && <p className="text-sm font-bold text-[#B91C1C]">{formErr}</p>}
            <button type="submit" disabled={busy} className="rounded-full bg-gradient-to-l from-[#F95C19] to-[#FF3D6E] px-5 py-3 text-base font-black text-white disabled:opacity-60">
              {busy ? "מוסיף…" : "הוספה לרשימה"}
            </button>
          </form>
          <ul className="flex flex-col gap-2" data-testid="staff-allowlist">
            {(rows ?? []).map(row => (
              <li key={row.email} className="rounded-2xl bg-white p-3 ring-1 ring-[#E2E8F0]" data-testid="staff-allowlist-row">
                <div className="flex items-start justify-between gap-2">
                  <div className="min-w-0">
                    <p className="truncate font-black text-[#0F172A]" dir="ltr">{row.email}</p>
                    {row.user && (
                      <p className="text-sm font-semibold text-[#475569]">
                        {row.user.name}
                        {!row.user.isActive ? " · לא פעיל" : ""}
                        {row.user.hasGoogle ? " · יש כניסת גוגל" : " · בלי כניסת גוגל"}
                      </p>
                    )}
                    {!row.user && <p className="text-xs font-semibold text-[#94A3B8]">אין עדיין משתמש במערכת</p>}
                    {row.note && <p className="text-xs font-semibold text-[#64748B]">{row.note === "existing app_users" ? "משתמש קיים" : row.note === "owner" ? "בעלים" : row.note}</p>}
                    {row.locked && <p className="mt-1 text-xs font-extrabold text-[#15803D]">חשבון בעלים — לא ניתן להסרה</p>}
                  </div>
                  {!row.locked && (
                    <button type="button" onClick={() => remove(row)} className="shrink-0 rounded-full px-3 py-1 text-xs font-extrabold text-[#DC2626] ring-1 ring-[#FECACA]" data-testid="staff-allowlist-remove">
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
