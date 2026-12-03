import type { Metadata } from "next";
import Link from "next/link";
import { getServerSession } from "next-auth";
import { redirect } from "next/navigation";
import { authOptions } from "@/auth/authOptions";
import prisma from "@/app/api/_db/db";
import { isOwnerEmail } from "@/app/api/_utils/requireOwner";
import { jerusalemToday } from "@/lib/diary/tz";
import DiaryClient from "./DiaryClient";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "יומן משימות", robots: { index: false, follow: false } };

/** Owner-only task & reminder diary. Anyone else is sent to sign in, or sees a "no access" note. */
export default async function DiaryPage() {
  const session = await getServerSession(authOptions);
  if (!session?.user) redirect("/login");
  const userId = session.user.userId;
  const u = userId ? await prisma.appUser.findUnique({ where: { id: userId }, select: { email: true } }) : null;
  if (!isOwnerEmail(u?.email)) {
    return (
      <div className="flex min-h-[100dvh] flex-col items-center justify-center gap-3 bg-[#F5F7FF] p-6 text-center font-heebo" dir="rtl">
        <p className="text-lg font-black text-[#0F172A]">אין הרשאה ליומן המשימות</p>
        <Link href="/c/uiMqxpklD6CyuyT6Hw6FAi_4" className="rounded-full bg-white px-4 py-2 text-sm font-extrabold text-[#0F172A] shadow ring-1 ring-[#E2E8F0]">חזרה לאתר</Link>
      </div>
    );
  }
  return <DiaryClient today={jerusalemToday()} />;
}
