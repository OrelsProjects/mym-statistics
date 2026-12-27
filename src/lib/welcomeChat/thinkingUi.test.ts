import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";

const chat = readFileSync("src/app/home/WelcomeChat.tsx", "utf8");
const launcherCss = readFileSync("src/components/siteChat/siteChatLauncher.css", "utf8");

test("the welcome chat waits out a thinking pause and shows Itzik thinking", () => {
  assert.match(chat, /waitUntilThinkingDone/);
  assert.match(chat, /copy\.thinking/);
  assert.match(chat, /welcome-chat-thinking/);
  assert.match(chat, /AbortController/);
  assert.match(chat, /busyRef/);
});

test("the Deep Siam chat thinking bubble uses the light aqua accents and a reduced-motion fallback", () => {
  assert.match(launcherCss, /\.site-chat-launcher \.wc-wait \{[\s\S]*background: #e3f5f4/);
  assert.match(launcherCss, /border-color: #cbeae8/);
  assert.match(launcherCss, /color: #0b4f5e/);
  assert.match(launcherCss, /prefers-reduced-motion: reduce[\s\S]*\.site-chat-launcher \.wc-wait-dots span \{[\s\S]*animation: none/);
  assert.doesNotMatch(launcherCss, /linear-gradient|radial-gradient|#ff00|#0ff|neon/i);
});
