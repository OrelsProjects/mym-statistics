import {
  resolveIconSelectionOrDefault,
  type TopicHue,
} from "@/app/(content)/icons/iconBank";
import { messageIconValue } from "@/lib/messageIconCode";
import {
  CUSTOM_IMAGE_ICONS,
  MESSAGE_PHOTO_TITLES,
  type CustomImageIcon,
} from "@/lib/messagePhotoRegistry";

export type { CustomImageIcon };
export { CUSTOM_IMAGE_ICONS };

const CUSTOM_IMAGE_BY_CODE = new Map(
  CUSTOM_IMAGE_ICONS.map(icon => [icon.code, icon]),
);
const CUSTOM_IMAGE_BY_ID = new Map(
  CUSTOM_IMAGE_ICONS.map(icon => [icon.id, icon]),
);

const CUSTOM_IMAGE_CODE_RE = /^img:[a-z0-9-]+$/;

export function isCustomImageIconCode(value: unknown): value is string {
  return typeof value === "string" && CUSTOM_IMAGE_CODE_RE.test(value.trim());
}

export function resolveCustomImageIcon(
  value: string | null | undefined,
): CustomImageIcon | null {
  if (!value) return null;
  return CUSTOM_IMAGE_BY_CODE.get(value.trim() as CustomImageIcon["code"]) ?? null;
}

export function normalizeMessageTitle(title: string): string {
  return title
    .normalize("NFKC")
    .replace(/[＋﹢]/g, "+")
    .replace(/[״""]/g, '"')
    .replace(/\s+/g, " ")
    .replace(/\s*\+\s*/g, "+")
    .trim()
    .toLowerCase();
}

const TITLE_TO_PHOTO_ID = new Map(
  MESSAGE_PHOTO_TITLES.map(([title, id]) => [normalizeMessageTitle(title), id]),
);

/**
 * Title defaults for production messages whose DB icon_code is still a legacy
 * lucide id. Matching is exact after normalization so "כוכב 1 זהב" stays the
 * one-star photo and does not pick up the two-star art.
 */
export function titleDefaultCustomIcon(
  title: string | null | undefined,
): CustomImageIcon | null {
  if (!title) return null;
  const id = TITLE_TO_PHOTO_ID.get(normalizeMessageTitle(title));
  if (!id) return null;
  return CUSTOM_IMAGE_BY_ID.get(id) ?? null;
}

export type ResolvedMessageIcon =
  | { kind: "image"; icon: CustomImageIcon }
  | {
      kind: "lucide";
      iconName: string;
      hue: TopicHue;
      pickLabel: string;
    };

/**
 * An explicit custom photo code wins. Otherwise a mapped message title uses
 * its photo even when icon_code is still a legacy lucide value.
 */
export function resolveMessageDisplayIcon(message: {
  title?: string | null;
  iconCode?: string | null;
  shortTitle?: string | null;
}): ResolvedMessageIcon {
  const stored = messageIconValue(message);
  const explicitImage = resolveCustomImageIcon(stored);
  if (explicitImage) return { kind: "image", icon: explicitImage };

  const titleDefault = titleDefaultCustomIcon(message.title);
  if (titleDefault) return { kind: "image", icon: titleDefault };

  const lucide = resolveIconSelectionOrDefault(stored);
  return {
    kind: "lucide",
    iconName: lucide.iconName,
    hue: lucide.hue,
    pickLabel: lucide.topic.pickLabel,
  };
}

export function resolvedMessageIconCode(message: {
  title?: string | null;
  iconCode?: string | null;
  shortTitle?: string | null;
}): string {
  const resolved = resolveMessageDisplayIcon(message);
  if (resolved.kind === "image") return resolved.icon.code;
  return messageIconValue(message) || "";
}
