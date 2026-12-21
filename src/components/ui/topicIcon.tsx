"use client";

import { useLayoutEffect, useRef } from "react";
import type { TopicHue } from "@/app/(content)/icons/iconBank";
import { getLucideIcon } from "@/app/(content)/icons/lucideIcons";
import { cn } from "@/lib/utils";

/** Thin lucide stroke on the soft gradient disc. */
export const TOPIC_ICON_STROKE_WIDTH = 1.35;

const TITLE_MAX_PX = 20;
const TITLE_MIN_PX = 8;

function OneLineCaption({ text, color }: { text: string; color: string }) {
  const ref = useRef<HTMLSpanElement>(null);

  useLayoutEffect(() => {
    const el = ref.current;
    const parent = el?.parentElement;
    if (!el || !parent) return;

    let frame = 0;
    let running = false;

    const fit = () => {
      if (running) return;
      running = true;
      try {
        const available = el.clientWidth;
        if (available <= 0) return;
        let lo = TITLE_MIN_PX;
        let hi = TITLE_MAX_PX;
        let best = TITLE_MIN_PX;
        for (let i = 0; i < 16; i++) {
          const mid = (lo + hi) / 2;
          el.style.fontSize = `${mid}px`;
          if (el.scrollWidth <= available + 0.5) {
            best = mid;
            lo = mid;
          } else {
            hi = mid;
          }
        }
        el.style.fontSize = `${Math.floor(best * 4) / 4}px`;
      } finally {
        running = false;
      }
    };

    fit();
    if (typeof ResizeObserver === "undefined") return;

    // Observe only the parent tile. Observing `el` itself loops: each
    // font-size change resizes the caption and retriggers the observer,
    // which can freeze the page or throw "ResizeObserver loop" and block
    // clicks, including opening the edit dialog.
    const ro = new ResizeObserver(() => {
      cancelAnimationFrame(frame);
      frame = requestAnimationFrame(fit);
    });
    ro.observe(parent);
    return () => {
      cancelAnimationFrame(frame);
      ro.disconnect();
    };
  }, [text]);

  return (
    <span
      ref={ref}
      className="mt-auto max-w-full min-w-0 px-0.5 pb-0.5 text-center font-heebo font-light leading-none whitespace-nowrap overflow-hidden"
      style={{ color, fontSize: TITLE_MAX_PX }}
    >
      {text}
    </span>
  );
}

export function TopicIconDisc({
  iconName,
  imageSrc,
  hue,
  size = 56,
  iconSize,
  className,
  label,
  caption,
  fill = false,
  shape = "circle",
}: {
  iconName?: string;
  imageSrc?: string;
  hue: TopicHue;
  size?: number;
  iconSize?: number;
  className?: string;
  label?: string;
  caption?: string;
  fill?: boolean;
  shape?: "circle" | "squircle";
}) {
  const Icon = iconName ? getLucideIcon(iconName) : undefined;
  if (!imageSrc && !Icon) return null;
  const imageGlyph = Boolean(imageSrc);
  const glyph =
    iconSize ??
    (fill
      ? undefined
      : Math.round(
          size * (caption ? (imageGlyph ? 0.72 : 0.34) : imageGlyph ? 0.82 : 0.5),
        ));
  const isSquircle = shape === "squircle";
  const fillGlyphClass = imageGlyph
    ? caption
      ? "w-[78%] h-[62%] max-w-[4.25rem] max-h-[4.25rem]"
      : "w-[78%] h-[78%]"
    : caption
      ? "w-[34%] h-[34%] max-w-8 max-h-8"
      : "w-1/2 h-1/2";

  return (
    <span
      className={cn(
        "inline-flex shrink-0 items-center justify-center",
        isSquircle ? "rounded-[1.35rem]" : "rounded-full",
        caption && "flex-col justify-start gap-1 px-1.5 pt-2.5 pb-1.5",
        fill && "h-auto w-full min-w-0 aspect-square overflow-hidden",
        className,
      )}
      style={{
        ...(fill ? {} : { width: size, height: size }),
        background: `linear-gradient(145deg, ${hue.from} 0%, ${hue.mid} 45%, ${hue.to} 100%)`,
        boxShadow:
          "0 1px 2px rgba(15,23,42,0.08), inset 0 1px 0 rgba(255,255,255,0.55)",
        border: "1px solid rgba(255,255,255,0.5)",
      }}
      title={label}
      aria-label={label}
      role={label ? "img" : undefined}
    >
      {imageSrc ? (
        // Transparent photo sits on the pastel disc with no inner box or frame.
        // eslint-disable-next-line @next/next/no-img-element
        <img
          src={imageSrc}
          alt=""
          width={glyph}
          height={glyph}
          loading="lazy"
          decoding="async"
          className={cn(
            "object-contain shrink-0 bg-transparent",
            fill && !iconSize && fillGlyphClass,
          )}
          style={{
            filter: "drop-shadow(0 1px 1.5px rgba(15,23,42,0.18))",
          }}
          aria-hidden
        />
      ) : Icon ? (
        <Icon
          width={glyph}
          height={glyph}
          strokeWidth={TOPIC_ICON_STROKE_WIDTH}
          fill="none"
          className={cn(
            "overflow-visible shrink-0",
            fill && !iconSize && fillGlyphClass,
          )}
          color={hue.glyph}
          aria-hidden
        />
      ) : null}
      {caption ? <OneLineCaption text={caption} color={hue.glyph} /> : null}
    </span>
  );
}
