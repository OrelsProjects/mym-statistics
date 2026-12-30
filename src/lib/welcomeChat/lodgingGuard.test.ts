import test from "node:test";
import assert from "node:assert/strict";
import { aiLodgingClaimUnsafe, lodgingScope, safeOtherLodgingAnswer, otherLodgingAnswer } from "./lodgingGuard";
import type { ChatTurn } from "./reply";
import { parseLodgingWeek, takenBeds, parseStorePrice } from "./diverLodging";
import { setMiniHotelFetch, parseMiniHotel, miniHotelLink, MINI_HOTEL_UNITS } from "./miniHotel";
import { findDates } from "./livoCentralPark";

const u = (content: string): ChatTurn => ({ role: "user", content });
const a = (content: string): ChatTurn => ({ role: "assistant", content });

const SCREENSHOT_REPLY = [
  "בתאריכים 21.12.2026 עד 24.12.2026 (3 לילות) ל-2 מבוגרים:",
  "**יחידת סטודיו רקפת:** מתאימה עד 4 אורחים. מחיר סופי לכל השהייה: 1,050 ₪. תשלום ראשוני: 315 ₪.",
  "**סוויטת גארדן רקפת:** מתאימה עד 6 אורחים. מחיר סופי לכל השהייה: 1,521 ₪. תשלום ראשוני: 456 ₪.",
  "**סוויטת משפחה רקפת:** מתאימה עד 10 אורחים. מחיר סופי לכל השהייה: 2,200 ₪. תשלום ראשוני: 660 ₪.",
  "איזו יחידה תרצו להזמין?",
].join("\n");

test("AI reply from the screenshot is unsafe", () => {
  assert.equal(aiLodgingClaimUnsafe(SCREENSHOT_REPLY, [u("יש לינה פנויה?"), a("..."), u("בתאריכים 21.12.2026 עד 24.12.2026 (3 לילות) ל-2 מבוגרים:")]), true);
});

test("AI saying yes there is room in Rakefet is unsafe", () => {
  assert.equal(aiLodgingClaimUnsafe("כן, יש מקום.", [u("יש מקום ברקפת מ 21/12 עד 24/12 לשני מבוגרים?")]), true);
  assert.equal(
    aiLodgingClaimUnsafe("יש מקום פנוי ללינה בתאריכים שביקשת. יש לנו את סוויטת גארדן רקפת.", [u("איזה לינה פנויה בתאריכים 21/12 עד 24/12 לשני מבוגרים?")]),
    true,
  );
});

test("normal answers are not flagged", () => {
  assert.equal(aiLodgingClaimUnsafe("יש מקומות לצלילת היכרות מחר, בשעה 10:45.", [u("יש מקום לצלילת היכרות מחר?")]), false);
  assert.equal(aiLodgingClaimUnsafe("בעמוד הלינה באתר יש סוויטות לזוגות ולמשפחות.", [u("איזה אפשרויות לינה יש?")]), false);
  assert.equal(aiLodgingClaimUnsafe("ריטריט צלילה חופשית כולל לינה בווילת רקפת.", [u("מה כולל ריטריט צלילה חופשית?")]), false);
});

test("scope detection", () => {
  assert.equal(lodgingScope("יש מקום ברקפת?"), "rakefet");
  assert.equal(lodgingScope("וברקפת?"), "rakefet");
  assert.equal(lodgingScope("יש מקום בלינת צוללים?"), "divers");
  assert.equal(lodgingScope("איזה לינה פנויה?"), "generic");
  assert.equal(lodgingScope("יש זמינות בסנטרל פארק?"), null);
  assert.equal(lodgingScope("יש מקום בפרדייז?"), null);
  assert.equal(lodgingScope("יש מקום בהתמרים?"), "other");
  assert.equal(lodgingScope("יש מקום בשוהם 28?"), "other");
});

