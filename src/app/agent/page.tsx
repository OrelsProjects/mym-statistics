"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { signOut } from "next-auth/react";
import { Photo, startAgentLogin } from "@/components/agent/AgentCircle";

interface QuoteRow {
  id: string;
  createdAt: string;
  format: string;
  packageUrl: string;
  groupType: string | null;
  tier: string | null;
  people: string | null;
  dates: string | null;
  days: string | null;
  itemCount: number;
  totalFixed: number;
}
interface Me {
  signedIn: boolean;
  staff?: boolean;
  linked?: boolean;
  verified?: boolean;
  via?: "code" | "google";
  name?: string | null;
  email?: string;
  image?: string | null;
  code?: string;
  contact?: { agentName: string | null; agentPhone: string | null; agentEmail: string | null };
  quotes?: QuoteRow[];
}

const CATALOG = "/c/uiMqxpklD6CyuyT6Hw6FAi_4";
const LINK_ERR: Record<string, string> = {
  code: "הקוד לא מוכר לנו. כדאי לבדוק אותו מול מי שמסר לכם אותו.",
  taken: "הקוד הזה כבר מקושר לחשבון גוגל אחר. פנו אלינו ונסדר.",
  already: "החשבון שלכם כבר מקושר לקוד.",
  unverified: "האימייל בחשבון הגוגל לא מאומת, לכן אי אפשר לקשר קוד.",
  slow: "יותר מדי ניסיונות. נסו שוב בעוד כמה דקות.",
  staff: "החשבון הזה שייך לצוות, לא לסוכן.",
};
const when = (iso: string) => new Date(iso).toLocaleString("he-IL", { timeZone: "Asia/Jerusalem", day: "2-digit", month: "2-digit", year: "2-digit", hour: "2-digit", minute: "2-digit" });
const card = "rounded-2xl bg-white p-4 shadow-sm ring-1 ring-[#E2E8F0]";

