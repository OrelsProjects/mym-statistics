"use client";

import React, { useRef, useState } from "react";
import { imageDims } from "@/lib/imageDims";

/** Swipeable photo gallery (scroll-snap), dots under it. */
export default function Gallery({ images, alt, alts, locale = "he" }: { images: string[]; alt: string; alts?: string[]; locale?: "he" | "en" | "ru" }) {
  const [i, setI] = useState(0);
  const ref = useRef<HTMLDivElement>(null);
  if (!images.length) return null;
  const onScroll = () => {
    const el = ref.current;
    if (!el) return;
    setI(Math.round(Math.abs(el.scrollLeft) / el.clientWidth));
  };
  const go = (n: number) => {
    const el = ref.current;
    if (!el) return;
    el.scrollTo({ left: -n * el.clientWidth, behavior: "smooth" });
  };
  return (
    <div className="relative overflow-hidden rounded-[1.5rem] bg-[#0B1224] shadow-[0_8px_30px_rgba(15,23,42,0.15)]">
      <div ref={ref} onScroll={onScroll} className="flex aspect-[4/3] snap-x snap-mandatory overflow-x-auto scrollbar-hide" dir={locale === "en" || locale === "ru" ? "ltr" : "rtl"}>
        {images.map((src, n) => (
          <img key={n} src={src} alt={(alts?.[n] || alt || "").trim()} width={imageDims(src)?.width} height={imageDims(src)?.height} loading={n === 0 ? "eager" : "lazy"} decoding="async" fetchPriority={n === 0 ? "high" : "auto"} className="h-full w-full shrink-0 snap-center object-cover" />
        ))}
      </div>
      {images.length > 1 && (
        <div className="absolute inset-x-0 bottom-0 flex justify-center">
          {images.map((_, n) => (
            <button
              key={n}
              aria-label={locale === "en" ? `Photo ${n + 1}` : locale === "ru" ? `Фото ${n + 1}` : `תמונה ${n + 1}`}
              onClick={() => go(n)}
              className="flex h-11 w-11 items-center justify-center"
            >
              <span className={`h-2 rounded-full transition-all ${n === i ? "w-5 bg-white" : "w-2 bg-white/50"}`} />
            </button>
          ))}
        </div>
      )}
    </div>
  );
}
