import assert from "node:assert/strict";
import test from "node:test";
import { THINKING_TEXT } from "./copy";
import { delay, remainingThinkingMs, THINKING_MIN_MS, waitUntilThinkingDone } from "./thinking";

test("the thinking pause is a short natural beat of about 1.2 seconds", () => {
  assert.equal(THINKING_MIN_MS, 1200);
  assert.ok(THINKING_MIN_MS >= 1000 && THINKING_MIN_MS <= 1500);
});

test("the thinking label stays in masculine Hebrew for Itzik", () => {
  assert.equal(THINKING_TEXT, "איציק חושב…");
  assert.doesNotMatch(THINKING_TEXT, /חושבת|כותבת/);
});

test("the English thinking label names Itzik", async () => {
  const { THINKING_TEXT_EN } = await import("./copy");
  assert.equal(THINKING_TEXT_EN, "Itzik is thinking…");
});

test("remaining thinking time is the leftover of the minimum pause", () => {
  assert.equal(remainingThinkingMs(1000, 1000, 1200), 1200);
  assert.equal(remainingThinkingMs(1000, 1500, 1200), 700);
  assert.equal(remainingThinkingMs(1000, 2200, 1200), 0);
  assert.equal(remainingThinkingMs(1000, 4000, 1200), 0);
});

test("a fast reply still waits out the remaining thinking pause", async () => {
  const started = Date.now();
  await waitUntilThinkingDone(started, undefined, 40);
  assert.ok(Date.now() - started >= 35);
});

test("a slow reply is not delayed further", async () => {
  const started = Date.now() - 80;
  const t0 = Date.now();
  await waitUntilThinkingDone(started, undefined, 40);
  assert.ok(Date.now() - t0 < 30);
});

test("an aborted thinking wait stops immediately", async () => {
  const controller = new AbortController();
  const pending = delay(500, controller.signal);
  controller.abort();
  await assert.rejects(pending, (error: unknown) => error instanceof DOMException && error.name === "AbortError");
});

test("waiting after abort does not keep the thinking pause going", async () => {
  const controller = new AbortController();
  controller.abort();
  const t0 = Date.now();
  await assert.rejects(
    waitUntilThinkingDone(Date.now(), controller.signal, 400),
    (error: unknown) => error instanceof DOMException && error.name === "AbortError",
  );
  assert.ok(Date.now() - t0 < 50);
});
