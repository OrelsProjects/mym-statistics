/**
 * Rakefet and Agas (Mini Hotel) live availability and stay prices for the welcome chat.
 *
 * Source: the public Mini Hotel booking frame that the site's "הזמינו עכשיו" buttons open
 * (frame1.hotelpms.io, the Deep Tours / Rakefet portal). The frame itself, with no login, POSTs
 * {checkin, checkout, rooms:[{adults, children}]} to .../Availabilities and lists only the room types
 * in the response. This module sends exactly that anonymous search request and nothing else:
 * no login, no admin API, no hold and no booking.
 *
 * Only room types the frame returns are reported as free, with the frame's own total for the stay.
 * A unit missing from the response is not available for those dates (the frame shows
 * "אין חדרים זמינים" for it). Nothing is invented; on any error the caller falls back to the safe answer.
 */

const FRAME_HOTEL = "20C6E5743A6C0F557D420F76738BAF43/6373bb8a-5622-4976-87ff-a3717a322943";
const FRAME_API = "https://frame1.hotelpms.io/BookingFrameClient/api/Frame/" + FRAME_HOTEL + "/Availabilities";
export const MINI_HOTEL_FRAME = "https://frame1.hotelpms.io/BookingFrameClient/hotel/" + FRAME_HOTEL + "/book/rooms";

const TIMEOUT_MS = 10_000;
const CACHE_MS = 60_000;

/** Room types from the frame config (roomTypeId, code, Hebrew name, max guests). */
export const MINI_HOTEL_UNITS = [
  { id: 8, code: "STUDIO", label: "יחידה זוגית סטודיו רקפת", max: 4 },
  { id: 4, code: "GARDEN", label: "סוויטת גארדן רקפת", max: 6 },
  { id: 1, code: "AGAS", label: "יחידת אגס", max: 3 },
  { id: 7, code: "SEA_SUITE", label: "סוויטת משפחה רקפת", max: 10 },
] as const;

export type MiniHotelUnit = (typeof MINI_HOTEL_UNITS)[number];
export type MiniHotelRoom = { unit: MiniHotelUnit; total: number };
export type MiniHotelResult = { ok: true; free: MiniHotelRoom[] } | { ok: false };

type FetchLike = (url: string, init: { method: string; headers: Record<string, string>; body: string; signal?: AbortSignal; cache?: RequestCache }) => Promise<{ ok: boolean; status: number; json(): Promise<unknown> }>;

let fetchImpl: FetchLike = (url, init) => fetch(url, init);
const cache = new Map<string, { at: number; value: MiniHotelResult }>();

/** Tests only: replace the network call. */
export function setMiniHotelFetch(impl: FetchLike | null): void {
  fetchImpl = impl ?? ((url, init) => fetch(url, init));
  cache.clear();
}

type Rate = { standardRate?: { finalPrice?: unknown; currency?: unknown } | null };
type Room = { roomTypeId?: unknown; available?: unknown; currency?: unknown; rates?: Rate[] };

/** Parse the frame's Availabilities response; null when it is not a clean success. */
export function parseMiniHotel(json: unknown): MiniHotelRoom[] | null {
  const j = json as { isSuccess?: unknown; data?: { currency?: unknown; rooms?: unknown } } | null;
  if (!j || j.isSuccess !== true || !j.data || !Array.isArray(j.data.rooms)) return null;
  if (j.data.currency != null && j.data.currency !== "ILS") return null;
  const out: MiniHotelRoom[] = [];
  for (const room of j.data.rooms as Room[]) {
    const unit = MINI_HOTEL_UNITS.find(u => u.id === room.roomTypeId);
    if (!unit) continue;
    if (typeof room.available === "number" && room.available < 1) continue;
    const prices = (room.rates ?? [])
      .map(r => r.standardRate?.finalPrice)
      .filter((p): p is number => typeof p === "number" && Number.isFinite(p) && p > 0);
    if (!prices.length) continue;
    out.push({ unit, total: Math.min(...prices) });
  }
  return out;
}

export async function miniHotelAvailability(checkIn: string, checkOut: string, adults: number, children: number): Promise<MiniHotelResult> {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(checkIn) || !/^\d{4}-\d{2}-\d{2}$/.test(checkOut) || checkOut <= checkIn) return { ok: false };
  if (!Number.isInteger(adults) || adults < 1 || adults > 20 || !Number.isInteger(children) || children < 0 || children > 20) return { ok: false };
  const key = [checkIn, checkOut, adults, children].join("|");
  const hit = cache.get(key);
  if (hit && Date.now() - hit.at < CACHE_MS) return hit.value;
  let value: MiniHotelResult = { ok: false };
  try {
    const res = await fetchImpl(FRAME_API, {
      method: "POST",
      headers: { "Content-Type": "application/json", Accept: "application/json" },
      body: JSON.stringify({
        checkin: checkIn,
        checkout: checkOut,
        promoCode: "",
        currency: "ILS",
        rooms: [{ adults, children, babies: 0, roomTypeId: null, selected: true }],
        ratePlans: null,
      }),
      signal: AbortSignal.timeout(TIMEOUT_MS),
      cache: "no-store",
    });
    if (res.ok) {
      const free = parseMiniHotel(await res.json());
      if (free) value = { ok: true, free };
    }
  } catch {
    value = { ok: false };
  }
  if (value.ok) cache.set(key, { at: Date.now(), value });
  return value;
}

/** The frame opens on these dates (it reads checkin/checkout; guests are picked in the frame). */
export function miniHotelLink(checkIn: string, checkOut: string, unit?: MiniHotelUnit): string {
  const q = new URLSearchParams({ language: "he-IL" });
  if (unit) q.set("roomType", unit.code);
  q.set("checkin", checkIn);
  q.set("checkout", checkOut);
  return MINI_HOTEL_FRAME + "?" + q.toString();
}

const norm = (text: string) => text.replace(/[\u2066-\u2069]/g, "").toLowerCase().replace(/['"\x60׳״’‘”“]/g, "").replace(/\s+/g, " ").trim();

/** Which Rakefet/Agas unit a message names, if any. */
export function miniHotelUnitIn(text: string): MiniHotelUnit | null {
  const t = norm(text);
  if (/אגס/.test(t)) return MINI_HOTEL_UNITS[2];
  if (/משפחה|משפחתית|family/.test(t)) return MINI_HOTEL_UNITS[3];
  if (/גארדן|garden/.test(t) && !/סנטרל|central/.test(t)) return MINI_HOTEL_UNITS[1];
  if (/סטודיו|studio|זוגית/.test(t)) return MINI_HOTEL_UNITS[0];
  return null;
}
