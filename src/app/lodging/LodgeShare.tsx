"use client";

import { useEffect, useState } from "react";

/** Circular share control for the lodging site. System share, then copy. */
export function LodgeShare({ url, title }: { url: string; title: string }) {
  const [toast, setToast] = useState(false);

  useEffect(() => {
    if (!toast) return;
    const t = window.setTimeout(() => setToast(false), 2200);
    return () => window.clearTimeout(t);
  }, [toast]);

  const onClick = async () => {
    if (typeof navigator.share === "function") {
      try {
        await navigator.share({ title, text: title, url });
        return;
      } catch (err) {
        if (err instanceof DOMException && err.name === "AbortError") return;
      }
    }
    try {
      await navigator.clipboard.writeText(url);
      setToast(true);
    } catch {
      setToast(false);
    }
  };

  return (
    <>
      <button className="lodge-share" type="button" aria-label={`שיתוף ${title}`} onClick={onClick}>
        <svg width="26" height="26" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
          <circle cx="18" cy="5" r="3" />
          <circle cx="6" cy="12" r="3" />
          <circle cx="18" cy="19" r="3" />
          <path d="M8.6 10.5l6.8-4M8.6 13.5l6.8 4" />
        </svg>
      </button>
      {toast ? <div className="lodge-toast" role="status">הקישור הועתק</div> : null}
    </>
  );
}
