import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";

const chat = readFileSync("src/app/home/WelcomeChat.tsx", "utf8");
const homeCss = readFileSync("src/app/home/home.css", "utf8");
const launcherCss = readFileSync("src/components/siteChat/siteChatLauncher.css", "utf8");

test("phone chat fills the screen and hides the floating contact buttons", () => {
  assert.match(homeCss, /\.eilat360 \.wc\.is-open:not\(\.is-placed\)/);
  assert.match(homeCss, /--wc-mobile-top, 12dvh/);
  assert.match(homeCss, /--wc-mobile-height/);
  assert.doesNotMatch(homeCss, /max-height: calc\(50dvh - 84px\)/);
  assert.match(homeCss, /body:has\(\.eilat360 \.wc\.is-open\) \.eilat360 \.social/);
  assert.match(launcherCss, /--wc-mobile-top, 12dvh/);
  assert.match(launcherCss, /body:has\(\.site-chat-launcher \.wc\.is-open\) \.ds-floats/);
  assert.match(launcherCss, /\.ds-contact-bar/);
  assert.match(chat, /visualViewport/);
  assert.match(chat, /--wc-mobile-height/);
  assert.match(chat, /getBoundingClientRect/);
  const chrome = readFileSync("src/lib/welcomeChat/useWelcomeChatChrome.ts", "utf8");
  assert.match(chrome, /window\.innerWidth < 768/);
  assert.match(chrome, /applyPlacedPosition\(root, null\)/);
});

test("desktop and iPad chat height rules stay outside the phone media query", () => {
  assert.match(homeCss, /@media \(min-width: 768px\) \{[\s\S]*\.eilat360 \.wc\.is-open \{[\s\S]*bottom: max\(24px, calc\(100dvh - 720px\)\)/);
  assert.match(launcherCss, /@media \(min-width: 768px\) \{[\s\S]*height: min\(600px, calc\(100dvh - 48px\)\)/);
});
