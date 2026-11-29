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
    if (!el) return;

    const fit = () => {
      let lo = TITLE_MIN_PX;
      let hi = TITLE_MAX_PX;
      let best = TITLE_MIN_PX;
      for (let i = 0; i < 16; i++) {
        const mid = (lo + hi) / 2;
        el.style.fontSize = `${mid}px`;
        if (el.scrollWidth <= el.clientWidth + 0.5) {
          best = mid;
          lo = mid;
        } else {
          hi = mid;
        }
      }
      el.style.fontSize = `${Math.floor(best * 4) / 4}px`;
    };

    fit();
    const ro = new ResizeObserver(fit);
    ro.observe(el);
    if (el.parentElement) ro.observe(el.parentElement);
    return () => ro.disconnect();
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
  hue,
  size = 56,
  iconSize,
  className,
  label,
  caption,
  fill = false,
  shape = "circle",
}: {
  iconName: string;
  hue: TopicHue;
  size?: number;
  iconSize?: number;
  className?: string;
  label?: string;
  caption?: string;
  fill?: boolean;
  shape?: "circle" | "squircle";
}) {
  const Icon = getLucideIcon(iconName);
  if (!Icon) return null;
  const glyph =
    iconSize ?? (fill ? undefined : Math.round(size * (caption ? 0.34 : 0.5)));
  const isSquircle = shape === "squircle";

  return (
    <span
      className={cn(
        "inline-flex shrink-0 items-center justify-center",
        isSquircle ? "rounded-[1.35rem]" : "rounded-full",
        caption && "flex-col justify-start gap-1 px-1.5 pt-2.5 pb-1.5",
        fill && "h-auto w-full min-w-0 aspect-square",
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
      <Icon
        width={glyph}
        height={glyph}
        strokeWidth={TOPIC_ICON_STROKE_WIDTH}
        fill="none"
        className={cn(
          "overflow-visible shrink-0",
          fill && !iconSize && (caption ? "w-[34%] h-[34%] max-w-8 max-h-8" : "w-1/2 h-1/2"),
        )}
        color={hue.glyph}
        aria-hidden
      />
      {caption ? <OneLineCaption text={caption} color={hue.glyph} /> : null}
    </span>
  );
}
