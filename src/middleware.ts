import { ReferralOptions } from "global";
import { NextFetchEvent, NextRequest, NextResponse } from "next/server";
import nextAuthMiddleware from "next-auth/middleware";
import { phase3Destination } from "@/lib/phase3Redirects";
import { deepsiamSlugDestination } from "@/lib/deepsiamSlugRedirects";
import { attractionsNotFoundHtml, isUnknownAttractionsPath, isUnknownLodgingPath, lodgingNotFoundHtml } from "@/lib/publicNotFound";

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

  const deepsiamSlug = deepsiamSlugDestination(req.nextUrl.pathname);
  if (deepsiamSlug) return redirectTo(req, deepsiamSlug);

  if (req.nextUrl.pathname === "/en/deepsiam/equipment" || req.nextUrl.pathname.startsWith("/en/deepsiam/equipment/")) {
    return redirectTo(req, req.nextUrl.pathname.replace(/^\/en/, ""));
  }
  if (req.nextUrl.pathname === "/en/deepsiam/promotions/jacobeilat") {
    return redirectTo(req, "/lodging");
  }
  if (req.nextUrl.pathname === "/ru/deepsiam/equipment" || req.nextUrl.pathname.startsWith("/ru/deepsiam/equipment/")) {
    return redirectTo(req, req.nextUrl.pathname.replace(/^\/ru/, ""));
  }
  if (req.nextUrl.pathname === "/ru/deepsiam/promotions/jacobeilat") {
    return redirectTo(req, "/lodging");
  }

  if (isUnknownAttractionsPath(req.nextUrl.pathname)) {
    return new NextResponse(attractionsNotFoundHtml(), {
      status: 404,
      headers: { "content-type": "text/html; charset=utf-8", "x-robots-tag": "noindex, follow" },
    });
  }
  if (isUnknownLodgingPath(req.nextUrl.pathname)) {
    return new NextResponse(lodgingNotFoundHtml(), {
      status: 404,
      headers: { "content-type": "text/html; charset=utf-8", "x-robots-tag": "noindex, follow" },
    });
  }

  const { referralCode } = getReferralOptions(req);

  if (referralCode) {
    const requestHeaders = new Headers(req.headers);
    requestHeaders.set("x-pathname", req.nextUrl.pathname);
    const response = NextResponse.next({ request: { headers: requestHeaders } });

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

  const requestHeaders = new Headers(req.headers);
  requestHeaders.set("x-pathname", req.nextUrl.pathname);
  return NextResponse.next({ request: { headers: requestHeaders } });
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
    "/lodging",
    "/lodging/:path*",
    "/ipad",
    "/ipad/:path*",
    "/deeptours",
    "/deeptours/:path*",
    "/deepsiam",
    "/deepsiam/:path*",
    "/en/deepsiam",
    "/en/deepsiam/:path*",
    "/ru/deepsiam",
    "/ru/deepsiam/:path*",
  ],
};
