/**
 * Approved owner facts for the Hebrew welcome chat.
 * Prices and links come only from the public site catalog.
 */
import { PRODUCTS as ATTRACTION_PRODUCTS } from "@/app/(content)/sochnim/catalog";
import { SNORKEL_GEAR_SET_ID } from "@/lib/retiredCatalogItems";
import { BOT_REPLY, asksIfBot } from "./ownerStyle";
import { star12PackageAnswer } from "./packages/star12Packages";

const SITE = "https://www.0542444505.com";

export const APPROVED_FACTS = [
  "לצלילה מודרכת נרשמים בקישור ומגיעים לדלפק בשעה שנקבעה.",
  "את אתר הצלילה המודרכת מחליטים עם המדריך, ואפשר לנסוע לאתר אחר.",
  "רענון צריך לקבוע מראש.",
  "רענון לפני קורס מתקדם צריך להיות ביום קודם, לא באותו יום.",
  "לצלילה מודרכת מביאים תעודת הסמכה, הוכחה לצלילה האחרונה וביטוח צלילה. ביטוח אפשר לעשות במקום.",
  "צלילה לספינה טרופה יוצאת בדרך כלל ביום שישי.",
  "אפשר לשכור ציוד שנורקלינג, גם לילדים.",
  "תצפית כוכבים מוזמנת כפעילות קבוצתית.",
] as const;

export const STAR_GAZING_REPLY =
  "שעה וחצי בהרי אילת, עם סיפורים ותצפית בטלסקופים. רואים את הטבעות של שבתאי, המכתשים של הירח וגלקסיות רחוקות. מזמינים את זה כפעילות קבוצתית.";

const CALENDAR = "https://www.0542444505.com/deepsiam/calendar";

