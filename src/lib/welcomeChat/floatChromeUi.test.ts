import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";

const chat = readFileSync("src/app/home/WelcomeChat.tsx", "utf8");
const launcher = readFileSync("src/components/siteChat/SiteChatLauncher.tsx", "utf8");
const chromeCss = readFileSync("src/app/home/welcomeChatChrome.css", "utf8");
const launcherCss = readFileSync("src/components/siteChat/siteChatLauncher.css", "utf8");
const home = readFileSync("src/app/home/EilatHome.tsx", "utf8");
const hook = readFileSync("src/lib/welcomeChat/useWelcomeChatChrome.ts", "utf8");
const drag = readFileSync("src/lib/welcomeChat/useLongPressDrag.ts", "utf8");

test("desktop chat can enlarge, remember the choice, and resize from a corner", () => {
  assert.match(chat, /data-testid="welcome-chat-expand"/);
  assert.match(chat, /aria-label=\{chrome.expanded \? "הקטנת חלון השיחה" : "הגדלת חלון השיחה"\}/);
  assert.match(chat, /data-testid="welcome-chat-resize"/);
  assert.match(chat, /aria-label="שינוי גודל חלון השיחה מהפינה"/);
  assert.match(hook, /saveChatExpanded/);
  assert.match(hook, /saveChatSize/);
  assert.match(chromeCss, /min\(720px, 90vw\)/);
  assert.match(chromeCss, /85vh/);
  assert.match(chromeCss, /@media \(max-width: 767px\)[\s\S]*\.wc-expand/);
});

test("long-press drag uses pointer events, keeps tap-to-open, and persists a clamped position", () => {
  assert.match(drag, /LONG_PRESS_MS/);
  assert.match(drag, /pointermove/);
  assert.match(chat, /chrome.headerDrag.onPointerDown/);
  assert.match(chat, /chrome.launcherDrag.onPointerDown/);
  assert.match(launcher, /onPointerDown=\{onPointerDown\}/);
  assert.match(launcher, /consumeClick\(\)/);
  assert.match(hook, /saveChatPosition/);
  assert.match(hook, /orientationchange/);
  assert.match(chat, /aria-label="איפוס מיקום השיחה"/);
  assert.match(chromeCss, /wc-float-dragging/);
  assert.doesNotMatch(chromeCss, /inset-inline-end:\s*auto/);
  assert.match(readFileSync("src/lib/welcomeChat/floatChrome.ts", "utf8"), /Physical left\/top only/);
});

test("home and site launcher opt into float chrome; /ipad stays untouched", () => {
  assert.match(home, /<WelcomeChat shared floatChrome \/>/);
  assert.match(launcher, /floatChrome/);
  assert.match(launcher, /"\/ipad"/);
  assert.doesNotMatch(chromeCss, /ipad\.css|IpadGallery|\/ipad\//);
  assert.match(launcherCss, /#e3f5f4/);
  assert.match(launcherCss, /#cbeae8/);
  assert.match(launcherCss, /#0b4f5e/);
  assert.doesNotMatch(launcherCss, /neon|#ff00|#0ff/i);
});
