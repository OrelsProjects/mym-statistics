import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";
import { READY_QUESTIONS } from "./copy";

const chat = readFileSync("src/app/home/WelcomeChat.tsx", "utf8");
const homeCss = readFileSync("src/app/home/home.css", "utf8");
const launcherCss = readFileSync("src/components/siteChat/siteChatLauncher.css", "utf8");

test("the three ready-question texts stay the same preset dive questions", () => {
  assert.deepEqual([...READY_QUESTIONS], [
    "מתי יש צלילת היכרות?",
    "מתי יש צלילות מודרכות?",
    "מתי יש צלילת רענון?",
  ]);
});

test("preset question chips render above the messages list even when a conversation is present", () => {
  const presetsAt = chat.indexOf('data-testid="welcome-chat-presets"');
  const logAt = chat.indexOf('data-testid="welcome-chat-log"');
  const chipsAt = chat.indexOf('className="wc-chips"');
  const logOpenAt = chat.indexOf('<div className="wc-log"');

  assert.ok(presetsAt > 0, "preset chips container is present");
  assert.ok(logAt > 0, "messages list container is present");
  assert.ok(chipsAt > 0 && logOpenAt > 0);
  assert.ok(presetsAt < logAt, "preset questions render before the messages list");
  assert.ok(chipsAt < logOpenAt, "preset chips sit above the scrollable messages container");

  const chipsBlock = chat.slice(chipsAt, logOpenAt);
  assert.match(chipsBlock, /READY_QUESTIONS\.map/);
  assert.doesNotMatch(chipsBlock, /welcome-chat-log/);

  const logBlock = chat.slice(logOpenAt);
  assert.doesNotMatch(logBlock, /className="wc-chips"/);
  assert.doesNotMatch(logBlock, /READY_QUESTIONS\.map/);
  assert.match(logBlock, /turns\.map/);
});

test("ready-question banners hide on a phone after the first visitor message, and stay on wider screens until a banner answer", () => {
  assert.match(chat, /function showBannersOf\(turns: Turn\[\], busy: boolean, phone: boolean\)/);
  assert.match(chat, /if \(busy\) return false;/);
  assert.match(chat, /if \(phone && turns\.some\(turn => turn\.role === "user"\)\) return false;/);
  assert.match(chat, /const bannerAnswerShown = turns\.some\(turn => turn\.dismissible\);/);
  assert.match(chat, /return !bannerAnswerShown;/);
  assert.match(chat, /showBannersOf\(turns, busy, phone\)/);
  assert.doesNotMatch(chat, /turns\.length\s*[<>=]/);
});

test("the pinned preset bar stays compact and the message list still scrolls", () => {
  assert.match(homeCss, /\.eilat360 \.wc-chips \{[\s\S]*flex: none/);
  assert.match(homeCss, /\.eilat360 \.wc-log \{[\s\S]*overflow-y: auto/);
  assert.match(launcherCss, /\.site-chat-launcher \.wc-chips \{[\s\S]*flex: none/);
  assert.match(launcherCss, /\.site-chat-launcher \.wc-log \{[\s\S]*overflow-y: auto/);
  assert.match(chat, /list\.scrollTop = list\.scrollHeight/);
  assert.match(chat, /nodeTop - listTop - 8/);
});