/** Owner-approved facts with one short reason. Soft wording where the detail was uncertain. */
export const CALL_FACTS = [
  "יחידות הלינה מוזמנות למינימום שני לילות, כי ככה היחידות מוצעות. לילה אחד בדרך כלל לא אפשרי. אם לא בטוחים לגבי יחידה מסוימת, קישור ההזמנה בעמוד המוצר של היחידה מראה זמינות.",
  "קורס צלילה לא כולל לינה כברירת מחדל, כי הלינה היא תוספת נפרדת. אפשר להוסיף לינת צוללים כשמזמינים את הקורס באתר, או להזמין את הקורס בלי לינה.",
  "ההבדל העיקרי בין חבילת זהב לחבילת חיסכון הוא הנחת לינת הצוללים: בזהב הלינה זולה יותר, בערך בשליש. המחירים העדכניים באתר.",
  "כל צולל צריך להירשם בנפרד ובשם שלו באתר, אחרת הצלילות נרשמות על שם מי שהזמין.",
  "המועדון פתוח כל יום מ-08:30 עד 16:30.",
  "צוללים מוסמכים יכולים לשכור ציוד במקום בלי להזמין מראש, כי זה לא דורש מדריך. רק פעילויות עם מדריך צריך להזמין מראש באתר.",
  "בשוברים והנחות ארגון קודם בודקים את יומן הפעילות באתר ושומרים מקום מול המועדון, ורק אחר כך קונים את השובר.",
  "המחיר הסגול באתר הוא המחיר המוזל לזכאי הנחה.",
  "הזמנת פעילות שומרת לכם את המקום. בפעילויות יומיות ללקוח פרטי: מעל 48 שעות לפני בלי דמי ביטול, בין 24 ל-48 שעות 50%, ופחות מ-24 שעות או אי הגעה חיוב מלא. בקורס צלילה: בחלון החוקי עד 5% או 100 ₪, מעל 7 ימי עסקים 200 ₪, בין 3 ל-7 ימים 50%, ופחות מ-72 שעות חיוב מלא. לקבוצות: מעל 21 ימים בלי דמי ביטול, בין 14 ל-21 ימים 25%, בין 7 ל-14 ימים 50%, ופחות מ-7 ימים חיוב מלא. ברקפת ובאגס ביטול בלי חיוב עד שבוע לפני ההגעה, ובחגים ובעונות שיא עד 10 ימים. בליבו: סנטרל פארק עד 7 ימים לפני הצ'ק-אין, והדירות הפרטיות עד 5 ימים. התנאים המלאים כאן: https://www.0542444505.com/cancellation-policy",
  "קורסים נפתחים בכל יום ראשון לאורך השנה. קורס כוכב 1+2 נמשך 7 ימים, מיום ראשון עד שבת, בערך בין 08:30 ל-16:00.",
  "לשומרי שבת יש מסלול מיום ראשון עד יום ראשון: לא צוללים בשבת, ומשלימים את הצלילות ביום ראשון.",
  "אחרי יותר מ-3 עד 5 שנים בלי צלילה נהוג רענון פרטי, מעבר לדרישת חצי השנה בחוק. מעל 5 שנים נהוג יום רענון מורחב. מי שלא רוצה רענון יכול לבחור צלילת היכרות.",
  "בצלילת היכרות המדריך צמוד אחד על אחד לפי החוק, ולכן שני משתתפים צריכים שני מדריכים. צולל מוסמך אחד לא יכול לצלול לבד ליד חבר שעושה היכרות, כי אין לו בן זוג והמדריך לא יכול לעזוב את המשתתף. עדיף צלילה מודרכת או היכרות. שני צוללים מוסמכים ומעלה שצללו בחצי השנה האחרונה יכולים לשכור ציוד ולצלול לבד כבני זוג.",
  "צלילה טכנית וסיידמאונט זמינים בתיאום אישי דרך 054-2444505.",
  "קרייזי שארק הוא מתנפח נגרר בספורט ימי שמחליק מעל הגלים, בלי ליפול למים כל רגע כמו הבננה. בערך 12 משתתפים בסבב.",
  "בטיולי ג'יפים עד 7 משתתפים בג'יפ. קבוצה גדולה יוצאת בכמה ג'יפים בסבבים רצופים, בערך שעה וחצי עד שעה וארבעים וחמש דקות בין סבב לסבב.",
  "טיול הג'יפים הבסיסי הוא המסלול בלבד, בלי אוכל. אפשר להביא אוכל ושתייה לעצירות. לקבוצות אפשר לבנות יום משולב: צלילה, ספורט ימי, טיול ג'יפים, ארוחות במדבר או במסעדה, וסדנת צילום בשקיעה.",
] as const;

