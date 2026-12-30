import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { buildSitemap } from "@/lib/publicSitemap";

const page = readFileSync("src/app/cancellation-policy/page.tsx", "utf8");

test("cancellation policy page keeps the approved Hebrew wording and a tel link", () => {
  const phrases = [
    "תנאי ביטול – דיפ סיאם ולינה באילת",
    "איך מבטלים: בטלפון",
    "054-2444505",
    "יחידות שהוזמנו דרך ליבו מבטלים דרך ליבו.",
    "קורסים, צלילות מודרכות, רענונים וצלילות היכרות",
    "ביטול או שינוי ללא תשלום עד יום לפני הפעילות, בהודעה טלפונית.",
    "אי הגעה ללא הודעה מוקדמת – חיוב מלא.",
    "הפסקת קורס מכל סיבה – אפשר לקבל טופס השלמה לקורס במועד אחר.",
    "אין זיכוי על לינה שהוזמנה בחבילת קורס.",
    "צלילת היכרות במסגרת מאוחדת: ביטול עד יומיים לפני הפעילות (כרטיס אשראי לביטחון בלבד).",
    "סדנת צילום: במזג אוויר לא מתאים נקבע מועד חלופי ללא עלות.",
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
  ];
  for (const phrase of phrases) assert.match(page, new RegExp(phrase.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")), phrase);
  assert.match(page, /PHONE_HREF/);
  assert.match(page, /title: \{ absolute: CANCELLATION_TITLE \}/);
  assert.match(page, /CANCELLATION_TITLE = "תנאי ביטול"/);
  assert.doesNotMatch(page, /export const CANCELLATION_/);
  assert.match(page, /dir="rtl"/);
});

test("cancellation policy is a public sitemap URL", async () => {
  const sitemap = await buildSitemap();
  const row = sitemap.find(entry => entry.url === "https://www.0542444505.com/cancellation-policy");
  assert.ok(row);
});
