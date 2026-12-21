import assert from "node:assert/strict";
import { existsSync } from "node:fs";
import path from "node:path";
import test from "node:test";
import {
  CUSTOM_IMAGE_ICONS,
  resolveCustomImageIcon,
  resolveMessageDisplayIcon,
  resolvedMessageIconCode,
  titleDefaultCustomIcon,
} from "./customMessageIcons";
import { MESSAGE_PHOTO_TITLES } from "./messagePhotoRegistry";
import {
  isCustomImageIconCode,
  isWebsiteIconCode,
  messageIconValue,
} from "./messageIconCode";

const PUBLIC_DIR = path.join(process.cwd(), "public");

test("custom image codes are website icon codes", () => {
  assert.equal(isCustomImageIconCode("img:two-gold-stars"), true);
  assert.equal(isCustomImageIconCode("img:two-piggy-banks"), true);
  assert.equal(isWebsiteIconCode("img:two-gold-stars"), true);
  assert.equal(isWebsiteIconCode("icon:specialties:Star"), true);
  assert.equal(isWebsiteIconCode("⭐"), false);
  assert.equal(resolveCustomImageIcon("img:two-gold-stars")?.id, "two-gold-stars");
  assert.equal(
    resolveCustomImageIcon("img:two-gold-stars")?.src,
    "/icons/messages/two-gold-stars.png",
  );
  assert.equal(
    resolveCustomImageIcon("img:two-piggy-banks")?.src,
    "/icons/messages/two-piggy-banks.png",
  );
});

test("messageIconValue prefers img: icon_code and never needs short_title", () => {
  assert.equal(
    messageIconValue({
      iconCode: "img:two-piggy-banks",
      shortTitle: "🐷",
    }),
    "img:two-piggy-banks",
  );
  assert.equal(
    messageIconValue({
      iconCode: null,
      shortTitle: "img:two-gold-stars",
    }),
    "img:two-gold-stars",
  );
});

test("the registry covers 73 photos and every mapped PNG exists in public", () => {
  assert.equal(CUSTOM_IMAGE_ICONS.length, 73);
  const ids = new Set(CUSTOM_IMAGE_ICONS.map(icon => icon.id));
  assert.equal(ids.size, 73);
  for (const icon of CUSTOM_IMAGE_ICONS) {
    assert.equal(icon.code, `img:${icon.id}`);
    assert.equal(icon.src, `/icons/messages/${icon.id}.png`);
    assert.equal(
      existsSync(path.join(PUBLIC_DIR, icon.src.slice(1))),
      true,
      icon.src,
    );
  }
});

test("every mapped message title resolves to its photo", () => {
  assert.equal(MESSAGE_PHOTO_TITLES.length >= 89, true);
  for (const [title, id] of MESSAGE_PHOTO_TITLES) {
    assert.equal(titleDefaultCustomIcon(title)?.id, id, title);
  }
});

test("title matching normalizes spacing, plus signs, and English case", () => {
  assert.equal(titleDefaultCustomIcon("  1+2 זהב  ")?.id, "two-gold-stars");
  assert.equal(titleDefaultCustomIcon("כוכב 1 + 2 זהב")?.id, "two-gold-stars");
  assert.equal(titleDefaultCustomIcon("1 + 2 חיסכון")?.id, "two-piggy-banks");
  assert.equal(titleDefaultCustomIcon("1+2 חסכון")?.id, "two-piggy-banks");
  assert.equal(titleDefaultCustomIcon("cloud")?.id, "scubacloud-laptop");
  assert.equal(titleDefaultCustomIcon("ScubaCloud")?.id, "scubacloud-laptop");
  assert.equal(titleDefaultCustomIcon("sdi")?.id, "cert-search");
  assert.equal(titleDefaultCustomIcon("סיימנו")?.id, "closed-night");
  assert.equal(titleDefaultCustomIcon("משפחתי")?.id, "family-suite");
});

test("single gold star titles use the one-star photo", () => {
  assert.equal(titleDefaultCustomIcon("כוכב 1 זהב")?.id, "one-gold-star");
  assert.equal(titleDefaultCustomIcon("כוכב 1")?.id, "one-gold-star");
  assert.equal(titleDefaultCustomIcon("כוכב 2")?.id, "two-silver-stars");
});

test("unmapped titles stay unmatched", () => {
  for (const title of ["1 זהב", "כוכב זהב", "כוכב 2 זהב", "הודעה חדשה"]) {
    assert.equal(titleDefaultCustomIcon(title), null, title);
  }
});

test("legacy lucide icon_code still yields the title default custom image", () => {
  const resolved = resolveMessageDisplayIcon({
    title: "כוכב 1+2 זהב",
    iconCode: "icon:specialties:Star",
    shortTitle: "⭐",
  });
  assert.equal(resolved.kind, "image");
  if (resolved.kind === "image") {
    assert.equal(resolved.icon.code, "img:two-gold-stars");
  }
  assert.equal(
    resolvedMessageIconCode({
      title: "1+2 חיסכון",
      iconCode: "icon:pricelist:Wallet",
    }),
    "img:two-piggy-banks",
  );
  assert.equal(
    resolvedMessageIconCode({
      title: "שנירקול",
      iconCode: "icon:snorkel:Waves",
    }),
    "img:snorkel-set",
  );
});

test("an explicit custom image pick wins over the title default", () => {
  const resolved = resolveMessageDisplayIcon({
    title: "כוכב 1+2 זהב",
    iconCode: "img:two-piggy-banks",
  });
  assert.equal(resolved.kind, "image");
  if (resolved.kind === "image") {
    assert.equal(resolved.icon.code, "img:two-piggy-banks");
  }
});

test("unmapped titles keep their lucide icon", () => {
  const resolved = resolveMessageDisplayIcon({
    title: "הודעה חדשה",
    iconCode: "icon:specialties:Star",
  });
  assert.equal(resolved.kind, "lucide");
  if (resolved.kind === "lucide") {
    assert.equal(resolved.iconName, "Star");
  }
});
