"use client";

import { useEffect, useLayoutEffect, useRef, useState } from "react";
import { usePathname } from "next/navigation";
import { WelcomeChat } from "@/app/home/WelcomeChat";
import "./siteChatLauncher.css";

/**
 * Pages that already have their own welcome chat: the main page (/) and its /test design preview.
 * The iPad version (/ipad) is never touched.
 */
const OWN_CHAT = ["/", "/test"];

/** Owner / admin / sign-in screens (and the agents' quote tools): no visitor chat there. */
const PRIVATE_PREFIXES = [
  "/ipad",
  "/messages",
  "/messages-access",
  "/package-quotes",
  "/calendar",
  "/login",
  "/register",
  "/activity",
  "/statistics",
  "/settings",
  "/folders",
  "/icons",
  "/agent-codes",
  "/catalog-prices",
  "/diary",
  "/prices",
  "/agent",
  "/quotes",
  "/sochnim",
  "/p",
  "/api",
];

const under = (path: string, prefix: string) => path === prefix || path.startsWith(prefix + "/");

export function showsSiteChat(pathname: string | null | undefined): boolean {
  if (!pathname) return false;
  const path = pathname.length > 1 ? pathname.replace(/\/+$/, "") : pathname;
  if (OWN_CHAT.includes(path)) return false;
  return !PRIVATE_PREFIXES.some(prefix => under(path, prefix));
}

const GAP = 12;

function visible(el: Element): boolean {
  const cs = getComputedStyle(el);
  if (cs.visibility === "hidden" || cs.display === "none" || Number(cs.opacity) === 0) return false;
  const r = el.getBoundingClientRect();
  return r.width > 0 && r.height > 0;
}

/**
 * Where the closed button sits: bottom-left corner, lifted above anything fixed at the bottom of the page
 * (phone bottom navigation, the lodging-booking bar, the Deep Siam phone / WhatsApp buttons).
 */
function placeButton(root: HTMLElement) {
  const vw = window.innerWidth;
  const vh = window.innerHeight;
  const phone = vw < 768;
  const left = phone ? 12 : 20;
  let bottom = (phone ? 12 : 20) + safeBottom();
  const width = 118;
  const height = 52;
  const fixed: DOMRect[] = [];
  for (const el of Array.from(document.body.querySelectorAll("*"))) {
    if (root.contains(el)) continue;
    const cs = getComputedStyle(el);
    if (cs.position !== "fixed" || !visible(el)) continue;
    const r = el.getBoundingClientRect();
    // Only things anchored to the bottom half, and not full-screen overlays.
    if (r.top < vh * 0.5 || r.height > vh * 0.6) continue;
    fixed.push(r);
  }
  for (let pass = 0; pass < 6; pass++) {
    const box = { left, right: left + width, top: vh - bottom - height, bottom: vh - bottom };
    let moved = false;
    for (const r of fixed) {
      const overlaps = r.left < box.right + 6 && r.right > box.left - 6 && r.top < box.bottom + 6 && r.bottom > box.top - 6;
      if (!overlaps) continue;
      const lifted = vh - r.top + GAP;
      if (lifted > bottom) {
        bottom = lifted;
        moved = true;
      }
    }
    if (!moved) break;
  }
  root.style.setProperty("--scl-left", left + "px");
  root.style.setProperty("--scl-bottom", Math.round(bottom) + "px");

  // Phone bottom navigation / booking bar: the open sheet stops above it.
  let bar = 0;
  if (phone) {
    for (const r of fixed) {
      if (r.width >= vw * 0.9 && r.bottom >= vh - 2) bar = Math.max(bar, vh - r.top);
    }
  }
  root.style.setProperty("--scl-bar", Math.round(bar) + "px");
  // The phone sheet sits 8px above the bottom bar, or above the safe area when there is no bar.
  root.style.setProperty("--scl-sheet-bottom", (bar > 0 ? Math.round(bar) + 8 : 8 + safeBottom()) + "px");
}

function safeBottom(): number {
  const probe = document.createElement("div");
  probe.style.cssText = "position:fixed;bottom:0;height:env(safe-area-inset-bottom, 0px);visibility:hidden;pointer-events:none";
  document.body.appendChild(probe);
  const h = probe.getBoundingClientRect().height;
  probe.remove();
  return h;
}

export default function SiteChatLauncher() {
  const pathname = usePathname();
  const show = showsSiteChat(pathname);
  const rootRef = useRef<HTMLDivElement>(null);
  const [ready, setReady] = useState(false);

  useLayoutEffect(() => {
    if (!show) return;
    const root = rootRef.current;
    if (!root) return;
    let frame = 0;
    const run = () => {
      cancelAnimationFrame(frame);
      frame = requestAnimationFrame(() => {
        if (root.classList.contains("is-placed") || root.classList.contains("is-dragging")) return;
        placeButton(root);
      });
    };
    run();
    const later = [setTimeout(run, 400), setTimeout(run, 1500)];
    window.addEventListener("resize", run);
    window.addEventListener("orientationchange", run);
    const observer = new MutationObserver(records => {
      // Ignore our own style writes so placement never loops.
      if (records.every(rec => root.contains(rec.target))) return;
      run();
    });
    observer.observe(document.body, { childList: true, subtree: true, attributes: true, attributeFilter: ["class", "style", "hidden"] });
    setReady(true);
    return () => {
      cancelAnimationFrame(frame);
      later.forEach(clearTimeout);
      window.removeEventListener("resize", run);
      window.removeEventListener("orientationchange", run);
      observer.disconnect();
    };
  }, [show, pathname]);

  // Escape closes the open panel.
  useEffect(() => {
    if (!show) return;
    const onKey = (event: KeyboardEvent) => {
      if (event.key !== "Escape") return;
      const close = rootRef.current?.querySelector<HTMLButtonElement>('[data-testid="welcome-chat-close"]');
      close?.click();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [show]);

  if (!show) return null;
  const english = !!pathname && (pathname === "/en/deepsiam" || pathname.startsWith("/en/deepsiam/"));
  return (
    <div ref={rootRef} className="site-chat-launcher has-float-chrome" dir={english ? "ltr" : "rtl"} data-testid="site-chat-launcher" data-ready={ready ? "1" : "0"}>
      <WelcomeChat
        defaultOpen={false}
        shared
        rememberOpen
        floatChrome
        launcher={({ open, onPointerDown, consumeClick }) => (
          <button
            type="button"
            className="scl-btn"
            onPointerDown={onPointerDown}
            onClick={() => {
              if (consumeClick()) return;
              open();
            }}
            aria-label={english ? "Open chat" : "פתיחת צ'אט"}
            aria-haspopup="dialog"
            data-testid="site-chat-open"
          >
            <svg width="22" height="22" viewBox="0 0 24 24" fill="none" aria-hidden="true">
              <path
                d="M5 5.5h14a1.5 1.5 0 0 1 1.5 1.5v8a1.5 1.5 0 0 1-1.5 1.5H10l-4.2 3.3a.5.5 0 0 1-.8-.4V16.5H5A1.5 1.5 0 0 1 3.5 15V7A1.5 1.5 0 0 1 5 5.5Z"
                stroke="currentColor"
                strokeWidth="1.7"
                strokeLinejoin="round"
              />
              <path d="M8 10h8M8 12.8h5" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" />
            </svg>
            <span>{english ? "Chat" : "צ'אט"}</span>
          </button>
        )}
      />
    </div>
  );
}
