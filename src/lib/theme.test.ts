import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { describe, it } from "node:test";
import {
  THEME_BOOT_SCRIPT,
  THEME_DARK,
  THEME_LIGHT,
  THEME_STORAGE_KEY,
  applyThemeToRoot,
  isIpadPath,
  nextTheme,
  resolveStoredTheme,
  themeForPath,
  themeToggleLabel,
} from "./theme";

describe("site theme persistence", () => {
  it("defaults first-time visitors to light and only honors an explicit saved dark value", () => {
    assert.equal(resolveStoredTheme(null), THEME_LIGHT);
    assert.equal(resolveStoredTheme(undefined), THEME_LIGHT);
    assert.equal(resolveStoredTheme(""), THEME_LIGHT);
    assert.equal(resolveStoredTheme("light"), THEME_LIGHT);
    assert.equal(resolveStoredTheme("system"), THEME_LIGHT);
    assert.equal(resolveStoredTheme("dark"), THEME_DARK);
    assert.equal(THEME_STORAGE_KEY, "theme");
  });

  it("keeps /ipad presentation pages in light mode even when dark is saved", () => {
    assert.equal(isIpadPath("/ipad"), true);
    assert.equal(isIpadPath("/ipad/token/sochnim"), true);
    assert.equal(isIpadPath("/deepsiam"), false);
    assert.equal(themeForPath("/ipad", "dark"), THEME_LIGHT);
    assert.equal(themeForPath("/eilat-attractions", "dark"), THEME_DARK);
    assert.equal(themeForPath("/", null), THEME_LIGHT);
  });

  it("toggles between light and dark and labels the control in Hebrew or English", () => {
    assert.equal(nextTheme(THEME_LIGHT), THEME_DARK);
    assert.equal(nextTheme(THEME_DARK), THEME_LIGHT);
    assert.equal(themeToggleLabel("/", THEME_LIGHT), "מעבר למצב כהה");
    assert.equal(themeToggleLabel("/deepsiam", THEME_DARK), "מעבר למצב בהיר");
    assert.equal(themeToggleLabel("/en/deepsiam", THEME_LIGHT), "Switch to dark mode");
    assert.equal(themeToggleLabel("/en/deepsiam/diving-school", THEME_DARK), "Switch to light mode");
  });

  it("writes the dark class and data-theme onto the root element", () => {
    const classes = new Set<string>(["light"]);
    const attrs: Record<string, string> = {};
    const root = {
      classList: {
        add: (c: string) => { classes.add(c); },
        remove: (c: string) => { classes.delete(c); },
      },
      setAttribute: (k: string, v: string) => { attrs[k] = v; },
      style: { colorScheme: "light" },
    };
    applyThemeToRoot(root, THEME_DARK);
    assert.equal(classes.has("dark"), true);
    assert.equal(classes.has("light"), false);
    assert.equal(attrs["data-theme"], "dark");
    assert.equal(root.style.colorScheme, "dark");
    applyThemeToRoot(root, THEME_LIGHT);
    assert.equal(classes.has("light"), true);
    assert.equal(classes.has("dark"), false);
    assert.equal(attrs["data-theme"], "light");
  });
});

describe("site theme wiring", () => {
  it("boots the saved theme in the root layout before first paint", () => {
    const layout = readFileSync("src/app/layout.tsx", "utf8");
    assert.match(layout, /THEME_BOOT_SCRIPT/);
    assert.match(layout, /dangerouslySetInnerHTML/);
    assert.match(layout, /SiteThemeToggle/);
    assert.match(THEME_BOOT_SCRIPT, /localStorage\.getItem\("theme"\)/);
    assert.match(THEME_BOOT_SCRIPT, /data-theme/);
    assert.match(THEME_BOOT_SCRIPT, /\/ipad/);
  });

  it("no longer forces light mode in the theme provider", () => {
    const provider = readFileSync("src/providers/ThemeProvider.tsx", "utf8");
    assert.doesNotMatch(provider, /forcedTheme="light"/);
    assert.match(provider, /defaultTheme="light"/);
    assert.match(provider, /enableSystem=\{false\}/);
    assert.match(provider, /forcedTheme=\{ipad \? "light"/);
  });

  it("keeps category and product photos at full brightness in dark mode", () => {
    const css = readFileSync("src/app/theme-dark.css", "utf8");
    assert.match(css, /html\.dark img/);
    assert.match(css, /filter:\s*none\s*!important/);
    assert.match(css, /opacity:\s*1\s*!important/);
    assert.doesNotMatch(css, /html\.dark img[^{]*\{[^}]*brightness\(/);
    assert.doesNotMatch(css, /html\.dark[^{]*img[^{]*\{[^}]*rgba\(0,\s*0,\s*0/);
  });
});
