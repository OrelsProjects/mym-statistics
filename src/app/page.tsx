import Link from "next/link";
import { CATALOG_SHARE_TOKEN } from "@/app/(content)/sochnim/catalog";
import { DEEPSIAM_CATALOG_TOKEN } from "@/app/(content)/deepsiam/catalog";

const DEEPSIAM = `/c/${DEEPSIAM_CATALOG_TOKEN}`;
const AGENTS = `/c/${CATALOG_SHARE_TOKEN}`;

/** Public front door of 0542444505.com: only Deep Siam and the agents' catalog. */
export default function Home() {
  return (
    <main dir="rtl" className="min-h-screen bg-gradient-to-b from-[#FFF7ED] via-[#FFFBF5] to-[#F8FAFC] px-5 py-10 sm:py-16">
      <div className="mx-auto flex w-full max-w-md flex-col gap-5">
        <header className="text-center">
          <h1 className="text-3xl font-black tracking-tight text-[#0F172A]">ברוכים הבאים</h1>
          <p className="mt-2 text-sm font-semibold text-[#64748B]">בחרו לאן להיכנס</p>
        </header>
        <Link
          href={DEEPSIAM}
          data-testid="home-deepsiam"
          className="flex items-center gap-4 rounded-[1.6rem] bg-white p-4 shadow-sm ring-1 ring-[#E2E8F0] transition active:scale-[0.98]"
        >
          <span className="flex h-16 w-16 shrink-0 items-center justify-center rounded-2xl bg-[#E0F7FF]">
            <img src="/deepsiam/logo.svg" alt="" className="h-12 w-12" />
          </span>
          <span className="min-w-0 text-right">
            <span className="block text-2xl font-black text-[#0F172A]">דיפ סיאם</span>
            <span className="mt-0.5 block text-sm font-semibold text-[#64748B]">מועדון הצלילה · קטלוג ציבורי</span>
          </span>
        </Link>
        <Link
          href={AGENTS}
          data-testid="home-agents"
          className="flex items-center gap-4 rounded-[1.6rem] bg-white p-4 shadow-sm ring-1 ring-[#E2E8F0] transition active:scale-[0.98]"
        >
          <span className="flex h-16 w-16 shrink-0 items-center justify-center rounded-2xl bg-[#FFF7ED]">
            <img src="/sochnim/logo.svg" alt="" className="h-12 w-12 drop-shadow-[0_4px_14px_rgba(249,92,25,0.45)]" />
          </span>
          <span className="min-w-0 text-right">
            <span className="block text-2xl font-black text-[#0F172A]">סוכנים</span>
            <span className="mt-0.5 block text-sm font-semibold text-[#64748B]">קטלוג, הרכבת חבילה וכניסת סוכן</span>
          </span>
        </Link>
      </div>
    </main>
  );
}
