"use client";

import { useCallback, useEffect, useLayoutEffect, useRef, useState, type PointerEvent as ReactPointerEvent, type RefObject } from "react";
import {
  applyChatSize,
  applyPlacedPosition,
  clampPosition,
  clampSize,
  floatRootOf,
  isDesktopViewport,
  loadChatExpanded,
  loadChatPosition,
  loadChatSize,
  rectPoint,
  rectSize,
  saveChatExpanded,
  saveChatPosition,
  saveChatSize,
  viewportSize,
  type Point,
  type Size,
} from "./floatChrome";
import { useLongPressDrag } from "./useLongPressDrag";

function panelOf(root: HTMLElement | null) {
  if (!root) return null;
  return (root.classList.contains("wc") ? root : root.querySelector<HTMLElement>(".wc")) ?? root;
}

export function useWelcomeChatChrome(enabled: boolean, open: boolean, anchorRef: RefObject<HTMLElement | null>) {
  const [desktop, setDesktop] = useState(false);
  const [expanded, setExpanded] = useState(false);
  const [placed, setPlaced] = useState(false);
  const [dragging, setDragging] = useState(false);
  const posRef = useRef<Point | null>(null);
  const sizeRef = useRef<Size | null>(null);
  const expandedRef = useRef(false);
  const dragRef = useRef<{ pointer: Point; start: Point } | null>(null);

  const rootNow = () => floatRootOf(anchorRef.current);
  const panelNow = () => panelOf(rootNow());

  const paint = useCallback(() => {
    const root = rootNow();
    const panel = panelNow();
    if (!root || !panel) return;
    root.classList.toggle("is-dragging", dragging);
    panel.classList.toggle("is-dragging", dragging);
    if (open && desktop) applyChatSize(panel, sizeRef.current, expandedRef.current);
    else {
      panel.classList.remove("is-expanded", "is-sized");
      panel.style.removeProperty("--wc-width");
      panel.style.removeProperty("--wc-height");
    }
    const view = viewportSize();
    const boxEl = open ? panel : root;
    let box = rectSize(boxEl);
    // A phone sheet is meant to sit on the screen edges. The overflow check would
    // treat that as a drag and pin the panel, which then drops the full-height layout.
    if (typeof window !== "undefined" && window.innerWidth < 768) {
      posRef.current = null;
      applyPlacedPosition(root, null);
      if (placed) setPlaced(false);
      return;
    }
    if (!posRef.current && open) {
      const rect = boxEl.getBoundingClientRect();
      const overflows =
        rect.top < 8 || rect.left < 8 || rect.bottom > view.height - 8 || rect.right > view.width - 8;
      if (overflows) posRef.current = { left: rect.left, top: rect.top };
    }
    if (posRef.current) {
      box = rectSize(boxEl);
      const next = clampPosition(posRef.current, box, view);
      posRef.current = next;
      applyPlacedPosition(root, next);
      saveChatPosition(next);
      if (!placed) setPlaced(true);
    } else {
      applyPlacedPosition(root, null);
    }
  }, [desktop, dragging, open, placed]);

  useLayoutEffect(() => {
    if (!enabled) return;
    setDesktop(isDesktopViewport());
    const storedExpanded = loadChatExpanded();
    expandedRef.current = storedExpanded;
    setExpanded(storedExpanded);
    sizeRef.current = loadChatSize();
    const storedPos = window.innerWidth < 768 ? null : loadChatPosition();
    posRef.current = storedPos;
    setPlaced(!!storedPos);
  }, [enabled]);

  useEffect(() => {
    if (!enabled) return;
    const syncDesktop = () => setDesktop(isDesktopViewport());
    window.addEventListener("resize", syncDesktop);
    return () => window.removeEventListener("resize", syncDesktop);
  }, [enabled]);

  useLayoutEffect(() => {
    if (!enabled) return;
    paint();
  }, [enabled, open, expanded, placed, dragging, desktop, paint]);

  useEffect(() => {
    if (!enabled) return;
    const reclamp = () => paint();
    window.addEventListener("resize", reclamp);
    window.addEventListener("orientationchange", reclamp);
    window.visualViewport?.addEventListener("resize", reclamp);
    return () => {
      window.removeEventListener("resize", reclamp);
      window.removeEventListener("orientationchange", reclamp);
      window.visualViewport?.removeEventListener("resize", reclamp);
    };
  }, [enabled, paint]);

  const startDrag = (event: PointerEvent) => {
    const root = rootNow();
    if (!root) return;
    const start = rectPoint(root);
    posRef.current = start;
    dragRef.current = { pointer: { left: event.clientX, top: event.clientY }, start };
    setDragging(true);
    setPlaced(true);
    document.documentElement.classList.add("wc-float-dragging");
  };

  const moveDrag = (event: PointerEvent) => {
    const drag = dragRef.current;
    const root = rootNow();
    const panel = panelNow();
    if (!drag || !root) return;
    const next = clampPosition(
      {
        left: drag.start.left + (event.clientX - drag.pointer.left),
        top: drag.start.top + (event.clientY - drag.pointer.top),
      },
      rectSize(open && panel ? panel : root),
      viewportSize(),
    );
    posRef.current = next;
    applyPlacedPosition(root, next);
  };

  const endDrag = () => {
    dragRef.current = null;
    setDragging(false);
    document.documentElement.classList.remove("wc-float-dragging");
    if (posRef.current) {
      saveChatPosition(posRef.current);
      setPlaced(true);
    }
  };

  const headerDrag = useLongPressDrag({
    enabled: enabled && open,
    onActivate: startDrag,
    onMove: moveDrag,
    onEnd: endDrag,
  });

  const launcherDrag = useLongPressDrag({
    enabled: enabled && !open,
    ignoreSelector: "a, input, textarea",
    onActivate: startDrag,
    onMove: moveDrag,
    onEnd: endDrag,
  });

  const toggleExpanded = () => {
    if (!desktop) return;
    const next = !expandedRef.current;
    expandedRef.current = next;
    setExpanded(next);
    saveChatExpanded(next);
    if (next) {
      sizeRef.current = null;
      saveChatSize(null);
    }
  };

  const resetPosition = () => {
    posRef.current = null;
    setPlaced(false);
    saveChatPosition(null);
    const root = rootNow();
    if (root) applyPlacedPosition(root, null);
  };

  const resetChrome = () => {
    resetPosition();
    sizeRef.current = null;
    expandedRef.current = false;
    setExpanded(false);
    saveChatSize(null);
    saveChatExpanded(false);
    const panel = panelNow();
    if (panel) applyChatSize(panel, null, false);
  };

  const onResizePointerDown = (event: ReactPointerEvent<HTMLElement>) => {
    if (!enabled || !desktop || !open) return;
    event.preventDefault();
    event.stopPropagation();
    const panel = panelNow();
    const root = rootNow();
    if (!panel || !root) return;
    const start = rectSize(panel);
    const startPos = rectPoint(root);
    posRef.current = startPos;
    applyPlacedPosition(root, startPos);
    setPlaced(true);
    expandedRef.current = false;
    setExpanded(false);
    saveChatExpanded(false);
    const corner = event.currentTarget.dataset.corner === "sw" ? "sw" : "se";
    const pointer = { left: event.clientX, top: event.clientY };
    document.documentElement.classList.add("wc-float-dragging");
    event.currentTarget.setPointerCapture(event.pointerId);

    const onMove = (ev: PointerEvent) => {
      ev.preventDefault();
      const dx = ev.clientX - pointer.left;
      const dy = ev.clientY - pointer.top;
      const width = corner === "se" ? start.width + dx : start.width - dx;
      const nextSize = clampSize({ width, height: start.height + dy }, viewportSize());
      sizeRef.current = nextSize;
      applyChatSize(panel, nextSize, false);
      const nextPos =
        corner === "sw"
          ? clampPosition({ left: startPos.left + (start.width - nextSize.width), top: startPos.top }, nextSize, viewportSize())
          : clampPosition(startPos, nextSize, viewportSize());
      posRef.current = nextPos;
      applyPlacedPosition(root, nextPos);
    };
    const onUp = () => {
      window.removeEventListener("pointermove", onMove);
      window.removeEventListener("pointerup", onUp);
      window.removeEventListener("pointercancel", onUp);
      document.documentElement.classList.remove("wc-float-dragging");
      if (sizeRef.current) saveChatSize(sizeRef.current);
      if (posRef.current) saveChatPosition(posRef.current);
      paint();
    };
    window.addEventListener("pointermove", onMove, { passive: false });
    window.addEventListener("pointerup", onUp);
    window.addEventListener("pointercancel", onUp);
  };

  return {
    desktop: enabled && desktop,
    expanded: enabled && expanded,
    placed: enabled && placed,
    dragging: enabled && dragging,
    headerDrag,
    launcherDrag,
    toggleExpanded,
    resetPosition,
    resetChrome,
    onResizePointerDown,
  };
}
