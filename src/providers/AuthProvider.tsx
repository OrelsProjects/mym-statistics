/* eslint-disable react-hooks/exhaustive-deps */
"use client";

import { useEffect, useState } from "react";
import { useSelector } from "react-redux";
import {
  selectAuth,
  setUser as setUserAction,
} from "../lib/features/auth/authSlice";
import { usePathname, useRouter } from "next/navigation";
import Loading from "@/components/ui/loading";
import { setUserEventTracker } from "../eventTracker";
import { setUserLogger } from "../logger";
import { useSession } from "next-auth/react";
import { useAppDispatch } from "../lib/hooks/redux";
import { DefaultSession, SessionUser } from "next-auth";
import { AppUser } from "@prisma/client";
import { authRedirectFor } from "@/auth/authRedirect";
import { isAuthPage } from "@/auth/loginDestination";

export default function AuthProvider({
  children,
}: {
  children: React.ReactNode;
}) {
  const router = useRouter();
  const pathname = usePathname();
  const dispatch = useAppDispatch();
  const { user: currentUser } = useSelector(selectAuth);
  const { data: session, status } = useSession();
  const [limitedHome, setLimitedHome] = useState("/prices?tab=suppliers");
  const [limitedPaths, setLimitedPaths] = useState<string[]>([]);

  const setUser = async (user?: SessionUser & DefaultSession["user"]) => {
    try {
      const appUser: AppUser = {
        displayName: user?.name || null,
        email: user?.email || "",
        id: user?.userId || "",
        firstName: "",
        lastName: "",
        webUserId: user?.webUserId || "",
        number: "",
        gender: "",
        isActive: false,
        createdAt: new Date(),
        photoURL: user?.image || "",
      };
      dispatch(setUserAction(appUser));
    } catch (error: any) {
      console.error(error);
      dispatch(setUserAction(null));
    }
  };

  useEffect(() => {
    switch (status) {
      case "authenticated":
        // A travel agent (Google sign-in from the public pages) has no app_users row => no userId: not staff.
        // Limited supplier viewers have a userId so /prices can identify them, but they are not staff.
        if (session.user?.userId && session.user.staff !== false && !session.user.limited) {
          setUser(session.user);
        } else {
          setUser(undefined);
        }

        break;
      case "loading":
        break;
      case "unauthenticated":
        setUser(undefined);
        break;
      default:
        break;
    }
  }, [status]);

  useEffect(() => {
    setUserEventTracker(currentUser);
    setUserLogger(currentUser);
  }, [currentUser]);

  // Shared price lists (/p/<token>) and shared products (/s/<token>), shared packages (/k/<token>) are public and standalone: never redirect them.
  // /quotes ("הצעות מחיר") is gated in its own server page (signed-in agent or the owner).
  // /prices is gated in its own server page (owner, or an agent code for the agents list), so the client redirect must not interfere.
  // The Deep Siam catalog (/deepsiam and everything under it) and לינה באילת (/lodging) are public sites: guests must not be sent to sign-in.
  // /test is the public design preview of the homepage.
  const isDeepSiam = pathname === "/deepsiam" || pathname.startsWith("/deepsiam/") || pathname === "/en/deepsiam" || pathname.startsWith("/en/deepsiam/");
  const isLodging = pathname === "/lodging" || pathname.startsWith("/lodging/");
  // ציוד צלילה (/diving-equipment and its group pages) is a public category of the homepage.
  const isGear = pathname === "/diving-equipment" || pathname.startsWith("/diving-equipment/");
  // Public cancellation terms: guests must be able to read the page without signing in.
  const isCancellation = pathname === "/cancellation-policy";
  const isPublicShare = isDeepSiam || isLodging || isGear || isCancellation || pathname === "/" || pathname === "/test" || pathname === "/prices" || pathname.startsWith("/p/") || pathname.startsWith("/s/") || pathname.startsWith("/c/") || pathname === "/eilat-attractions" || pathname.startsWith("/eilat-attractions/") || pathname.startsWith("/k/") || pathname === "/ipad" || pathname.startsWith("/ipad/") || pathname === "/agent" || pathname.startsWith("/agent/") || pathname === "/quotes" || pathname.startsWith("/quotes/");
  // /messages is gated in its server page (login redirect or "אין הרשאה"). Render it so that gate runs.
  const isMessagesGate = pathname === "/messages";
  const isLimited = status === "authenticated" && !!session?.user?.limited;

  useEffect(() => {
    if (!isLimited) return;
    fetch("/api/user-permissions/me", { cache: "no-store" })
      .then(r => (r.ok ? r.json() : null))
      .then(d => {
        if (!d?.permissions) return;
        if (typeof d.home === "string") setLimitedHome(d.home);
        const paths: string[] = [];
        if (d.permissions.messages) paths.push("/messages", "/folders");
        if (d.permissions.activity) paths.push("/activity");
        if (d.permissions["supplier_prices:view"]) paths.push("/prices");
        setLimitedPaths(paths);
      })
      .catch(() => {});
  }, [isLimited]);
  const isAgentOnly = status === "authenticated" && !session?.user?.userId;
  const isStaff = status === "authenticated" && !!session?.user?.userId && !isLimited && session?.user?.staff !== false;

  useEffect(() => {
    const to = authRedirectFor({
      status,
      pathname,
      publicShare: isPublicShare,
      messagesGate: isMessagesGate,
      staff: isStaff,
      limited: isLimited,
      limitedHome,
      limitedAllowed: limitedPaths.length === 0 || limitedPaths.some(p => pathname === p || pathname.startsWith(p + "/")),
    });
    if (to) router.push(to);
  }, [status, pathname, isPublicShare, isMessagesGate, session?.user?.userId, isStaff, isLimited, limitedHome, limitedPaths, router]);

  const redirectingSignedInFromAuthPage =
    status === "authenticated" && !isAgentOnly && isAuthPage(pathname);

  if ((status === "loading" || isAgentOnly || redirectingSignedInFromAuthPage) && !isPublicShare && !isMessagesGate) {
    return (
      <div className="w-screen h-screen flex items-center justify-center">
        <Loading className="w-20 h-20" />
      </div>
    );
  }

  return children;
}
