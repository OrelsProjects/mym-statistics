import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { buildSitemap } from "@/lib/publicSitemap";
import {
  catalogAttractions,
  companyDailyAttractions,
  otherCatalogAttractions,
  thirdPartyAttractions,
} from "@/lib/cancellationPolicy";
import { CANCELLATION_MESSAGE_BODY, CANCELLATION_MESSAGE_ICON, CANCELLATION_MESSAGE_SHORT_TITLE } from "@/lib/cancellationMessage";

const page = readFileSync("src/app/cancellation-policy/page.tsx", "utf8");

test("cancellation policy page keeps the approved Hebrew wording and a tel link", () => {
  const phrases = [
    "תנאי ביטול",
    "054-2444505",
    "איציק זילברמן",
    "חוף אלמוג, סמטת טורקיז 2, אילת",
    "i0542444505@gmail.com",
    "deepsiam.co.il",
    "יום שישי אחרי 14:00",
    "יחידות שהוזמנו דרך ליבו מבטלים דרך ליבו.",
    "14 ימים",
    "4 חודשים",
    "5%",
    "100 ₪",
    "מעל 48 שעות לפני הפעילות",
    "בין 24 ל-48 שעות לפני הפעילות",
    "פחות מ-24 שעות לפני הפעילות או אי-הגעה",
    "200 ₪ דמי רישום וטיפול",
    "בין 3 ל-7 ימים לפני פתיחת הקורס",
    "פחות מ-72 שעות לפני הפתיחה או אי-הגעה",
    "בתוך 12 חודשים",
    "אטרקציות באילת",
    "מעל 21 ימים לפני הפעילות",
    "בין 14 ל-21 ימים לפני הפעילות",
    "בין 7 ל-14 ימים לפני הפעילות",
    "25%",
    "שוטף + 15",
    "6 חודשים",
    "לינה – רקפת ואגס (סטודיו רקפת, סוויטת גארדן, סוויטת משפחה, יחידת אגס)",
    "ביטול עד שבוע לפני ההגעה – ללא חיוב.",
    "בחגים ובעונות שיא: עד 10 ימים לפני ההגעה – ללא חיוב.",
    "ביטול עד שלושה ימים לפני ההגעה – חיוב 50% מעלות השהייה.",
    "ביטול בשלושת הימים שלפני ההגעה – חיוב מלא.",
    "התנאים חלים בכל מקרה, גם בבידוד או מחלה.",
    "לינה דרך ליבו",
    "סנטרל פארק: ביטול חינם עד 7 ימים לפני הצ'ק-אין, אחר כך החזר של 50%.",
    "הדירות הפרטיות (גולף רזידנס, אבני החושן, התמרים, שוהם 28, ים סוף): ביטול חינם עד 5 ימים לפני הצ'ק-אין, אחר כך ללא החזר.",
    "אי הגעה ללא הודעה – ללא החזר.",
    "את הביטול עושים דרך ליבו בלבד.",
    "בתוך 14 ימים מיום קבלת הודעת הביטול",
    "ח.פ. 515267763",
  ];
  for (const phrase of phrases) assert.match(page, new RegExp(phrase.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")), phrase);
  assert.doesNotMatch(page, /עד יום לפני הפעילות/);
  assert.doesNotMatch(page, /מאוחדת/);
  assert.doesNotMatch(page, /סדנת צילום/);
  assert.match(page, /PHONE_HREF/);
  assert.match(page, /title: \{ absolute: CANCELLATION_TITLE \}/);
  assert.match(page, /CANCELLATION_TITLE = "תנאי ביטול"/);
  assert.doesNotMatch(page, /export const CANCELLATION_/);
  assert.match(page, /dir="rtl"/);
  assert.match(page, /id="attractions"/);
  assert.match(page, /\["attractions", "אטרקציות באילת"\]/);
});

test("attraction names on the policy page come from the public catalog", () => {
  const all = catalogAttractions();
  assert.ok(all.some(item => item.name === "צלילת היכרות באילת"));
  assert.ok(all.some(item => item.name.includes("טיול ג'יפים") || item.name.includes("טיול ג׳יפים")));
  assert.ok(companyDailyAttractions().some(item => item.name === "אבוב"));
  assert.ok(thirdPartyAttractions().some(item => item.path === "/sochnim/desert-bike-tours"));
  assert.ok(otherCatalogAttractions().length > 0);
  const catalogPaths = new Set(all.map(item => item.path));
  for (const item of [...companyDailyAttractions(), ...thirdPartyAttractions(), ...otherCatalogAttractions()]) {
    assert.equal(catalogPaths.has(item.path), true, item.path);
  }
});

test("cancellation policy is a public sitemap URL", async () => {
  const sitemap = await buildSitemap();
  const row = sitemap.find(entry => entry.url === "https://www.0542444505.com/cancellation-policy");
  assert.ok(row);
});

test("WhatsApp cancellation message keeps short_title free of icon codes", () => {
  assert.equal(CANCELLATION_MESSAGE_SHORT_TITLE, "תנאי ביטול");
  assert.equal(CANCELLATION_MESSAGE_ICON, "img:cancellation");
  assert.doesNotMatch(CANCELLATION_MESSAGE_SHORT_TITLE, /img:|icon:/);
  assert.match(CANCELLATION_MESSAGE_BODY, /מעל 48 שעות/);
  assert.match(CANCELLATION_MESSAGE_BODY, /https:\/\/www\.0542444505\.com\/cancellation-policy/);
  assert.match(CANCELLATION_MESSAGE_BODY, /054-2444505/);
  const migration = readFileSync("prisma/migrations/20261230120000_cancellation_whatsapp_message/migration.sql", "utf8");
  assert.match(migration, /img:cancellation/);
  assert.match(migration, /'תנאי ביטול'/);
  assert.doesNotMatch(migration, /short_title.*img:/);
});
