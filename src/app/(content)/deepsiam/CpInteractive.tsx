"use client";

import { useState } from "react";
import { Share2 } from "lucide-react";
import { toast } from "react-toastify";
import { lodgingImageAlt, lodgingImageMeta } from "@/lib/lodgingImages";

/** Circular icon-only share. The shared URL stays on this site. */
export function CpShare({ path, label, className = "" }: { path: string; label: string; className?: string }) {
  const share = async () => {
    const url = `${window.location.origin}${path.startsWith("/") ? path : `/${path}`}`;
    try {
      if (typeof navigator.share === "function") {
        await navigator.share({ url });
        return;
      }
    } catch (error) {
      if ((error as Error)?.name === "AbortError") return;
    }
    try {
      await navigator.clipboard.writeText(url);
      toast.success("הקישור הועתק", { rtl: true });
    } catch {
      window.prompt("העתק את הקישור", url);
    }
  };
  return (
    <button type="button" className={`cp-share ${className}`.trim()} aria-label={label} onClick={share}>
      <Share2 className="h-4 w-4" aria-hidden />
    </button>
  );
}

/** Original photo, full brightness, no dark overlay. */
export function CpGallery({ images, alt, sharePath, shareLabel }: { images: string[]; alt: string; sharePath: string; shareLabel: string }) {
  const [index, setIndex] = useState(0);
  const current = images[index] || images[0];
  if (!current) return null;
  const currentMeta = lodgingImageMeta(current);
  return (
    <div className="cp-gallery">
      <div className="cp-hero">
        <img
          src={current}
          alt={lodgingImageAlt(current, alt)}
          width={currentMeta.width}
          height={currentMeta.height}
          loading={index === 0 ? "eager" : "lazy"}
          decoding="async"
          fetchPriority={index === 0 ? "high" : "auto"}
        />
        <CpShare path={sharePath} label={shareLabel} />
      </div>
      {images.length > 1 && (
        <div className="cp-thumbs">
          {images.map((src, i) => {
            const meta = lodgingImageMeta(src);
            return (
              <button key={src} type="button" className={i === index ? "on" : ""} aria-label={lodgingImageAlt(src, alt)} aria-current={i === index ? "true" : undefined} onClick={() => setIndex(i)}>
                <img src={src} alt={lodgingImageAlt(src, alt)} width={meta.width} height={meta.height} loading="lazy" decoding="async" />
              </button>
            );
          })}
        </div>
      )}
    </div>
  );
}
