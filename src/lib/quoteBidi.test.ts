import assert from "node:assert/strict";
import test from "node:test";
import { LRI, PDI, isolateLtr, splitBidi } from "./quoteBidi";

test("email, url, phone and quote number are LTR tokens", () => {
  const header = splitBidi("דיפ סיאם · דיפ דזרט · www.0542444505.com");
  assert.deepEqual(header.map(p => p.ltr), [false, true]);
  assert.equal(header[1].text, "www.0542444505.com");

  const email = splitBidi("אימייל: iritmaoz@ortaltour.co.il");
  assert.equal(email.find(p => p.ltr)?.text, "iritmaoz@ortaltour.co.il");

  const num = splitBidi("מס׳ הצעה 261209-1147 · תאריך 09.12.2026");
  assert.deepEqual(
    num.filter(p => p.ltr).map(p => p.text),
    ["261209-1147", "09.12.2026"],
  );

  const phone = splitBidi("טלפון: 054-2444505");
  assert.equal(phone.find(p => p.ltr)?.text, "054-2444505");
});

test("plain text wraps LTR tokens in isolates and does not reverse them", () => {
  const s = isolateLtr("לכבוד: iritmaoz@ortaltour.co.il");
  assert.ok(s.includes(`${LRI}iritmaoz@ortaltour.co.il${PDI}`));
  assert.ok(!s.includes("il.co.ortaltour@iritmaoz"));
});
