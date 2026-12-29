/**
 * Approved owner facts for the Hebrew welcome chat.
 * Prices and links come only from the public site catalog.
 */
import { PRODUCTS as ATTRACTION_PRODUCTS } from "@/app/(content)/sochnim/catalog";
import { SNORKEL_GEAR_SET_ID } from "@/lib/retiredCatalogItems";
import { extraPrivateStays, suites } from "@/lib/lodgingSite";
import { BOT_REPLY, asksIfBot } from "./ownerStyle";

const SITE = "https://www.0542444505.com";
const LODGING_PAGE = SITE + "/lodging";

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
const VILLA_POOL = /ויל(?:ה|ת).{0,20}בריכ|בריכ.{0,20}ויל|וילה זוגית|וילה עם בריכה/;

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

function villaAnswer(): string {
  const couple = suites().find(s => /סטודיו רקפת/.test(s.name));
  const garden = suites().find(s => /גארדן רקפת/.test(s.name) && s.bullets.some(b => /בריכ/.test(b)));
  const poolStay = extraPrivateStays().find(s => /בריכה/.test(`${s.summary} ${s.bullets.join(" ")}`));
  const alts = [
    couple ? "סטודיו רקפת לזוג" : null,
    garden ? "סוויטת גארדן רקפת עם בריכת שכשוך" : null,
    poolStay ? "גולף רזידנס עם בריכה במתחם" : null,
  ].filter((x): x is string => Boolean(x));
  const nearest = alts.length ? ` הקרוב לזה באתר: ${alts.join(", ")}.` : "";
  return `אין וילה זוגית עם בריכה ברשימת הלינה באתר.${nearest} פרטים בקישור ${LODGING_PAGE}`;
}

/**
 * Deterministic answers for approved facts and questions that existing handlers swallow.
 * Null means the regular flow continues.
 */
export function ownerFactAnswer(question: string): string | null {
  const q = norm(question);
  if (!q) return null;
  if (asksIfBot(q) || /אתה בוט|זה בוט/.test(q)) return BOT_REPLY;
  if (SNORKEL.test(q) && RENT.test(q) && !/צלילה|מודרכ/.test(q)) return snorkelAnswer();
  if (REFRESHER.test(q) && ADVANCED.test(q)) return APPROVED_FACTS[3];
  if (REFRESHER.test(q) && REFRESHER_BOOK.test(q) && !DATE_OR_SLOT.test(q)) return APPROVED_FACTS[2];
  if (WRECK.test(q) && !COURSE.test(q)) return APPROVED_FACTS[5];
  if (STARS.test(q) && !/ג'יפ|ג׳יפ|חבילה|קורס/.test(q)) return STAR_GAZING_REPLY;
  if (GUIDED.test(q) && GUIDED_LOGISTICS.test(q) && !DATE_OR_SLOT.test(q)) return guidedAnswer(question);
  if (VILLA_POOL.test(q) || (/ויל/.test(q) && /בריכ/.test(q))) return villaAnswer();
  return null;
}

export function approvedFactsBrief(): string {
  return APPROVED_FACTS.map((fact, i) => `${i + 1}. ${fact}`).join("\n");
}
