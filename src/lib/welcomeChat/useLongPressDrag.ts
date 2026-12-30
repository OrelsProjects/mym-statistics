"use client";

import { useEffect, useRef, type PointerEvent as ReactPointerEvent } from "react";
import { LONG_PRESS_MS, MOVE_CANCEL_PX } from "./floatChrome";

type DragHandlers = {
  enabled: boolean;
  ignoreSelector?: string;
  onActivate: (event: PointerEvent) => void;
  onMove: (event: PointerEvent) => void;
  onEnd: (event: PointerEvent, dragged: boolean) => void;
};

/**
 * Long-press (mouse or finger) then drag. A short tap is left alone so click/open still works.
 * Movement before the press timer fires cancels the drag, so page scroll and message scroll stay intact.
 */
export function useLongPressDrag({ enabled, ignoreSelector = "button, a, input, textarea", onActivate, onMove, onEnd }: DragHandlers) {
  const suppressClick = useRef(false);
  const state = useRef({
    pointerId: -1,
    startX: 0,
    startY: 0,
    timer: 0,
    active: false,
    target: null as HTMLElement | null,
  });
  const callbacks = useRef({ onActivate, onMove, onEnd, enabled, ignoreSelector });
  callbacks.current = { onActivate, onMove, onEnd, enabled, ignoreSelector };

  useEffect(() => {
    const clearTimer = () => {
      if (state.current.timer) {
        window.clearTimeout(state.current.timer);
        state.current.timer = 0;
      }
    };

    const stopDrag = (event: PointerEvent, dragged: boolean) => {
      const current = state.current;
      clearTimer();
      if (current.target && current.pointerId >= 0) {
        try {
          current.target.releasePointerCapture(current.pointerId);
        } catch {
          /* already released */
        }
      }
      if (current.active) callbacks.current.onEnd(event, dragged);
      current.active = false;
      current.pointerId = -1;
      current.target = null;
    };

    const onPointerMove = (event: PointerEvent) => {
      const current = state.current;
      if (event.pointerId !== current.pointerId) return;
      const dx = event.clientX - current.startX;
      const dy = event.clientY - current.startY;
      if (!current.active) {
        if (Math.hypot(dx, dy) > MOVE_CANCEL_PX) {
          clearTimer();
          current.pointerId = -1;
          current.target = null;
        }
        return;
      }
      event.preventDefault();
      callbacks.current.onMove(event);
    };

    const onPointerUp = (event: PointerEvent) => {
      if (event.pointerId !== state.current.pointerId) return;
      const dragged = state.current.active;
      if (dragged) {
        suppressClick.current = true;
        event.preventDefault();
      }
      stopDrag(event, dragged);
    };

    window.addEventListener("pointermove", onPointerMove, { passive: false });
    window.addEventListener("pointerup", onPointerUp);
    window.addEventListener("pointercancel", onPointerUp);
    return () => {
      clearTimer();
      window.removeEventListener("pointermove", onPointerMove);
      window.removeEventListener("pointerup", onPointerUp);
      window.removeEventListener("pointercancel", onPointerUp);
    };
  }, []);

  const onPointerDown = (event: ReactPointerEvent<HTMLElement>) => {
    if (!callbacks.current.enabled) return;
    if (event.button !== 0 && event.pointerType === "mouse") return;
    const target = event.target as HTMLElement | null;
    if (target?.closest(callbacks.current.ignoreSelector) && target.closest(callbacks.current.ignoreSelector) !== event.currentTarget) {
      return;
    }
    suppressClick.current = false;
    const current = state.current;
    current.pointerId = event.pointerId;
    current.startX = event.clientX;
    current.startY = event.clientY;
    current.active = false;
    current.target = event.currentTarget;
    if (current.timer) window.clearTimeout(current.timer);
    current.timer = window.setTimeout(() => {
      current.timer = 0;
      if (current.pointerId < 0 || !current.target) return;
      current.active = true;
      try {
        current.target.setPointerCapture(current.pointerId);
      } catch {
        /* capture unsupported */
      }
      callbacks.current.onActivate(
        new PointerEvent("pointerdown", { clientX: current.startX, clientY: current.startY, pointerId: current.pointerId }),
      );
    }, LONG_PRESS_MS);
  };

  const consumeClick = () => {
    if (!suppressClick.current) return false;
    suppressClick.current = false;
    return true;
  };

  return { onPointerDown, consumeClick };
}
