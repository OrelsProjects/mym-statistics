"use client";

import React, { useRef } from "react";

export interface LongPressDivProps
  extends React.HTMLAttributes<HTMLDivElement> {
  onLongPress?: () => void;
}

const LONG_PRESS_MS = 500;

export default function LongPressDiv({
  onLongPress,
  onClick,
  onDoubleClick,
  ...props
}: LongPressDivProps) {
  const timer = useRef<number | undefined>(undefined);
  const longPressed = useRef(false);

  const clearTimer = () => {
    if (timer.current !== undefined) {
      window.clearTimeout(timer.current);
      timer.current = undefined;
    }
  };

  const handlePointerDown = (event: React.PointerEvent<HTMLDivElement>) => {
    if (event.button !== 0) return;
    longPressed.current = false;
    clearTimer();
    event.currentTarget.setPointerCapture?.(event.pointerId);
    timer.current = window.setTimeout(() => {
      longPressed.current = true;
      onLongPress?.();
    }, LONG_PRESS_MS);
  };

  const handlePointerUp = () => {
    clearTimer();
  };

  const handlePointerCancel = () => {
    clearTimer();
  };

  const handleClick = (event: React.MouseEvent<HTMLDivElement>) => {
    if (longPressed.current) {
      event.preventDefault();
      event.stopPropagation();
      longPressed.current = false;
      return;
    }
    onClick?.(event);
  };

  const handleContextMenu = (event: React.MouseEvent<HTMLDivElement>) => {
    if (onLongPress) {
      event.preventDefault();
    }
  };

  return (
    <div
      {...props}
      onPointerDown={handlePointerDown}
      onPointerUp={handlePointerUp}
      onPointerCancel={handlePointerCancel}
      onClick={handleClick}
      onContextMenu={handleContextMenu}
    >
      {props.children}
    </div>
  );
}
