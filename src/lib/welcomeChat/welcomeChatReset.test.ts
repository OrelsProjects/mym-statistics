import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";

const chat = readFileSync("src/app/home/WelcomeChat.tsx", "utf8");
const shared = readFileSync("src/lib/welcomeChat/sharedState.ts", "utf8");
const hook = readFileSync("src/lib/welcomeChat/useWelcomeChatChrome.ts", "utf8");

test("reset clears the conversation, persisted history, and chat chrome", () => {
  assert.match(chat, /aria-label="איפוס השיחה"/);
  assert.match(chat, /data-testid="welcome-chat-reset"/);
  assert.match(chat, /const showReset = hasUserTurns \|\| chrome\.placed/);
  assert.match(chat, /function resetConversation\(\)/);
  assert.match(chat, /stopPending\(\)/);
  assert.match(chat, /setTurns\(fresh\)/);
  assert.match(chat, /clearSharedChat\(\)/);
  assert.match(chat, /chrome\.resetChrome\(\)/);
  assert.match(chat, /initialTurns\(\)/);
  assert.doesNotMatch(chat, /איפוס מיקום השיחה/);
  assert.doesNotMatch(chat, /welcome-chat-reset-pos/);
  assert.match(shared, /export function clearSharedChat/);
  assert.match(shared, /sessionStorage\.removeItem\(CHAT_KEY\)/);
  assert.match(hook, /const resetChrome = \(\) =>/);
  assert.match(hook, /saveChatSize\(null\)/);
  assert.match(hook, /saveChatExpanded\(false\)/);
});

test("header buttons stop pointerdown so long-press drag cannot swallow the click", () => {
  assert.match(chat, /function stopHeaderButtonDrag/);
  assert.match(chat, /onPointerDown=\{stopHeaderButtonDrag\}/);
  const resetAt = chat.indexOf('data-testid="welcome-chat-reset"');
  const expandAt = chat.indexOf('data-testid="welcome-chat-expand"');
  const closeAt = chat.indexOf('data-testid="welcome-chat-close"');
  assert.ok(resetAt > 0 && expandAt > 0 && closeAt > 0);
  assert.match(chat.slice(resetAt - 220, resetAt), /onPointerDown=\{stopHeaderButtonDrag\}/);
  assert.match(chat.slice(expandAt - 220, expandAt), /onPointerDown=\{stopHeaderButtonDrag\}/);
  assert.match(chat.slice(closeAt - 180, closeAt), /onPointerDown=\{stopHeaderButtonDrag\}/);
});
