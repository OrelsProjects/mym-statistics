"use client";

import { getTilePastel } from "@/app/(content)/icons/iconBank";
import { TopicIconDisc } from "@/components/ui/topicIcon";
import { resolveMessageDisplayIcon } from "@/lib/customMessageIcons";

export function MessageIconDisc({
  title,
  iconCode,
  shortTitle,
  index = 0,
  size,
  iconSize,
  fill = false,
  shape = "circle",
  caption,
  className,
  label,
  useTilePastel = false,
}: {
  title?: string | null;
  iconCode?: string | null;
  shortTitle?: string | null;
  index?: number;
  size?: number;
  iconSize?: number;
  fill?: boolean;
  shape?: "circle" | "squircle";
  caption?: string;
  className?: string;
  label?: string;
  useTilePastel?: boolean;
}) {
  const resolved = resolveMessageDisplayIcon({ title, iconCode, shortTitle });
  const hue = useTilePastel
    ? getTilePastel(index)
    : resolved.kind === "image"
      ? resolved.icon.hue
      : resolved.hue;

  if (resolved.kind === "image") {
    return (
      <TopicIconDisc
        imageSrc={resolved.icon.src}
        hue={hue}
        size={size}
        iconSize={iconSize}
        fill={fill}
        shape={shape}
        caption={caption}
        className={className}
        label={label ?? resolved.icon.label}
      />
    );
  }

  return (
    <TopicIconDisc
      iconName={resolved.iconName}
      hue={hue}
      size={size}
      iconSize={iconSize}
      fill={fill}
      shape={shape}
      caption={caption}
      className={className}
      label={label ?? resolved.pickLabel}
    />
  );
}
