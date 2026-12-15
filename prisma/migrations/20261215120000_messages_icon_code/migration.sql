-- Website icon choice for message tiles, stored separately from short_title.
-- short_title stays the emoji/text shown by the Android app (Orel's CommunicAid).
ALTER TABLE "messages" ADD COLUMN IF NOT EXISTS "icon_code" TEXT;
