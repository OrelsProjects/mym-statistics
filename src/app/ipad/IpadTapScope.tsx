"use client";

import { useEffect } from "react";

/** Marks the document so portaled UI (agent-code prompt) can use the iPad tap sizes, without affecting /c or /sochnim. */
export default function IpadTapScope() {
  useEffect(() => {
    const el = document.documentElement;
    el.classList.add("ipad-presentation");
    return () => el.classList.remove("ipad-presentation");
  }, []);
  return null;
}
