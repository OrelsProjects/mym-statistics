"use client";

import { useEffect, useState } from "react";

/** Livo's popup. The URL and window.open arguments are theirs and must stay exact. */
export function openCentralParkBooking() {
  const w = 480, h = 820, l = Math.max(0, (screen.width - w) / 2), t = Math.max(0, (screen.height - h) / 2);
  window.open("https://www.livostay.com/b/centralpark?s=site1", "livo_booking", "width=" + w + ",height=" + h + ",left=" + l + ",top=" + t);
}

export function LivoBookButton({ className, label = "הזמינו עכשיו", unitId }: { className?: string; label?: string; unitId?: string }) {
  return (
    <button type="button" className={className} data-testid="livo-book" data-unit={unitId} onClick={openCentralParkBooking}>
      {label}
    </button>
  );
}

/** Paid confirmation from the Livo popup. Mounted once on /lodging. */
export function LivoPaidNotice() {
  const [paid, setPaid] = useState(false);
  useEffect(() => {
    const onMessage = (e: MessageEvent) => {
      if (e.origin === "https://www.livostay.com" && e.data && e.data.type === "livo:booking" && e.data.status === "paid") {
        setPaid(true);
      }
    };
    window.addEventListener("message", onMessage);
    return () => window.removeEventListener("message", onMessage);
  }, []);
  if (!paid) return null;
  return (
    <p className="livo-thanks" role="status" data-testid="livo-thanks">
      תודה! ההזמנה בסנטרל פארק רזידנס התקבלה
    </p>
  );
}