function callFactAnswer(question: string): string | null {
  const q = norm(question);
  if (/לילה אחד|לילה בודד|רק לילה|מינימום ליל|שני לילות|שני ליל/.test(q) && /לינה|ללון|יחיד|דיר|סוויט|ויל|להזמין|הזמנ|אפשר/.test(q)) {
    return CALL_FACTS[0];
  }
  if (/קורס/.test(q) && /לינה|ללון|כולל לינה/.test(q) && !/ריטריט|גלמפינג/.test(q)) return CALL_FACTS[1];
  if (/זהב/.test(q) && /חיסכון|חיסכון/.test(q)) return CALL_FACTS[2];
  if (/זהב/.test(q) && /חיסכון|הבדל|הבדל בין/.test(q)) return CALL_FACTS[2];
  if (/חיסכון/.test(q) && /זהב|הבדל/.test(q)) return CALL_FACTS[2];
  if (/בהזמנה אחת|אותה הזמנה|להירשם יחד|נרשמים יחד|על שם|בשם של/.test(q) && /צליל|קורס|להירשם|הזמנ|חבר/.test(q)) return CALL_FACTS[3];
  if (/עד מתי|שעות פתיחה|מתי פתוח|פתוח עד|שעות המועדון|המועדון פתוח/.test(q)) {
    return CALL_FACTS[4] + ` שעות, מקומות ומחירים עדכניים ביומן הפעילות: ${CALENDAR}`;
  }
  if (/ציוד/.test(q) && /מראש|להזמין|הזמנ/.test(q) && !/שנורקל|שנירקול/.test(q)) return CALL_FACTS[5];
  if (/שובר|הנחת ארגון|הנחות ארגון|מגה|קרן/.test(q) && /שובר|הנח|ארגון/.test(q)) {
    return CALL_FACTS[6] + ` היומן: ${CALENDAR}`;
  }
  if (/מחיר הסגול|המחיר הסגול|סגול/.test(q) && /מחיר|סגול/.test(q)) return CALL_FACTS[7];
  if (/לבטל|ביטול|מבטלים/.test(q)) return CALL_FACTS[8];
  if (/שומר(?:ת)?\s*שבת|שומרי שבת|שומר שבת/.test(q)) return CALL_FACTS[10];
  if (/לא צללתי|בלי צלילה|שנים בלי|שנים לא צלל|רענון פרטי|יום רענון מורחב/.test(q) || (/רענון/.test(q) && /שנ(?:ה|ים)|לא צלל/.test(q))) {
    return CALL_FACTS[11];
  }
  if (/היכרות/.test(q) && /מוסמך|יחד|לבד|בן זוג|חבר/.test(q)) return CALL_FACTS[12];
  if (/סיידמאונט|סייד מאונט|צלילה טכנית/.test(q) && !/מתי|תאריכ|מועד/.test(q)) return CALL_FACTS[13];
  if (/קרייזי\s*שארק|crazy\s*shark/i.test(q)) return CALL_FACTS[14];
  if (/ג.?יפ/.test(q) && /אוכל|ארוח|אוכלים|מזון/.test(q)) return CALL_FACTS[16];
  if (/ג.?יפ/.test(q) && /\d+\s*איש|קבוצה|משתתפ|כמה ג/.test(q)) return CALL_FACTS[15];
  if (/מתי מתחיל קורס|מתי נפתח קורס|קורסים נפתח/.test(q) && !/\d{1,2}[./-]\d{1,2}/.test(q)) {
    return CALL_FACTS[9] + ` המועדים הקרובים ביומן: ${CALENDAR}`;
  }
  // Generic star-course start times. כוכב 2 / כוכב 3 are a different course and must not get the 1+2 duration.
  if (/קורס כוכב/.test(q) && !/כוכב\s*(?:2|3|שני|שלישי)/.test(q) && !/\d{1,2}[./-]\d{1,2}/.test(q)) {
    return CALL_FACTS[9] + ` המועדים הקרובים ביומן: ${CALENDAR}`;
  }
  return null;
}

