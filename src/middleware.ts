import { ReferralOptions } from "global";
import { NextFetchEvent, NextRequest, NextResponse } from "next/server";
import nextAuthMiddleware from "next-auth/middleware";
import { phase3Destination } from "@/lib/phase3Redirects";

const getReferralOptions = (req: NextRequest): ReferralOptions => {
  const { searchParams } = req.nextUrl;

  const referralCode = searchParams.get("referralCode");

  return {
    referralCode,
  };
};

function redirectTo(req: NextRequest, destination: string) {
  const hashIndex = destination.indexOf("#");
  const path = hashIndex >= 0 ? destination.slice(0, hashIndex) : destination;
  const hash = hashIndex >= 0 ? destination.slice(hashIndex) : "";
  const url = req.nextUrl.clone();
  url.pathname = path;
  url.hash = hash;
  return NextResponse.redirect(url, 301);
}

export async function middleware(req: NextRequest, event: NextFetchEvent) {
  const destination = phase3Destination(req.nextUrl.pathname);
  if (destination) return redirectTo(req, destination);

  const { referralCode } = getReferralOptions(req);

  if (referralCode) {
    const response = NextResponse.next();

    // expire in 1 week
    const nextWeek = new Date(Date.now() + 7 * 24 * 60 * 60 * 1000);
    if (referralCode) {
      response.cookies.set("referralCode", referralCode, {
        path: "/",
        httpOnly: true,
        sameSite: "strict",
        expires: nextWeek,
      });
    }

    return response;
  }

  if (req.nextUrl.pathname === "/register" || req.nextUrl.pathname.startsWith("/register/")) {
    return (nextAuthMiddleware as unknown as (request: NextRequest, event: NextFetchEvent) => ReturnType<typeof NextResponse.next>)(req, event);
  }

  return NextResponse.next();
}

export const config = {
  matcher: [
    "/register",
    "/register/:path*",
    "/c",
    "/c/:path*",
    "/sochnim",
    "/sochnim/:path*",
    "/eilat-attractions",
    "/eilat-attractions/:path*",
    "/ipad",
    "/ipad/:path*",
    "/deeptours",
    "/deeptours/:path*",
  ],
};
