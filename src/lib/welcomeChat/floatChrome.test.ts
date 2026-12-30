import assert from "node:assert/strict";
import test from "node:test";
import {
  EXPANDED_MAX_WIDTH,
  LONG_PRESS_MS,
  clampPosition,
  clampSize,
  expandedSize,
  isDesktopViewport,
} from "./floatChrome";

test("long-press delay sits in the requested 400-500ms window", () => {
  assert.ok(LONG_PRESS_MS >= 400 && LONG_PRESS_MS <= 500);
});

test("desktop enlarge size is comfortable and stays inside the viewport", () => {
  const desktop = expandedSize({ width: 1440, height: 900 });
  assert.equal(desktop.width, EXPANDED_MAX_WIDTH);
  assert.equal(desktop.height, Math.round(900 * 0.85));

  const narrow = expandedSize({ width: 800, height: 700 });
  assert.equal(narrow.width, Math.round(800 * 0.9));
  assert.ok(narrow.height <= 700 - 16);
});

test("clamp keeps the chat and launcher inside the viewport", () => {
  const view = { width: 430, height: 932 };
  const size = { width: 380, height: 500 };
  assert.deepEqual(clampPosition({ left: -40, top: -10 }, size, view), { left: 8, top: 8 });
  assert.deepEqual(clampPosition({ left: 400, top: 900 }, size, view), { left: 42, top: 424 });
});

test("custom size cannot shrink below the usable minimum or grow past the screen", () => {
  const view = { width: 1440, height: 900 };
  assert.deepEqual(clampSize({ width: 100, height: 100 }, view), { width: 280, height: 320 });
  assert.deepEqual(clampSize({ width: 2000, height: 2000 }, view), { width: 1424, height: 884 });
});

test("expand and corner-resize stay desktop-only", () => {
  assert.equal(isDesktopViewport(767), false);
  assert.equal(isDesktopViewport(768), true);
  assert.equal(isDesktopViewport(1440), true);
});
