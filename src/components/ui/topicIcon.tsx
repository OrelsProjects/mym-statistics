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
}: {
  iconName: string;
  hue: TopicHue;
  size?: number;
  iconSize?: number;
  className?: string;
  label?: string;
}) {
  const Icon = getLucideIcon(iconName);
  if (!Icon) return null;
  const glyph = iconSize ?? Math.round(size * 0.5);

  return (
    <span
      className={cn(
        "inline-flex shrink-0 items-center justify-center rounded-full",
        className,
      )}
      style={{
        width: size,
        height: size,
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
        className="overflow-visible"
        color={hue.glyph}
        aria-hidden
      />
    </span>
  );
}
