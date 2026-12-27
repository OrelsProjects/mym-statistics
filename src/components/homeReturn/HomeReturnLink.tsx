"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { Home } from "lucide-react";
import "./homeReturn.css";

/**
 * "חזרה לעמוד הראשי": a small link back to the main page (/), at the top of every page.
 * Not shown on the main page itself, and never on the iPad version (/ipad and below).
 */
export function showsHomeReturn(pathname: string | null | undefined): boolean {
  if (!pathname) return false;
  const path = pathname.length > 1 ? pathname.replace(/\/+$/, "") : pathname;
  // /test is a design preview of the main page, so it counts as the main page here.
  if (path === "/" || path === "/home" || path === "/test") return false;
  if (path === "/ipad" || path.startsWith("/ipad/")) return false;
  return true;
}

export default function HomeReturnLink() {
  const pathname = usePathname();
  if (!showsHomeReturn(pathname)) return null;
  const english = !!pathname && (pathname === "/en/deepsiam" || pathname.startsWith("/en/deepsiam/"));
  const russian = !!pathname && (pathname === "/ru/deepsiam" || pathname.startsWith("/ru/deepsiam/"));
  const label = russian ? "На главную" : english ? "Back to home" : "חזרה לעמוד הראשי";
  return (
    <div className="home-return" data-testid="home-return">
      <Link href="/" className="home-return-link" aria-label={label}>
        <Home className="home-return-ico" aria-hidden strokeWidth={1.9} />
        <span>{label}</span>
      </Link>
    </div>
  );
}
