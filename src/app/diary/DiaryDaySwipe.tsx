"use client";

import React, { useEffect, useRef, useState } from "react";

const MIN_DX = 60;
const RATIO = 1.5;
const EDGE = 20;
const LOCK = 10;

function isHorizontallyScrollable(start: EventTarget | null): boolean {
  let n: Element | null = start instanceof Element ? start : null;
  while (n && n !== document.documentElement) {
    const ox = getComputedStyle(n).overflowX;
    if ((ox === "auto" || ox === "scroll" || ox === "overlay") && n.scrollWidth > n.clientWidth + 2) return true;
    n = n.parentElement;
  }
  return false;
}

/**
 * Touch swipe between days on the tasks diary.
 * Finger moving right → previous period (same as the "הקודם" arrow).
 * Finger moving left → next period (same as the "הבא" arrow).
 * Mapping is physical, even though the page is RTL.
 */
export default function DiaryDaySwipe({
  dayKey,
  onStep,
  children,
}: {
  dayKey: string;
  onStep: (dir: 1 | -1) => void;
  children: React.ReactNode;
}) {
  const [dx, setDx] = useState(0);
  const [anim, setAnim] = useState(false);
  const dxRef = useRef(0);
  const g = useRef<{ x: number; y: number; mx: number; my: number; ignore: boolean; lock: "h" | "v" | null } | null>(null);
  const pending = useRef<number | null>(null);
  const busy = useRef(false);

  const setOff = (v: number) => {
    dxRef.current = v;
    setDx(v);
  };

  useEffect(() => {
    if (pending.current === null) return;
    const from = pending.current;
    pending.current = null;
    setAnim(false);
    setOff(from);
    const id = requestAnimationFrame(() =>
      requestAnimationFrame(() => {
        setAnim(true);
        setOff(0);
        window.setTimeout(() => {
          busy.current = false;
        }, 200);
      }),
    );
    return () => cancelAnimationFrame(id);
  }, [dayKey]);

  const onStart = (e: React.TouchEvent) => {
    if (busy.current || e.touches.length !== 1) return;
    const t = e.touches[0];
    const edge = t.clientX <= EDGE || t.clientX >= window.innerWidth - EDGE;
    g.current = {
      x: t.clientX,
      y: t.clientY,
      mx: 0,
      my: 0,
      ignore: edge || isHorizontallyScrollable(e.target),
      lock: null,
    };
    setAnim(false);
  };

  const onMove = (e: React.TouchEvent) => {
    const s = g.current;
    if (!s || s.ignore) return;
    const t = e.touches[0];
    s.mx = t.clientX - s.x;
    s.my = t.clientY - s.y;
    if (!s.lock && (Math.abs(s.mx) > LOCK || Math.abs(s.my) > LOCK)) {
      s.lock = Math.abs(s.mx) > Math.abs(s.my) * RATIO ? "h" : "v";
    }
    if (s.lock === "h") setOff(s.mx);
  };

  const onEnd = () => {
    const s = g.current;
    g.current = null;
    if (!s || s.ignore || s.lock !== "h") {
      if (dxRef.current) {
        setAnim(true);
        setOff(0);
      }
      return;
    }
    const mx = s.mx;
    const my = s.my;
    // Clearly horizontal, and far enough: not a tap or a mostly-vertical scroll.
    if (Math.abs(mx) > MIN_DX && Math.abs(mx) > RATIO * Math.abs(my)) {
      const right = mx > 0;
      const w = window.innerWidth;
      busy.current = true;
      setAnim(true);
      setOff(right ? w : -w);
      window.setTimeout(() => {
        pending.current = right ? -w * 0.45 : w * 0.45;
        onStep(right ? -1 : 1);
      }, 160);
    } else {
      setAnim(true);
      setOff(0);
    }
  };

  const w = typeof window !== "undefined" ? window.innerWidth : 400;

  return (
    <div className="overflow-x-clip" data-testid="diary-swipe" style={{ touchAction: "pan-y" }} onTouchStart={onStart} onTouchMove={onMove} onTouchEnd={onEnd} onTouchCancel={onEnd}>
      <div
        style={{
          transform: `translate3d(${dx}px,0,0)`,
          opacity: 1 - Math.min(0.35, Math.abs(dx) / (w * 2)),
          transition: anim ? "transform 180ms cubic-bezier(.2,.8,.2,1), opacity 180ms" : "none",
          willChange: "transform",
        }}
      >
        {children}
      </div>
    </div>
  );
}
