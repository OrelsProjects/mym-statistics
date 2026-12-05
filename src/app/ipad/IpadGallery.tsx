"use client";

import React, { useState } from "react";
import { ChevronLeft, ChevronRight } from "lucide-react";

/** Large photo with a thumbnail strip underneath; 56px arrows. For the iPad product page. */
export default function IpadGallery({ images, alt }: { images: string[]; alt: string }) {
  const [i, setI] = useState(0);
  if (!images.length) return null;
  const n = images.length;
  const go = (d: number) => setI(v => (v + d + n) % n);
  return (
    <div className="flex flex-col gap-3" data-testid="ipad-gallery">
      <div className="relative overflow-hidden rounded-[1.75rem] bg-[#0B1224] shadow-[0_10px_34px_rgba(15,23,42,0.18)]">
        <img src={images[i]} alt={i === 0 ? alt : ""} className="block aspect-[4/3] w-full object-cover" />
        {n > 1 && (
          <>
            <button aria-label="התמונה הבאה" onClick={() => go(1)} className="absolute left-3 top-1/2 flex h-16 w-16 -translate-y-1/2 items-center justify-center rounded-full bg-black/45 text-white backdrop-blur active:scale-95">
              <ChevronLeft className="h-7 w-7" />
            </button>
            <button aria-label="התמונה הקודמת" onClick={() => go(-1)} className="absolute right-3 top-1/2 flex h-16 w-16 -translate-y-1/2 items-center justify-center rounded-full bg-black/45 text-white backdrop-blur active:scale-95">
              <ChevronRight className="h-7 w-7" />
            </button>
            <span className="absolute bottom-3 left-3 rounded-full bg-black/45 px-3 py-1 text-sm font-bold text-white" dir="ltr">{i + 1} / {n}</span>
          </>
        )}
      </div>
      {n > 1 && (
        <div className="flex gap-2 overflow-x-auto pb-1 scrollbar-hide">
          {images.map((src, k) => (
            <button key={k} onClick={() => setI(k)} aria-label={`תמונה ${k + 1}`} aria-current={k === i} className={`h-[4.5rem] w-24 shrink-0 overflow-hidden rounded-xl ring-2 transition ${k === i ? "ring-[#F95C19]" : "ring-transparent opacity-70"}`}>
              <img src={src} alt="" loading="lazy" className="h-full w-full object-cover" />
            </button>
          ))}
        </div>
      )}
    </div>
  );
}
