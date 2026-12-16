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
 * Day swipe on the פעילות page. Same direction as the /calendar phone day view:
 * finger moving right → next day (+1), finger moving left → previous day (-1).
 * Mouse drag works the same way on desktop.
 */
export default function ActivityDaySwipe({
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
  const g = useRef<{ x: number; y: number; mx: number; my: number; ignore: boolean; lock: "h" | "v" | null; mouse: boolean } | null>(null);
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

  const begin = (x: number, y: number, target: EventTarget | null, mouse: boolean) => {
    if (busy.current) return;
    const edge = !mouse && (x <= EDGE || x >= window.innerWidth - EDGE);
    g.current = { x, y, mx: 0, my: 0, ignore: edge || isHorizontallyScrollable(target), lock: null, mouse };
    setAnim(false);
  };

  const move = (x: number, y: number) => {
    const s = g.current;
    if (!s || s.ignore) return;
    s.mx = x - s.x;
    s.my = y - s.y;
    if (!s.lock && (Math.abs(s.mx) > LOCK || Math.abs(s.my) > LOCK)) {
      s.lock = Math.abs(s.mx) > Math.abs(s.my) * RATIO ? "h" : "v";
    }
    if (s.lock === "h") setOff(s.mx);
  };

  const end = () => {
    const s = g.current;
    g.current = null;
    if (!s || s.ignore || s.lock !== "h") {
      if (dxRef.current) {
        setAnim(true);
        setOff(0);
      }
      return;
    }
    const { mx, my } = s;
    if (Math.abs(mx) > MIN_DX && Math.abs(mx) > RATIO * Math.abs(my)) {
      const right = mx > 0;
      const w = window.innerWidth;
      busy.current = true;
      setAnim(true);
      setOff(right ? w : -w);
      window.setTimeout(() => {
        pending.current = right ? -w * 0.45 : w * 0.45;
        onStep(right ? 1 : -1);
      }, 160);
    } else {
      setAnim(true);
      setOff(0);
    }
  };

  const onTouchStart = (e: React.TouchEvent) => {
    if (e.touches.length !== 1) return;
    begin(e.touches[0].clientX, e.touches[0].clientY, e.target, false);
  };
  const onTouchMove = (e: React.TouchEvent) => move(e.touches[0].clientX, e.touches[0].clientY);

  const onMouseDown = (e: React.MouseEvent) => {
    if (e.button !== 0) return;
    begin(e.clientX, e.clientY, e.target, true);
    const mm = (ev: MouseEvent) => move(ev.clientX, ev.clientY);
    const mu = () => {
      window.removeEventListener("mousemove", mm);
      window.removeEventListener("mouseup", mu);
      end();
    };
    window.addEventListener("mousemove", mm);
    window.addEventListener("mouseup", mu);
  };

  const w = typeof window !== "undefined" ? window.innerWidth : 400;

  return (
    <div
      className="overflow-x-clip md:cursor-grab md:select-none"
      data-testid="activity-swipe"
      style={{ touchAction: "pan-y" }}
      onTouchStart={onTouchStart}
      onTouchMove={onTouchMove}
      onTouchEnd={end}
      onTouchCancel={end}
      onMouseDown={onMouseDown}
    >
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
