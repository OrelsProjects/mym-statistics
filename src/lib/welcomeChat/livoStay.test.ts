import test from "node:test";
import assert from "node:assert/strict";
import { otherLodgingAnswer } from "./lodgingGuard";
import { setLivoFetch } from "./livoCentralPark";
import { namedLivoCodes, roomGuestLabel } from "./livoStay";
import { LIVO_PROPERTIES } from "@/lib/livoProperties";
import type { ChatTurn } from "./reply";

const u = (content: string): ChatTurn => ({ role: "user", content });
const NOW = new Date("2026-12-17T08:00:00Z");

function quoteBody(property: string, available: boolean, total: number) {
  return {
    checkIn: "2027-01-17",
    checkOut: "2027-01-19",
    nights: 2,
    available,
    roomTypes: [{
      key: property === "centralpark" ? "garden" : "__standard",
      label: property === "centralpark" ? "Garden" : "__standard",
      available,
      total,
      bookingUrl: `https://www.livostay.com/b/${property}?s=site1`,
    }],
  };
}

test("named Livo codes map site units and Livo names", () => {
  assert.deepEqual(namedLivoCodes("יש מקום בהתמרים 13?"), ["hatmarim-mountain-view"]);
  assert.deepEqual(namedLivoCodes("גולף רזידנס 5"), ["golfresidence-d5"]);
  assert.deepEqual(namedLivoCodes("גולף רזידנס 8"), ["golfresidence-b8"]);
  assert.deepEqual(namedLivoCodes("גולף רזידנס 3"), ["golfresidence"]);
  assert.deepEqual(namedLivoCodes("אבני החושן 38.3"), ["avnei-hachoshen-38-3"]);
  assert.equal(roomGuestLabel(LIVO_PROPERTIES.find(p => p.code === "shoham28")!, { key: "__standard", label: "__standard", available: true, total: 1 }), "הדירה כולה");
});

test("named apartment quote uses Livo total and bookingUrl, and labels __standard as the whole apartment", async () => {
  const prev = process.env.LIVO_RESELLER_KEY;
  process.env.LIVO_RESELLER_KEY = "test-key";
  setLivoFetch(async url => {
    const property = new URL(url).searchParams.get("property") || "";
    assert.equal(new URL(url).searchParams.has("key"), true);
    return { ok: true, status: 200, json: async () => quoteBody(property, property === "avnei-hachoshen-3", 1800) };
  });
  try {
    const reply = (await otherLodgingAnswer([u("יש מקום באבני החושן 3 מ 17/1/2027 עד 19/1/2027 לשני מבוגרים בלי ילדים?")], NOW))!;
    assert.match(reply, /אבני החושן 3, הדירה כולה: מחיר סופי לכל השהייה \u2066₪1,800\u2069/);
    assert.match(reply, /https:\/\/www\.livostay\.com\/b\/avnei-hachoshen-3\?s=site1/);
    assert.match(reply, /תרצו להזמין\?/);
    assert.doesNotMatch(reply, /test-key|lvr_/);
  } finally {
    setLivoFetch(null);
    if (prev == null) delete process.env.LIVO_RESELLER_KEY;
    else process.env.LIVO_RESELLER_KEY = prev;
  }
});

test("unavailable named apartment offers another free Livo property", async () => {
  const prev = process.env.LIVO_RESELLER_KEY;
  process.env.LIVO_RESELLER_KEY = "test-key";
  setLivoFetch(async url => {
    const parsed = new URL(url);
    const property = parsed.searchParams.get("property") || "";
    if (parsed.pathname.endsWith("/availability")) {
      return { ok: true, status: 200, json: async () => ({ calendar: [] }) };
    }
    const free = property === "shoham28";
    return { ok: true, status: 200, json: async () => quoteBody(property, free, 1500) };
  });
  try {
    const reply = (await otherLodgingAnswer([u("יש מקום בהתמרים 13 מ 17/1/2027 עד 19/1/2027 לשני מבוגרים בלי ילדים?")], NOW))!;
    assert.match(reply, /אין דירה פנויה בתאריכים האלה/);
    assert.match(reply, /שוהם 28, הדירה כולה: מחיר סופי לכל השהייה \u2066₪1,500\u2069/);
  } finally {
    setLivoFetch(null);
    if (prev == null) delete process.env.LIVO_RESELLER_KEY;
    else process.env.LIVO_RESELLER_KEY = prev;
  }
});

test("golfresidence available reply includes the host-approval note", async () => {
  const prev = process.env.LIVO_RESELLER_KEY;
  process.env.LIVO_RESELLER_KEY = "test-key";
  setLivoFetch(async url => {
    const property = new URL(url).searchParams.get("property") || "";
    return { ok: true, status: 200, json: async () => quoteBody(property, true, 2100) };
  });
  try {
    const reply = (await otherLodgingAnswer([u("יש מקום בגולף רזידנס 3 מ 17/1/2027 עד 19/1/2027 לשני מבוגרים בלי ילדים?")], NOW))!;
    assert.match(reply, /גולף רזידנס 3, הדירה כולה/);
    assert.match(reply, /אישור המארח/);
    assert.match(reply, /עד 24 שעות/);
  } finally {
    setLivoFetch(null);
    if (prev == null) delete process.env.LIVO_RESELLER_KEY;
    else process.env.LIVO_RESELLER_KEY = prev;
  }
});
