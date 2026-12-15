/**
 * Website icon ids look like `icon:{topic}:{LucideName}`.
 * They live in messages.icon_code. messages.short_title is the emoji/text that
 * Orel's Android app (CommunicAid) shows, so `icon:` codes must never be written there.
 */
export function isIconCode(value: unknown): value is string {
  return typeof value === "string" && value.trim().startsWith("icon:");
}

/** Icon id the website should draw for a message: icon_code first, then a legacy icon: short_title. */
export function messageIconValue(message: {
  iconCode?: string | null;
  shortTitle?: string | null;
}): string | null {
  if (isIconCode(message.iconCode)) return message.iconCode!.trim();
  if (isIconCode(message.shortTitle)) return message.shortTitle!.trim();
  return message.iconCode ?? null;
}
