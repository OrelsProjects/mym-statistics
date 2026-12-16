"use client";

import { useEffect, useState } from "react";

const STOPS = [
  { id: "desert", mark: "+800", label: "מדבר" },
  { id: "shore", mark: "0", label: "ים" },
  { id: "stay", mark: "0", label: "לינה" },
  { id: "dive", mark: "מתחת למים", label: "צלילה" },
];

/** Desktop side rail: where you are between the mountain lookout and the reef, and a shortcut to each level. */
export function DepthGauge() {
  const [active, setActive] = useState<string | null>(null);

  useEffect(() => {
    const observer = new IntersectionObserver(
      entries => {
        for (const entry of entries) {
          if (entry.isIntersecting) setActive(entry.target.id);
          else setActive(current => (current === entry.target.id ? null : current));
        }
      },
      { rootMargin: "-50% 0px -50% 0px" },
    );
    for (const stop of STOPS) {
      const section = document.getElementById(stop.id);
      if (section) observer.observe(section);
    }
    return () => observer.disconnect();
  }, []);

  return (
    <nav className={`gauge${active ? " is-on" : ""}${active === "dive" ? " is-deep" : ""}`} aria-label="מעבר בין אזורי העמוד">
      {STOPS.map(stop => (
        <a key={stop.id} href={`#${stop.id}`} aria-current={active === stop.id ? "location" : undefined}>
          <span className="g-text">
            <b dir={stop.mark.includes("+") ? "ltr" : undefined}>{stop.mark}</b>
            <small>{stop.label}</small>
          </span>
          <i aria-hidden="true" />
        </a>
      ))}
    </nav>
  );
}
