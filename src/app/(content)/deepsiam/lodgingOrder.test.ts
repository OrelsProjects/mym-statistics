import assert from "node:assert/strict";
import test from "node:test";
import { isIsraeliMobile, lodgingOrderText, whatsappHref } from "./lodgingReference";

test("Israeli mobile accepts 05 numbers and a 972 prefix, and rejects landlines", () => {
  assert.equal(isIsraeliMobile("054-2444505"), true);
  assert.equal(isIsraeliMobile("+972 52 123 4567"), true);
  assert.equal(isIsraeliMobile("972501234567"), true);
  assert.equal(isIsraeliMobile("02-1234567"), false);
  assert.equal(isIsraeliMobile("054244"), false);
  assert.equal(isIsraeliMobile("0561234567"), false);
});

test("lodging WhatsApp text is a short Hebrew order for Itzik", () => {
  const text = lodgingOrderText({
    kind: "private",
    unitName: "סוויטת גארדן רקפת",
    checkIn: "2026-12-14",
    checkOut: "2026-12-16",
    nights: 2,
    name: "ישראל ישראלי",
    phone: "054-2444505",
  });
  assert.match(text, /^\*בקשת לינה חדשה – דיפ סיאם\*/);
  assert.match(text, /\*נכס:\* לינה באילת — לינה פרטית/);
  assert.match(text, /\*יחידה:\* סוויטת גארדן רקפת/);
  assert.match(text, /\*כניסה:\* יום שני, 14 בדצמבר 2026/);
  assert.match(text, /\*יציאה:\* יום רביעי, 16 בדצמבר 2026/);
  assert.match(text, /\*לילות:\* 2/);
  assert.match(text, /\*שם:\* ישראל ישראלי/);
  assert.match(text, /\*טלפון:\* 054-2444505/);
  assert.equal(text.includes("דוא"), false);
  assert.equal(whatsappHref(text).startsWith("https://wa.me/972542444505?text="), true);
});
