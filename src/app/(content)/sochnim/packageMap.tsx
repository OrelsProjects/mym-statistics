"use client";

import { useEffect, useRef } from "react";
import "leaflet/dist/leaflet.css";
import { PLACE_BY_ID } from "./places";
import type { PackageItem } from "./packageData";

/** Loaded lazily (next/dynamic) only when the visitor opens the map. Free OpenStreetMap tiles via Leaflet. */
export default function PackageMap({ items }: { items: PackageItem[] }) {
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    let map: import("leaflet").Map | null = null;
    let dead = false;
    (async () => {
      const L = (await import("leaflet")).default;
      if (dead || !ref.current) return;
      map = L.map(ref.current, { scrollWheelZoom: false, attributionControl: true });
      L.tileLayer("https://tile.openstreetmap.org/{z}/{x}/{y}.png", {
        maxZoom: 18,
        attribution: '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>',
      }).addTo(map);
      const byPlace = new Map<string, PackageItem[]>();
      items.forEach(i => {
        if (!i.place || !PLACE_BY_ID[i.place]) return;
        byPlace.set(i.place, [...(byPlace.get(i.place) ?? []), i]);
      });
      const pts: [number, number][] = [];
      let n = 0;
      Array.from(byPlace.entries()).forEach(([id, list]) => {
        const pl = PLACE_BY_ID[id];
        pts.push([pl.lat, pl.lng]);
        const esc = (t: string) => t.replace(/[&<>"]/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[c] as string);
        const html = `<div dir="rtl" style="font-family:inherit;text-align:right"><b>${esc(pl.label)}</b><br>${list.map(i => esc(i.name)).join("<br>")}</div>`;
        if (pl.area) L.circle([pl.lat, pl.lng], { radius: 9000, color: "#F95C19", weight: 1, fillOpacity: 0.08 }).addTo(map!);
        const label = list.length > 1 ? `${++n}<small>×${list.length}</small>` : `${++n}`;
        L.marker([pl.lat, pl.lng], {
          icon: L.divIcon({
            className: "",
            html: `<div style="display:flex;align-items:center;justify-content:center;gap:1px;min-width:28px;height:28px;padding:0 6px;border-radius:9999px;background:linear-gradient(135deg,#FF8A00,#FF2D55);color:#fff;font-weight:900;font-size:13px;border:2px solid #fff;box-shadow:0 2px 8px rgba(0,0,0,.35)">${label}</div>`,
            iconSize: [28, 28],
            iconAnchor: [14, 14],
          }),
        })
          .bindPopup(html)
          .addTo(map!);
      });
      if (pts.length > 1) map.fitBounds(L.latLngBounds(pts), { padding: [28, 28], maxZoom: 12 });
      else map.setView(pts[0] ?? [29.56, 34.95], pts.length ? 12 : 10);
    })();
    return () => {
      dead = true;
      map?.remove();
    };
  }, [items]);
  return <div ref={ref} dir="ltr" data-testid="package-map" className="h-72 w-full overflow-hidden rounded-2xl ring-1 ring-[#E2E8F0]" style={{ zIndex: 0 }} />;
}