const norm = (text: string) =>
  text.toLowerCase().replace(/['"`׳״’‘”“]/g, "").replace(/[־–—]/g, "-").replace(/\s+/g, " ").trim();

const SNORKEL = /שנורקל|שנירקול|שנורקלינג|שנירקלינג/;
const RENT = /השכר|להשכיר|לשכור|משכיר|שוכר|השאל/;
const GUIDED = /מודרכ/;
const GUIDED_LOGISTICS = /להגיע|מגיעים|להביא|מביאים|נרשמ|להירשם|דלפק|תעוד|הסמכה|ביטוח|אתר הצלילה|איזה אתר|לאן צולל/;
const DATE_OR_SLOT = /מחר|היום|מחרתיים|יש מקום|פנוי|זמינ|\d{1,2}[./-]\d{1,2}|יום (?:ראשון|שני|שלישי|רביעי|חמישי|שישי|שבת)/;
const REFRESHER = /רענון/;
const REFRESHER_BOOK = /מראש|לקבוע|לתאם|לקבוע מראש|צריך לקבוע|צריך לתאם/;
const ADVANCED = /קורס מתקדם|לפני קורס|יום קודם|באותו יום/;
const WRECK = /ספינ(?:ה|ת)\s*(?:טרופה|טבועה)|צלילה לספינה/;
const COURSE = /התמחו|קורס/;
const STARS = /תצפית (?:ה)?כוכבים|כוכבים במדבר|תצפית כוכבים/;

function attractionUrl(path: string): string {
  const clean = path.startsWith("/sochnim/") ? `/eilat-attractions${path.slice("/sochnim".length)}` : path;
  return SITE + clean;
}

function money(price: string | null | undefined): string | null {
  const p = (price ?? "").replace(/\.00$/, "").trim();
  return p || null;
}

function snorkelCatalog(): { price: string | null; url: string } | null {
  const product = ATTRACTION_PRODUCTS.find(p => p.id === SNORKEL_GEAR_SET_ID);
  if (!product) return null;
  return { price: money(product.price), url: attractionUrl(product.path) };
}

function snorkelAnswer(): string {
  const item = snorkelCatalog();
  const price = item?.price ? ` המחיר באתר ${item.price} לאדם.` : "";
  const link = item ? ` להזמנה בקישור ${item.url}` : "";
  return `אפשר לשכור ציוד שנורקלינג, גם לילדים.${price}${link}`.trim();
}

function guidedAnswer(question: string): string {
  const lines: string[] = [];
  const numbered = /(?:^|\n)\s*\d+[.)]/.test(question);
  if (/יש צליל|יש לכם|אפשר לעשות צליל/.test(question) || /יש צלילות מודרכות/.test(question)) lines.push("יש.");
  if (/להגיע|מגיעים|נרשמ|להירשם|דלפק/.test(question)) lines.push(APPROVED_FACTS[0]);
  if (/אתר הצלילה|איזה אתר|לאן צולל|לאן נוסע/.test(question)) lines.push(APPROVED_FACTS[1]);
  if (/להביא|מביאים|תעוד|הסמכה|ביטוח/.test(question)) lines.push(APPROVED_FACTS[4]);
  if (!lines.length) {
    lines.push("יש.");
    lines.push(APPROVED_FACTS[0]);
    lines.push(APPROVED_FACTS[4]);
  }
  if (numbered) return lines.map((line, i) => `${i + 1}. ${line}`).join("\n");
  return lines.join("\n");
}

/**
 * Deterministic answers for approved facts and questions that existing handlers swallow.
 * Null means the regular flow continues.
 */
export function ownerFactAnswer(question: string): string | null {
  const q = norm(question);
  if (!q) return null;
  if (asksIfBot(q) || /אתה בוט|זה בוט/.test(q)) return BOT_REPLY;
  const packages = star12PackageAnswer(question);
  if (packages) return packages;
  const call = callFactAnswer(question);
  if (call) return call;
  if (SNORKEL.test(q) && RENT.test(q) && !/צלילה|מודרכ/.test(q)) return snorkelAnswer();
  if (REFRESHER.test(q) && ADVANCED.test(q)) return APPROVED_FACTS[3];
  if (REFRESHER.test(q) && REFRESHER_BOOK.test(q) && !DATE_OR_SLOT.test(q)) return APPROVED_FACTS[2];
  if (WRECK.test(q) && !COURSE.test(q)) return APPROVED_FACTS[5];
  if (STARS.test(q) && !/ג'יפ|ג׳יפ|חבילה|קורס/.test(q)) return STAR_GAZING_REPLY;
  if (GUIDED.test(q) && GUIDED_LOGISTICS.test(q) && !DATE_OR_SLOT.test(q)) return guidedAnswer(question);
  return null;
}

export function approvedFactsBrief(): string {
  const first = APPROVED_FACTS.map((fact, i) => `${i + 1}. ${fact}`);
  const more = CALL_FACTS.map((fact, i) => `${i + 1 + APPROVED_FACTS.length}. ${fact}`);
  return [...first, ...more].join("\n");
}
