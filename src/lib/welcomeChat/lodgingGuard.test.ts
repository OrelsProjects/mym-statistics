import test from "node:test";
import assert from "node:assert/strict";
import { aiLodgingClaimUnsafe, lodgingScope, safeOtherLodgingAnswer, otherLodgingAnswer } from "./lodgingGuard";
import type { ChatTurn } from "./reply";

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
});

test("safe Rakefet answer never claims availability or totals", () => {
  const text = safeOtherLodgingAnswer("rakefet", { checkIn: "2026-12-21", checkOut: "2026-12-24", adults: 2, children: null });
  assert.match(text, /אין לי בצ'אט חיבור לזמינות/);
  assert.doesNotMatch(text, /מחיר סופי|תשלום ראשוני|משלמים עכשיו|איזו יחידה תרצו/);
  assert.match(text, /roomType=SEA_SUITE/);
});

test("Rakefet availability question gets the safe answer", async () => {
  const reply = await otherLodgingAnswer([u("יש מקום ברקפת מ 21/12 עד 24/12 לשני מבוגרים?")], new Date("2026-12-17T08:00:00Z"));
  assert.ok(reply && reply.includes("אין לי בצ'אט חיבור לזמינות"));
});

test("retreat question is left alone", async () => {
  const reply = await otherLodgingAnswer([u("מה כולל ריטריט צלילה חופשית?")], new Date("2026-12-17T08:00:00Z"));
  assert.equal(reply, null);
});
