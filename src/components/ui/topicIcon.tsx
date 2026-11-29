import type { TopicHue } from "@/app/(content)/icons/iconBank";
import { getLucideIcon } from "@/app/(content)/icons/lucideIcons";
import { cn } from "@/lib/utils";

/** Thin, single-color lucide stroke on the gradient disc. */
export const TOPIC_ICON_STROKE_WIDTH = 1.35;

export function TopicIconDisc({
  iconName,
  hue,
  size = 56,
  iconSize,
  className,
  label,
  caption,
  fill = false,
}: {
  iconName: string;
  hue: TopicHue;
  size?: number;
  iconSize?: number;
  className?: string;
  label?: string;
  caption?: string;
  fill?: boolean;
}) {
  const Icon = getLucideIcon(iconName);
  if (!Icon) return null;
  const glyph =
    iconSize ??
    (fill ? undefined : Math.round(size * (caption ? 0.34 : 0.5)));

  return (
    <span
      className={cn(
        "inline-flex shrink-0 items-center justify-center rounded-full",
        caption && "flex-col gap-0.5 px-1",
        fill && "h-auto w-full aspect-square",
        className,
      )}
      style={{
        ...(fill ? {} : { width: size, height: size }),
        background: `linear-gradient(145deg, ${hue.from} 0%, ${hue.mid} 45%, ${hue.to} 100%)`,
        boxShadow:
          "0 1px 2px rgba(15,23,42,0.12), inset 0 1px 0 rgba(255,255,255,0.28)",
        border: "1px solid rgba(255,255,255,0.22)",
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
          fill && !iconSize && (caption ? "w-[36%] h-[36%] max-w-7 max-h-7" : "w-1/2 h-1/2"),
        )}
        color={hue.glyph}
        aria-hidden
      />
      {caption ? (
        <span className="max-w-full px-0.5 text-center text-[9px] leading-[1.15] font-semibold text-white line-clamp-2 sm:text-[10px]">
          {caption}
        </span>
      ) : null}
    </span>
  );
}
