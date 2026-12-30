"use client";

import { useEffect, useState } from "react";
import { livoBookingPage } from "@/lib/livoProperties";

/** Livo's popup. The URL pattern and window.open arguments stay exact. */
export function openLivoBooking(property = "centralpark") {
  const w = 480, h = 820, l = Math.max(0, (screen.width - w) / 2), t = Math.max(0, (screen.height - h) / 2);
  window.open(livoBookingPage(property), "livo_booking", "width=" + w + ",height=" + h + ",left=" + l + ",top=" + t);
}

export function openCentralParkBooking() {
  openLivoBooking("centralpark");
}

export function LivoBookButton({ className, label = "הזמינו עכשיו", unitId, property = "centralpark" }: { className?: string; label?: string; unitId?: string; property?: string }) {
  return (
    <button type="button" className={className} data-testid="livo-book" data-unit={unitId} data-property={property} onClick={() => openLivoBooking(property)}>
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
      תודה! ההזמנה בליבו התקבלה
    </p>
  );
}
