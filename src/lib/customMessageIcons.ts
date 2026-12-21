import {
  resolveIconSelectionOrDefault,
  type TopicHue,
} from "@/app/(content)/icons/iconBank";
import { messageIconValue } from "@/lib/messageIconCode";

export type CustomImageIcon = {
  id: "two-gold-stars" | "two-piggy-banks";
  code: `img:${"two-gold-stars" | "two-piggy-banks"}`;
  src: string;
  label: string;
  pickLabel: string;
  hue: TopicHue;
};

const GOLD_HUE: TopicHue = {
  from: "#FEFCE8",
  mid: "#FEF9C3",
  to: "#FFFBEB",
  accent: "#A16207",
  glyph: "#A16207",
};

const PIGGY_HUE: TopicHue = {
  from: "#FDF2F8",
  mid: "#FCE7F3",
  to: "#FFF1F2",
  accent: "#BE185D",
  glyph: "#BE185D",
};

export const CUSTOM_IMAGE_ICONS: CustomImageIcon[] = [
  {
    id: "two-gold-stars",
    code: "img:two-gold-stars",
    src: "/icons/messages/two-gold-stars.svg",
    label: "שני כוכבים בצבע זהב",
    pickLabel: "כוכב 1+2 זהב",
    hue: GOLD_HUE,
  },
  {
    id: "two-piggy-banks",
    code: "img:two-piggy-banks",
    src: "/icons/messages/two-piggy-banks.svg",
    label: "שתי קופות חיסכון",
    pickLabel: "1+2 חיסכון",
    hue: PIGGY_HUE,
  },
];

const CUSTOM_IMAGE_BY_CODE = new Map(
  CUSTOM_IMAGE_ICONS.map(icon => [icon.code, icon]),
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

function normalizeTitle(title: string): string {
  return title
    .normalize("NFKC")
    .replace(/[＋﹢]/g, "+")
    .replace(/\s+/g, " ")
    .trim();
}

function hasOnePlusTwo(title: string): boolean {
  return /1\s*\+\s*2/.test(title);
}

/**
 * Title defaults for production messages whose DB icon_code is still a legacy
 * lucide id. Requires 1+2 so "כוכב 1 זהב" does not pick up the two-star art.
 */
export function titleDefaultCustomIcon(
  title: string | null | undefined,
): CustomImageIcon | null {
  if (!title) return null;
  const normalized = normalizeTitle(title);
  if (!hasOnePlusTwo(normalized)) return null;
  if (normalized.includes("חיסכון")) {
    return CUSTOM_IMAGE_BY_CODE.get("img:two-piggy-banks") ?? null;
  }
  if (normalized.includes("זהב")) {
    return CUSTOM_IMAGE_BY_CODE.get("img:two-gold-stars") ?? null;
  }
  return null;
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
 * Custom image codes win. Otherwise a matching 1+2 title uses the custom art
 * even when icon_code is still a legacy lucide value.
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