test("safe Rakefet answer never claims availability or totals", () => {
  const text = safeOtherLodgingAnswer("rakefet", { checkIn: "2026-12-21", checkOut: "2026-12-24", adults: 2, children: null });
  assert.match(text, /אין לי בצ'אט חיבור לזמינות/);
  assert.doesNotMatch(text, /מחיר סופי|תשלום ראשוני|משלמים עכשיו|איזו יחידה תרצו/);
  assert.match(text, /roomType=SEA_SUITE/);
});


test("retreat question is left alone", async () => {
  const reply = await otherLodgingAnswer([u("מה כולל ריטריט צלילה חופשית?")], new Date("2026-12-17T08:00:00Z"));
  assert.equal(reply, null);
});

// ---------- Rakefet / Agas live (Mini Hotel public booking frame), network stubbed ----------


const rate = (finalPrice: number) => ({ rateId: 1, rateCode: "*ALL", standardRate: { currency: "ILS", basePrice: finalPrice, finalPrice }, nonRefundableRate: null });
/** Shape of the frame's real response for 21-24.12.2026, 2 adults: studio and garden only (family suite and Agas busy). */
const FRAME_21_24 = {
  isSuccess: true,
  error: null,
  data: { currency: "ILS", rooms: [
    { roomTypeId: 8, roomTypeCode: "STUDIO", available: 1, rates: [rate(1050)] },
    { roomTypeId: 4, roomTypeCode: "GARDEN", available: 1, rates: [rate(1500)] },
  ] },
};
const bodies: unknown[] = [];
function stub(json: unknown, ok = true) {
  setMiniHotelFetch(async (_url, init) => {
    bodies.push(JSON.parse(init.body));
    return { ok, status: ok ? 200 : 500, json: async () => json };
  });
}
const NOW = new Date("2026-12-17T08:00:00Z");

test("frame response parsing keeps only returned Rakefet/Agas units and their totals", () => {
  const rooms = parseMiniHotel(FRAME_21_24)!;
  assert.deepEqual(rooms.map(r => [r.unit.code, r.total]), [["STUDIO", 1050], ["GARDEN", 1500]]);
  assert.equal(parseMiniHotel({ isSuccess: false, data: null }), null);
  assert.equal(parseMiniHotel({ isSuccess: true, data: { currency: "USD", rooms: [] } }), null);
});

test("Rakefet family suite question 21-24/12: live answer says it is not free, lists the frame totals", async () => {
  stub(FRAME_21_24);
  bodies.length = 0;
  const reply = (await otherLodgingAnswer([u("יש מקום בסוויטת משפחה רקפת מ 21/12 עד 24/12 לשני מבוגרים?")], NOW))!;
  assert.match(reply, /סוויטת משפחה רקפת לא פנויה בתאריכים האלה/);
  assert.match(reply, /יחידה זוגית סטודיו רקפת: פנויה, מחיר לכל השהייה \u2066₪1,050\u2069/);
  assert.match(reply, /סוויטת גארדן רקפת: פנויה, מחיר לכל השהייה \u2066₪1,500\u2069/);
  assert.match(reply, /לא פנויות בתאריכים האלה: יחידת אגס/);
  assert.doesNotMatch(reply, /משפחה רקפת: פנויה|2,200|תשלום ראשוני|משלמים עכשיו/);
  assert.match(reply, /checkin=2026-12-21&checkout=2026-12-24/);
  assert.deepEqual(bodies[0], { checkin: "2026-12-21", checkout: "2026-12-24", promoCode: "", currency: "ILS", rooms: [{ adults: 2, children: 0, babies: 0, roomTypeId: null, selected: true }], ratePlans: null });
});

test("Rakefet with no free unit says so", async () => {
  stub({ isSuccess: true, data: { currency: "ILS", rooms: [] } });
  const reply = (await otherLodgingAnswer([u("יש מקום ברקפת 24/12 עד 26/12 לשני מבוגרים?")], NOW))!;
  assert.match(reply, /אין יחידה פנויה ברקפת ובאגס בתאריכים האלה/);
  assert.doesNotMatch(reply, /₪/);
});

test("Rakefet frame error falls back to the safe answer", async () => {
  stub(null, false);
  const reply = (await otherLodgingAnswer([u("יש מקום ברקפת מ 21/12 עד 24/12 לשני מבוגרים?")], NOW))!;
  assert.match(reply, /אין לי בצ'אט חיבור לזמינות/);
  assert.doesNotMatch(reply, /₪/);
});

test("Rakefet without guests asks for the missing details, then answers from the frame", async () => {
  stub(FRAME_21_24);
  const ask = (await otherLodgingAnswer([u("יש מקום ברקפת 21/12 עד 24/12?")], NOW))!;
  assert.match(ask, /כדי לבדוק זמינות ומחיר ברקפת ובאגס אשמח לדעת מספר מבוגרים/);
  const reply = (await otherLodgingAnswer([u("יש מקום ברקפת 21/12 עד 24/12?"), a(ask), u("2 מבוגרים")], NOW))!;
  assert.match(reply, /סטודיו רקפת: פנויה/);
});

test("generic dated lodging question includes the Rakefet/Agas live part", async () => {
  stub(FRAME_21_24);
  const reply = (await otherLodgingAnswer([u("איזה לינה פנויה 21/12 עד 24/12 לשני מבוגרים בלי ילדים?")], NOW))!;
  assert.match(reply, /בדקתי זמינות ומחיר בזמן אמת בדירות ליבו, ביחידות רקפת ואגס ובלינת הצוללים/);
  assert.match(reply, /סוויטת גארדן רקפת: פנויה, מחיר לכל השהייה \u2066₪1,500\u2069/);
  assert.match(reply, /בלינת הצוללים לא הצלחתי לבדוק כרגע/);
  assert.match(reply, /תרצו להזמין\?/);
  setMiniHotelFetch(null);
});

test("diver lodging falls back to the safe answer when the CMS calendar is not available", async () => {
  const reply = (await otherLodgingAnswer([u("יש מקום בלינת צוללים 21/12 עד 24/12 לשני מבוגרים?")], NOW))!;
  assert.match(reply, /אין לי בצ'אט חיבור לזמינות/);
});

test("booking link opens the frame on the dates and the unit", () => {
  assert.equal(
    miniHotelLink("2026-12-21", "2026-12-24", MINI_HOTEL_UNITS[3]),
    "https://frame1.hotelpms.io/BookingFrameClient/hotel/20C6E5743A6C0F557D420F76738BAF43/6373bb8a-5622-4976-87ff-a3717a322943/book/rooms?language=he-IL&roomType=SEA_SUITE&checkin=2026-12-21&checkout=2026-12-24",
  );
});

// ---------- diver lodging (CMS lodging calendar), parser only ----------

const bedRow = (room: number, bed: number, top: number) => '<div style="position:absolute; height:30px; top:' + top + 'px;" class="TimelineInnerSeparator bedPlaceholder" data-bed="' + bed + '" data-room="' + room + '" data-asset="Category_15"></div>';
const bar = (left: number, width: number, top: number) => '<div class="TimelineEventElement TEEGenderMALE  " data-event="x" style="position:absolute; width:' + width + '%; left:' + left + '%; top:' + top + 'px;"><div class="TimelineEventElementInner"></div></div>';
const WEEK_DATES = '<div class="catDatesTimelineHeader">' + ["20/12", "21/12", "22/12", "23/12", "24/12", "25/12", "26/12"].map(d => '<span class="TLHDay ">יום ' + d + '</span>').join("") + "</div>";

test("lodging calendar week: bars map to beds and nights (right-to-left days)", () => {
  const body = '<div>' + bedRow(1, 1, 0) + bedRow(1, 2, 30) + bar(14.2858, 85.7142, 0) + '</div><div>' + bedRow(2, 1, 0) + bar(85.7143, 14.2857, 0) + "</div>" +
    '<div><div class="bedPlaceholder" data-bed="1" data-room="1" data-asset="Category_19"></div>' + bar(0, 100, 0) + "</div>";
  const week = parseLodgingWeek({ NewTimelineModeClass: "mode_WEEK", TimelineDates: WEEK_DATES, TimelineBody: body }, "2026-12-20")!;
  assert.deepEqual(week.beds, ["1:1", "1:2", "2:1"]);
  // room 1 bed 1: days 20..25 taken (bar from the right edge to the start of 26); room 2 bed 1: only the 20th (one full day)
  assert.deepEqual(Array.from(takenBeds(week, 1)).sort(), ["1:1"]);
  assert.deepEqual(Array.from(takenBeds(week, 0)).sort(), ["1:1", "2:1"]);
  assert.deepEqual(Array.from(takenBeds(week, 6)), []);
  assert.equal(parseLodgingWeek({ NewTimelineModeClass: "mode_WEEK", TimelineDates: WEEK_DATES, TimelineBody: body }, "2026-12-13"), null);
  assert.equal(parseLodgingWeek({ NewTimelineModeClass: "mode_DAY", TimelineDates: WEEK_DATES, TimelineBody: body }, "2026-12-20"), null);
});

test("storefront price block parsing", () => {
  const html = '<div class="aPPricing"><span class="aP-new-price">*<span class="_price_wrapper">₪149.00</span></span> <span class="aP-old-price"><span class="_price_wrapper">₪196.00</span></span><div class="clear_both"></div></div>';
  assert.deepEqual(parseStorePrice(html), { price: 149, listPrice: 196 });
});

test("diver lodging without dates asks for them", async () => {
  const reply = (await otherLodgingAnswer([u("יש מקום בלינת צוללים?")], NOW))!;
  assert.match(reply, /כדי לבדוק מקום בלינת הצוללים אשמח לדעת תאריך כניסה, תאריך יציאה, מספר אורחים/);
});

test("dates written as ranges with a leading מ- and full d.m-d.m forms", () => {
  const iso = (q: string) => findDates(q, "2026-12-17").map(d => d.iso);
  assert.deepEqual(iso("יש מקום בלינת הצוללים מ-21.12.2026 עד 24.12.2026 ל-2 אורחים?"), ["2026-12-21", "2026-12-24"]);
  assert.deepEqual(iso("מה-21/12 עד ה-24/12"), ["2026-12-21", "2026-12-24"]);
  assert.deepEqual(iso("21.12-24.12"), ["2026-12-21", "2026-12-24"]);
  assert.deepEqual(iso("28/12 עד 2/1"), ["2026-12-28", "2027-01-02"]);
  assert.deepEqual(iso("28.12.26-2.1.27"), ["2026-12-28", "2027-01-02"]);
  assert.deepEqual(iso("20-23/12"), ["2026-12-20", "2026-12-23"]);
});

test("diver lodging counts 'אורחים' as the head count and only asks what is missing", async () => {
  const reply = await otherLodgingAnswer([u("יש מקום בלינת הצוללים ל-2 אורחים?")], new Date("2026-12-17T10:00:00Z"));
  assert.ok(reply && reply.includes("כדי לבדוק מקום בלינת הצוללים"));
  assert.ok(!reply!.includes("מספר אורחים"));
});
