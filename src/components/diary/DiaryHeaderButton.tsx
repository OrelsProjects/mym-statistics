"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { CalendarDays } from "lucide-react";
import { useSession } from "next-auth/react";

/**
 * «משימות» round button (opens the task diary at /diary) on the right edge of the agents-catalog header card, level with the middle of the logo
 * (between «כניסת סוכן» above and «הרכיבו חבילה» below). Shown only when the signed-in account is the owner:
 * nothing is rendered for the public, agents or other staff (the server page is rendered the same for everyone;
 * visibility is decided here from /api/diary/access, which answers 200 only for the owner).
 */
export function DiaryHeaderButton() {
  const { data: session, status } = useSession();
  const [allowed, setAllowed] = useState(false);
  const staff = status === "authenticated" && !!session?.user?.userId;

  useEffect(() => {
    if (!staff) {
      setAllowed(false);
      return;
    }
    let cancelled = false;
    fetch("/api/diary/access", { cache: "no-store", credentials: "same-origin" })
      .then(r => { if (!cancelled) setAllowed(r.ok); })
      .catch(() => { if (!cancelled) setAllowed(false); });
    return () => { cancelled = true; };
  }, [staff]);

  if (!allowed) return null;
  return (
    <Link
      href="/diary"
      data-testid="diary-button"
      aria-label="משימות"
      className="absolute right-1 top-[calc(4.6rem+4rem-1.75rem)] z-10 flex h-14 w-14 flex-col items-center justify-center gap-0.5 rounded-full text-[0.72rem] font-black leading-none text-white shadow-lg ring-2 ring-white"
      style={{ background: "linear-gradient(135deg, #1b1140 0%, #6a3fe0 50%, #07a0c6 100%)" }}
    >
      <CalendarDays className="h-5 w-5" strokeWidth={2.4} />
      <span>משימות</span>
    </Link>
  );
}