/** The signed-in travel agent's own area. Allowlisted staff with a matching code also see their agent details here. */
export default function AgentAreaPage() {
  const [me, setMe] = useState<Me | null>(null);
  const [code, setCode] = useState("");
  const [err, setErr] = useState("");
  const [busy, setBusy] = useState(false);

  const load = useCallback(async () => {
    const r = await fetch("/api/agent/me?quotes=1", { cache: "no-store" }).catch(() => null);
    setMe(r?.ok ? await r.json() : { signedIn: false });
  }, []);
  useEffect(() => { load(); }, [load]);

  const link = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusy(true);
    setErr("");
    const r = await fetch("/api/agent/link", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ code }) }).catch(() => null);
    const d = await r?.json().catch(() => null);
    setBusy(false);
    if (!r?.ok) return setErr(LINK_ERR[d?.error] ?? "הקישור נכשל, נסו שוב.");
    setCode("");
    load();
  };

  return (
    <div className="min-h-[100dvh] bg-[#F8FAFC] font-heebo" dir="rtl">
      <div className="mx-auto flex w-full max-w-xl flex-col gap-3 px-3 pb-16 pt-4">
        <div className="flex items-center justify-between">
          <h1 className="text-2xl font-extrabold text-[#0F172A]">האזור שלי · סוכנים</h1>
          <Link href={CATALOG} className="rounded-full bg-white px-3 py-1.5 text-sm font-extrabold text-[#C2410C] ring-1 ring-[#FED7AA]">לקטלוג</Link>
        </div>

        {!me && <p className="text-sm font-bold text-[#64748B]">טוענת…</p>}

        {me && !me.signedIn && (
          <section className={`${card} flex flex-col items-center gap-3 text-center`}>
            <p className="text-base font-bold text-[#334155]">התחברו עם חשבון הגוגל שלכם כדי לראות את המחירון האישי, לקבל הצעות מחיר מוכנות עם הפרטים שלכם ולראות את ההצעות הקודמות.</p>
            <button onClick={() => startAgentLogin(window.location.href)} data-testid="agent-area-login" className="rounded-xl px-5 py-3 text-base font-black text-white" style={{ background: "linear-gradient(135deg, #FF8A00 0%, #FF4D00 48%, #FF2D55 100%)" }}>
              כניסת סוכן עם Google
            </button>
          </section>
        )}

        {me?.signedIn && (
          <section className={`${card} flex items-center gap-3`} data-testid="agent-profile">
            <Photo src={me.image} name={me.name} email={me.email} size={64} />
            <div className="min-w-0 flex-1">
              <p className="truncate text-lg font-black text-[#0F172A]">{me.name}</p>
              <p className="truncate text-sm font-semibold text-[#64748B]" dir="ltr">{me.email || me.code}</p>
            </div>
            <button onClick={() => {
              if (me.via === "code") {
                fetch("/api/agent/logout", { method: "POST", credentials: "same-origin" }).finally(() => { window.location.href = CATALOG; });
                return;
              }
              signOut({ callbackUrl: CATALOG });
            }} data-testid="agent-area-logout" className="shrink-0 rounded-full px-3 py-1.5 text-sm font-extrabold text-[#DC2626] ring-1 ring-[#FECACA]">יציאה</button>
          </section>
        )}

        {me?.signedIn && me.staff && !me.linked && (
          <section className={card}>
            <p className="text-sm font-bold text-[#334155]">אתם מחוברים כצוות. האזור הזה מיועד לסוכנים.</p>
            <Link href="/messages" className="mt-2 inline-block text-sm font-extrabold text-[#C2410C] underline">לאתר הניהול</Link>
          </section>
        )}
        {me?.signedIn && me.staff && me.linked && (
          <p className="text-xs font-semibold text-[#64748B]">יש לכם גם גישה להודעות. <Link href="/messages" className="font-extrabold text-[#C2410C] underline">לאתר הניהול</Link></p>
        )}

        {me?.signedIn && !me.staff && !me.linked && (
          <section className={`${card} flex flex-col gap-2`} data-testid="agent-link">
            <h2 className="text-base font-black text-[#0F172A]">קישור לקוד הסוכן שלי</h2>
            <p className="text-sm font-medium text-[#64748B]">אם כתובת הגוגל שלכם רשומה אצלנו על קוד סוכן, הקישור נעשה אוטומטית. אחרת, הקלידו פעם אחת את הקוד שקיבלתם מאיתנו.</p>
            <form onSubmit={link} className="flex flex-col gap-2">
              <input value={code} onChange={e => { setCode(e.target.value); setErr(""); }} maxLength={40} dir="ltr" autoCapitalize="none" spellCheck={false} placeholder="קוד סוכן" data-testid="agent-link-code" className="w-full rounded-xl bg-white px-3 py-2.5 text-right text-base font-semibold outline-none ring-1 ring-[#CBD5E1] focus:ring-2 focus:ring-[#F95C19]" />
              {err && <p className="text-sm font-bold text-[#DC2626]" role="alert">{err}</p>}
              <button disabled={busy || code.trim().length < 4} className="rounded-xl bg-[#F95C19] py-2.5 text-base font-black text-white disabled:opacity-50">{busy ? "מקשרת…" : "קישור הקוד"}</button>
            </form>
          </section>
        )}

        {me?.signedIn && me.linked && me.contact && (
          <section className={`${card} flex flex-col gap-1.5`} data-testid="agent-linked">
            <div className="flex items-center justify-between gap-2">
              <h2 className="text-base font-black text-[#0F172A]">הקוד שלי</h2>
              <span className="rounded-full bg-[#DCFCE7] px-2 py-0.5 text-xs font-black text-[#16A34A]">מקושר ✓</span>
            </div>
            <p className="font-mono text-lg font-black text-[#0F172A]" dir="ltr">{me.code}</p>
            <div className="flex flex-col gap-0.5 text-sm font-semibold text-[#334155]">
              <span>{me.contact.agentName}</span>
              <span dir="ltr" className="text-right">{me.contact.agentPhone}</span>
              <span dir="ltr" className="text-right">{me.contact.agentEmail}</span>
            </div>
            <p className="text-xs font-semibold text-[#64748B]">בהצעות המחיר שתפיקו בזמן שאתם מחוברים, המחירון האישי שלכם והפרטים האלה יופיעו אוטומטית.</p>
            <Link href={CATALOG} className="self-start text-sm font-extrabold text-[#C2410C] underline">לבניית חבילה</Link>
          </section>
        )}

        {me?.signedIn && me.linked && (
          <section className="flex flex-col gap-2" data-testid="agent-quotes">
            <h2 className="text-base font-black text-[#0F172A]">ההצעות שלי</h2>
            {me.quotes && me.quotes.length === 0 && <p className="text-sm font-bold text-[#64748B]">עוד לא הופקו הצעות עם הקוד שלכם.</p>}
            {me.quotes?.map(q => (
              <article key={q.id} className="flex flex-col gap-0.5 rounded-2xl bg-white p-3 shadow-sm ring-1 ring-[#E2E8F0]">
                <div className="flex items-center justify-between text-sm font-black text-[#0F172A]">
                  <span>{when(q.createdAt)}</span>
                  <span className="rounded-full bg-[#FFF7ED] px-2 py-0.5 text-xs text-[#C2410C]">{q.format === "pdf" ? "PDF" : "Word"}</span>
                </div>
                <p className="text-xs font-semibold text-[#64748B]">{[q.groupType, q.tier, q.people && `${q.people} אנשים`, q.dates, q.days].filter(Boolean).join(" · ")}</p>
                <div className="flex items-center justify-between text-xs font-bold text-[#64748B]">
                  <span>{q.itemCount} פריטים · ₪{q.totalFixed.toLocaleString("en-US")}</span>
                  <a href={q.packageUrl} className="text-[#F95C19] underline">לחבילה</a>
                </div>
              </article>
            ))}
          </section>
        )}
      </div>
    </div>
  );
}
