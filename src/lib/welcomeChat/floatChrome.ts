/**
 * Desktop enlarge / corner-resize and long-press drag for the floating welcome chat.
 * Preferences stay in localStorage. /ipad never mounts this widget.
 */

export const LONG_PRESS_MS = 450;
export const MOVE_CANCEL_PX = 10;
export const VIEW_MARGIN = 8;
export const DESKTOP_MIN_PX = 768;
export const MIN_CHAT_WIDTH = 280;
export const MIN_CHAT_HEIGHT = 320;
export const EXPANDED_MAX_WIDTH = 720;
export const EXPANDED_WIDTH_RATIO = 0.9;
export const EXPANDED_HEIGHT_RATIO = 0.85;

export const POS_KEY = "054-welcome-chat-pos";
export const LAUNCHER_POS_KEY = "054-welcome-chat-launcher-pos";
export const SIZE_KEY = "054-welcome-chat-size";
export const EXPANDED_KEY = "054-welcome-chat-expanded";

export type Point = { left: number; top: number };
export type Size = { width: number; height: number };

export function isDesktopViewport(width = typeof window === "undefined" ? 0 : window.innerWidth) {
  return width >= DESKTOP_MIN_PX;
}

export function clamp(value: number, min: number, max: number) {
  if (max < min) return min;
  return Math.min(max, Math.max(min, value));
}

export function clampPosition(pos: Point, size: Size, view: Size, margin = VIEW_MARGIN): Point {
  const maxLeft = Math.max(margin, view.width - size.width - margin);
  const maxTop = Math.max(margin, view.height - size.height - margin);
  return {
    left: Math.round(clamp(pos.left, margin, maxLeft)),
    top: Math.round(clamp(pos.top, margin, maxTop)),
  };
}

export function clampSize(size: Size, view: Size, margin = VIEW_MARGIN): Size {
  const maxWidth = Math.max(MIN_CHAT_WIDTH, view.width - margin * 2);
  const maxHeight = Math.max(MIN_CHAT_HEIGHT, view.height - margin * 2);
  return {
    width: Math.round(clamp(size.width, MIN_CHAT_WIDTH, maxWidth)),
    height: Math.round(clamp(size.height, MIN_CHAT_HEIGHT, maxHeight)),
  };
}

export function expandedSize(view: Size): Size {
  return clampSize(
    {
      width: Math.min(EXPANDED_MAX_WIDTH, view.width * EXPANDED_WIDTH_RATIO),
      height: view.height * EXPANDED_HEIGHT_RATIO,
    },
    view,
  );
}

export function viewportSize(): Size {
  if (typeof window === "undefined") return { width: 0, height: 0 };
  const vv = window.visualViewport;
  return {
    width: Math.round(vv?.width ?? window.innerWidth),
    height: Math.round(vv?.height ?? window.innerHeight),
  };
}

function readJson(key: string): unknown {
  try {
    const raw = localStorage.getItem(key);
    return raw ? JSON.parse(raw) : null;
  } catch {
    return null;
  }
}

function writeJson(key: string, value: unknown) {
  try {
    if (value == null) localStorage.removeItem(key);
    else localStorage.setItem(key, JSON.stringify(value));
  } catch {
    /* storage blocked */
  }
}

function asPoint(value: unknown): Point | null {
  if (!value || typeof value !== "object") return null;
  const left = (value as Point).left;
  const top = (value as Point).top;
  if (typeof left !== "number" || typeof top !== "number" || !Number.isFinite(left) || !Number.isFinite(top)) return null;
  return { left, top };
}

function asSize(value: unknown): Size | null {
  if (!value || typeof value !== "object") return null;
  const width = (value as Size).width;
  const height = (value as Size).height;
  if (typeof width !== "number" || typeof height !== "number" || !Number.isFinite(width) || !Number.isFinite(height)) return null;
  return { width, height };
}

export function loadChatPosition(): Point | null {
  return asPoint(readJson(POS_KEY));
}

export function saveChatPosition(pos: Point | null) {
  writeJson(POS_KEY, pos);
}

export function loadLauncherPosition(): Point | null {
  return asPoint(readJson(LAUNCHER_POS_KEY));
}

export function saveLauncherPosition(pos: Point | null) {
  writeJson(LAUNCHER_POS_KEY, pos);
}

export function loadChatSize(): Size | null {
  return asSize(readJson(SIZE_KEY));
}

export function saveChatSize(size: Size | null) {
  writeJson(SIZE_KEY, size);
}

export function loadChatExpanded(): boolean {
  try {
    return localStorage.getItem(EXPANDED_KEY) === "1";
  } catch {
    return false;
  }
}

export function saveChatExpanded(expanded: boolean) {
  try {
    localStorage.setItem(EXPANDED_KEY, expanded ? "1" : "0");
  } catch {
    /* storage blocked */
  }
}

export function floatRootOf(node: Element | null): HTMLElement | null {
  if (!node) return null;
  return (node.closest(".site-chat-launcher") as HTMLElement | null) ?? (node.closest(".wc") as HTMLElement | null);
}

export function applyPlacedPosition(root: HTMLElement, pos: Point | null) {
  if (!pos) {
    root.classList.remove("is-placed");
    root.style.removeProperty("--wc-left");
    root.style.removeProperty("--wc-top");
    root.style.left = "";
    root.style.top = "";
    root.style.right = "";
    root.style.bottom = "";
    return;
  }
  root.classList.add("is-placed");
  root.style.setProperty("--wc-left", `${pos.left}px`);
  root.style.setProperty("--wc-top", `${pos.top}px`);
  // Physical left/top only. In RTL, inset-inline-end maps to left and would undo the drag.
  root.style.left = `${pos.left}px`;
  root.style.top = `${pos.top}px`;
  root.style.right = "auto";
  root.style.bottom = "auto";
}

export function applyChatSize(panel: HTMLElement, size: Size | null, expanded: boolean) {
  panel.classList.toggle("is-expanded", expanded);
  panel.classList.toggle("is-sized", !!size && !expanded);
  if (expanded) {
    const next = expandedSize(viewportSize());
    panel.style.setProperty("--wc-width", `${next.width}px`);
    panel.style.setProperty("--wc-height", `${next.height}px`);
    return next;
  }
  if (size) {
    const next = clampSize(size, viewportSize());
    panel.style.setProperty("--wc-width", `${next.width}px`);
    panel.style.setProperty("--wc-height", `${next.height}px`);
    return next;
  }
  panel.style.removeProperty("--wc-width");
  panel.style.removeProperty("--wc-height");
  return null;
}

export function rectSize(el: HTMLElement): Size {
  const r = el.getBoundingClientRect();
  return { width: r.width, height: r.height };
}

export function rectPoint(el: HTMLElement): Point {
  const r = el.getBoundingClientRect();
  return { left: r.left, top: r.top };
}
