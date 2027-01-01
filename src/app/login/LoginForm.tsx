"use client";

import { Suspense, useEffect } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { useSession } from "next-auth/react";
import GoogleLogin from "@/components/auth/googleLogin";
import AppleLogin from "@/components/auth/appleLogin";
import { Button } from "@/components/ui/button";
import Link from "next/link";
import Loading from "@/components/ui/loading";
import { destinationForExistingSession } from "@/auth/loginDestination";

function DeniedBanner() {
  const err = useSearchParams().get("error");
  if (!err) return null;
  return (
    <div className="mb-4 rounded-xl bg-[#FEF2F2] p-4 text-right ring-1 ring-[#FECACA]" dir="rtl" role="alert" data-testid="login-denied">
      <p className="text-lg font-black text-[#991B1B]">אין הרשאה</p>
      <p className="mt-1 text-sm font-semibold text-[#7F1D1D]">התחברות למסכי הניהול פתוחה למנהל האתר ולמיילים שהוא אישר להודעות.</p>
    </div>
  );
}

const LoginForm = () => {
  const router = useRouter();
  const { data: session, status } = useSession();
  const existing = destinationForExistingSession(status === "authenticated" ? session : null);

  useEffect(() => {
    if (!existing) return;
    if (session?.user?.limited) {
      fetch("/api/user-permissions/me", { cache: "no-store" })
        .then(r => (r.ok ? r.json() : null))
        .then(d => router.replace(typeof d?.home === "string" ? d.home : existing))
        .catch(() => router.replace(existing));
      return;
    }
    router.replace(existing);
  }, [existing, router, session?.user?.limited]);

  if (status === "loading" || existing) {
    return (
      <div className="h-screen w-screen flex items-center justify-center">
        <Loading className="w-20 h-20" />
      </div>
    );
  }

  return (
    <div className="h-screen w-screen flex flex-col justify-center items-center text-center overflow-hidden px-6 lg:px-0 ">
      <div className="w-full flex flex-col gap-3 lg:max-w-[420px] rounded-xl p-8 bg-card dark:bg-muted">
        <Suspense fallback={null}>
          <DeniedBanner />
        </Suspense>
        <GoogleLogin signInTextPrefix="Sign in with" />
        <AppleLogin signInTextPrefix="Sign in with" />
        {/* <Divider textInCenter="OR" className="my-4" />
        <EmailLogin register /> */}
      </div>
      <div className="flex flex-row gap-1 justify-center items-center">
        <span className="text-muted-foreground">
          Don&apos;t have an account?
        </span>
        <Button
          variant="link"
          className="text-base underline text-muted-foreground !p-0"
          asChild
        >
          <Link href="/register">Sign up</Link>
        </Button>
      </div>
    </div>
  );
};

export default LoginForm;
