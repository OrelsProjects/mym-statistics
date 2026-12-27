"use client";

import React, { useEffect, useRef } from "react";
import { usePathname } from "next/navigation";
import { IoIosRefresh } from "react-icons/io";
import { IoTrash } from "react-icons/io5";
import Loading from "@/components/ui/loading";
import { useAppSelector } from "@/lib/hooks/redux";
import { selectAuth } from "@/lib/features/auth/authSlice";
import usePhonecall from "@/lib/hooks/usePhonecall";
import { LIVE_CALL_POLL_MS, liveCallLabel, isSameNumber } from "@/lib/utils/liveCall";
import { cn } from "@/lib/utils";
import { deepSiamLocaleOf } from "@/lib/deepsiamLocale";

/**
 * Live call banner. Polls /api/ongoing-call/latest every couple of seconds
 * while the tab is visible (the Android app POSTs/DELETEs that endpoint).
 */
export function OngoingCallProvider() {
  const { user } = useAppSelector(selectAuth);
  const pathname = usePathname();
  const hideOnPublicLocale = deepSiamLocaleOf(pathname) === "en" || deepSiamLocaleOf(pathname) === "ru";
  const { loading, ongoingCall, getLatestOngoingCall, clearLatestOngoingCall } =
    usePhonecall();

  const pollRef = useRef(getLatestOngoingCall);
  pollRef.current = getLatestOngoingCall;

  const userId = user?.id;

  useEffect(() => {
    if (!userId) return;
    let timer: ReturnType<typeof setTimeout> | undefined;
    let stopped = false;

    const tick = async () => {
      if (stopped) return;
      if (document.visibilityState === "visible") {
        await pollRef.current();
      }
      if (!stopped) timer = setTimeout(tick, LIVE_CALL_POLL_MS);
    };

    const onVisible = () => {
      if (document.visibilityState === "visible") {
        pollRef.current();
      }
    };

    tick();
    document.addEventListener("visibilitychange", onVisible);
    window.addEventListener("focus", onVisible);
    return () => {
      stopped = true;
      if (timer) clearTimeout(timer);
      document.removeEventListener("visibilitychange", onVisible);
      window.removeEventListener("focus", onVisible);
    };
  }, [userId]);

  const active = ongoingCall && !ongoingCall.ended;

  if (hideOnPublicLocale) return null;

  return (
    <div
      className="w-full absolute top-0 pl-14 pr-2 text-sm sm:text-base flex flex-row justify-center items-center gap-2 4k:text-5xl"
      data-testid="ongoing-call-banner"
      aria-live="polite"
    >
      {ongoingCall ? (
        <span
          className="flex flex-row items-center gap-1.5 min-w-0"
          title={liveCallLabel(ongoingCall)}
        >
          <span
            className={cn(
              "inline-block w-2 h-2 4k:w-4 4k:h-4 rounded-full shrink-0",
              active ? "bg-green-500 animate-pulse" : "bg-muted-foreground",
            )}
          />
          <span className="shrink-0">
            {active ? "שיחה פעילה:" : "שיחה אחרונה:"}
          </span>
          {ongoingCall.contactName && !isSameNumber(ongoingCall.contactName, ongoingCall.number) ? (
            <span className="truncate min-w-0">{ongoingCall.contactName}</span>
          ) : null}
          <span className="shrink-0 tabular-nums" dir="ltr">
            {ongoingCall.number}
          </span>
        </span>
      ) : (
        "אין שיחה פעילה"
      )}
      {loading ? (
        <Loading spinnerClassName="w-5 h-5 4k:w-10 4k:h-10 fill-foreground" />
      ) : ongoingCall ? (
        <IoTrash
          className="cursor-pointer w-5 h-5 4k:w-10 4k:h-10 shrink-0"
          onClick={clearLatestOngoingCall}
          aria-label="נקה שיחה"
        />
      ) : (
        <IoIosRefresh
          className="cursor-pointer w-5 h-5 4k:w-10 4k:h-10 shrink-0"
          onClick={getLatestOngoingCall}
          aria-label="רענן"
        />
      )}
    </div>
  );
}

