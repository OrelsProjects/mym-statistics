import type { TopicHue } from "@/app/(content)/icons/iconBank";
import { getLucideIcon } from "@/app/(content)/icons/lucideIcons";
import { cn } from "@/lib/utils";

/** Thin lucide stroke on the soft gradient disc. */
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
        fill && "h-auto w-full",
        fill && caption && "min-h-full [min-aspect-ratio:1/1]",
        fill && !caption && "aspect-square",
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
      {caption ? (
        <span
          className="mt-auto max-w-full px-0.5 pb-0.5 text-center font-heebo text-[20px] leading-[1.15] font-light line-clamp-2 break-words"
          style={{ color: hue.glyph }}
        >
          {caption}
        </span>
      ) : null}
    </span>
  );
}
