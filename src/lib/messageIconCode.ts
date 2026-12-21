/**
 * Website icon ids look like `icon:{topic}:{LucideName}` or `img:{custom-id}`.
 * They live in messages.icon_code. messages.short_title is the emoji/text that
 * Orel's Android app (CommunicAid) shows, so website icon codes must never be
 * written there.
 */
export function isIconCode(value: unknown): value is string {
  return typeof value === "string" && value.trim().startsWith("icon:");
}

export function isCustomImageIconCode(value: unknown): value is string {
  return typeof value === "string" && /^img:[a-z0-9-]+$/.test(value.trim());
}

/** Lucide bank ids and custom image ids stored in icon_code. */
export function isWebsiteIconCode(value: unknown): value is string {
  return isIconCode(value) || isCustomImageIconCode(value);
}

/** Icon id the website should draw for a message: icon_code first, then a legacy icon: short_title. */
export function messageIconValue(message: {
  iconCode?: string | null;
  shortTitle?: string | null;
}): string | null {
  if (isWebsiteIconCode(message.iconCode)) return message.iconCode!.trim();
  if (isWebsiteIconCode(message.shortTitle)) return message.shortTitle!.trim();
  return message.iconCode ?? null;
}
