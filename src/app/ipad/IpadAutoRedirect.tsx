"use client";

import { useEffect } from "react";
import { useRouter } from "next/navigation";
import { CATALOG_SHARE_TOKEN } from "@/app/(content)/sochnim/catalog";

const FLAG = "noipad";

/** 12.9" iPad Pro (and the same CSS screen in either orientation). iPadOS Safari often claims to be Macintosh. */
export function isIpadPro129(): boolean {
  if (typeof navigator === "undefined" || typeof screen === "undefined") return false;
  const ua = navigator.userAgent || "";
  const isiPad = /iPad/i.test(ua) || (/Macintosh/i.test(ua) && (navigator.maxTouchPoints || 0) > 1);
  if (!isiPad) return false;
  const short = Math.min(screen.width, screen.height);
  const long = Math.max(screen.width, screen.height);
  return short >= 1024 && long >= 1366;
}

/**
 * On the public agents catalog only: send a 12.9" iPad to the matching /ipad path.
 * `?noipad=1` (kept in sessionStorage) leaves the regular catalog alone. No loop — this mounts only on /c.
 */
export default function IpadAutoRedirect({ token, slug }: { token: string; slug?: string[] }) {
  const router = useRouter();

  useEffect(() => {
    if (token !== CATALOG_SHARE_TOKEN) return;
    const params = new URLSearchParams(window.location.search);
    if (params.get("noipad") === "1" || params.get("noipad") === "true") {
      try {
        sessionStorage.setItem(FLAG, "1");
      } catch {
        /* private mode */
      }
      return;
    }
    try {
      if (sessionStorage.getItem(FLAG) === "1") return;
    } catch {
      /* ignore */
    }
    if (!isIpadPro129()) return;
    const rest = slug?.length ? "/" + slug.map(encodeURIComponent).join("/") : "";
    const dest = `/ipad/${token}${rest}${window.location.search}${window.location.hash}`;
    if (`${window.location.pathname}${window.location.search}${window.location.hash}` === dest) return;
    router.replace(dest);
  }, [token, slug, router]);

  return null;
}
