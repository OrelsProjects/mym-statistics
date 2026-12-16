"use client";

import { Suspense } from "react";
import { useSearchParams } from "next/navigation";
import GoogleLogin from "@/components/auth/googleLogin";
import AppleLogin from "@/components/auth/appleLogin";
import { Button } from "@/components/ui/button";
import Link from "next/link";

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

const Auth = () => {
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

export default Auth;
