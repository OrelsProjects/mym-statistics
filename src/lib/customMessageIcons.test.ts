import assert from "node:assert/strict";
import test from "node:test";
import {
  resolveCustomImageIcon,
  resolveMessageDisplayIcon,
  resolvedMessageIconCode,
  titleDefaultCustomIcon,
} from "./customMessageIcons";
import {
  isCustomImageIconCode,
  isWebsiteIconCode,
  messageIconValue,
} from "./messageIconCode";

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

test("1+2 gold titles default to two gold stars", () => {
  for (const title of [
    "כוכב 1+2 זהב",
    "1+2 זהב",
    "כוכב 1 + 2 זהב",
    "  כוכב 1+2 זהב  ",
  ]) {
    assert.equal(titleDefaultCustomIcon(title)?.id, "two-gold-stars", title);
  }
});

test("single gold star titles do not use the two-star icon", () => {
  for (const title of ["כוכב 1 זהב", "1 זהב", "כוכב זהב", "כוכב 2 זהב"]) {
    assert.equal(titleDefaultCustomIcon(title), null, title);
  }
});

test("1+2 savings titles default to two piggy banks", () => {
  for (const title of ["1+2 חיסכון", "כוכב 1+2 חיסכון", "1 + 2 חיסכון"]) {
    assert.equal(titleDefaultCustomIcon(title)?.id, "two-piggy-banks", title);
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

test("unrelated titles keep their lucide icon", () => {
  const resolved = resolveMessageDisplayIcon({
    title: "כוכב 1 זהב",
    iconCode: "icon:specialties:Star",
  });
  assert.equal(resolved.kind, "lucide");
  if (resolved.kind === "lucide") {
    assert.equal(resolved.iconName, "Star");
  }
});
