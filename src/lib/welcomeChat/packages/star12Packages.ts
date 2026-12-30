/**
 * Owner text for the כוכב 1+2 gold and savings packages.
 * Edit the constants below if the owner corrects the package details.
 * Product links come only from the public Deep Siam catalog.
 */
import { PRODUCTS } from "@/app/(content)/deepsiam/catalog";

const SITE = "https://www.0542444505.com";

export const STAR12_PACKAGES_INTRO = [
  "חבילות קורס צלילה כוכב 1+2",
  "דיפ סיאם מציעה שתי חבילות עיקריות לקורס כוכב 1+2: חבילת זהב וחבילת חיסכון. להלן ההבדלים המרכזיים בין החבילות:",
].join("\n");

export const STAR12_GOLD_PACKAGE = [
  "חבילת זהב",
  "חבילה מקיפה עם הטבות רבות, המיועדת למי שמחפש חוויה מלאה עם ערך מוסף משמעותי.",
  "תכולת החבילה:",
  "- ביטוח אישי מלא לקורס.",
  "- הסמכה בינלאומית של SDI: תעודת צולל (פלסטית ואינטרנטית).",
  "- מחשב צלילה לשימוש לאורך כל הקורס.",
  "- ערכת חניך מלאה.",
  "צלילות:",
  "- 16 צלילות במהלך הקורס, כולל צלילת לילה, 2 ספינות טבועות ועוד 6 אתרים שונים, כאשר יש סה\"כ 8 אתרי צלילה.",
  "- 5 ימי צלילה חינם (לאחר הקורס, ללא מגבלת זמן מימוש), כאשר בכל יום ניתן לבצע עד 3 צלילות (סה\"כ עד 15 צלילות נוספות ללא עלות).",
  "- השכרת ציוד צלילה כלולה במהלך הקורס ובימי הצלילה החינמיים.",
  "לינה מוזלת:",
  "- 95 ש\"ח ללילה (במקום 190 ש\"ח) בווילת הצוללים של המועדון (חדרים משותפים ל-4-6 אנשים).",
  "הסעות:",
  "- הסעות יומיות חינם ממקום הלינה לאתרי הצלילה, או כרטיס חופשי יומי לתחבורה ציבורית (בהתאם לשיקול המועדון).",
  "בנוסף:",
  "- תעודת חבר מועדון: מקנה 20% הנחה קבועה על פעילויות צלילה ו-10% על רכישת ציוד.",
  "- תעודת הסמכה פיזית.",
  "יתרונות בולטים:",
  "- כמות גדולה של צלילות חינמיות לאחר הקורס (עד 15 צלילות), מה שמגדיל משמעותית את התמורה.",
  "- לינה במחיר מוזל משמעותית.",
  "- הטבות נוספות כמו ביקור במצפה התת-ימי והסעות חינם.",
  "- מתאים למי שמתכנן להמשיך לצלול לאחר הקורס ורוצה חבילה מקיפה עם חיסכון לטווח ארוך.",
].join("\n");

export const STAR12_SAVINGS_PACKAGE = [
  "חבילת חיסכון",
  "חבילה בסיסית במחיר נמוך יותר, המיועדת למי שמחפש קורס מקצועי עם מעט הטבות.",
  "תכולת החבילה:",
  "- ביטוח אישי מלא לקורס.",
  "- הסמכה בינלאומית של SDI: תעודת צולל אינטרנטית (לא צוין אם כולל תעודה פלסטית).",
  "- מחשב צלילה לשימוש לאורך כל הקורס.",
  "- ערכת חניך מלאה.",
  "צלילות:",
  "- 16 צלילות במהלך הקורס בחוף המועדון.",
  "- יום צלילה חינם אחד (לאחר הקורס, ללא מגבלת זמן מימוש), הכולל עד 3 צלילות.",
  "- השכרת ציוד צלילה כלולה במהלך הקורס וביום הצלילה החינמי.",
  "לינה מוזלת:",
  "- 145 ש\"ח ללילה בווילת הצוללים.",
  "הסעות: לא כלול בחבילה זו.",
  "חסרונות:",
  "- פחות צלילות חינמיות לאחר הקורס (3 לעומת 15 בחבילת הזהב).",
  "- עלות לינה גבוהה יותר (145 ש\"ח ללילה לעומת 95 ש\"ח בחבילת הזהב).",
  "- פחות הטבות נוספות (ימי צלילה, הסעות, תעודה פיזית ותעודת חבר מועדון).",
].join("\n");

export const STAR12_PACKAGES_TEXT = [STAR12_PACKAGES_INTRO, STAR12_GOLD_PACKAGE, STAR12_SAVINGS_PACKAGE].join("\n\n");

const GOLD_PATH = "/deepsiam/diving-school/basic-courses/ow-aa";
const SAVINGS_PATH = "/deepsiam/diving-school/basic-courses/ow-aa-basic-package";

function catalogUrl(path: string): string | null {
  const product = PRODUCTS.find(item => item.path === path);
  return product?.path ? SITE + product.path : null;
}

export function star12GoldUrl(): string | null {
  return catalogUrl(GOLD_PATH);
}

export function star12SavingsUrl(): string | null {
  return catalogUrl(SAVINGS_PATH);
}

const norm = (text: string) =>
  text.toLowerCase().replace(/['"`׳״’‘”“]/g, "").replace(/[־–—]/g, "-").replace(/\s+/g, " ").trim();

function linksFor(which: "gold" | "savings" | "both"): string {
  const lines: string[] = [];
  if (which !== "savings") {
    const url = star12GoldUrl();
    if (url) lines.push(`חבילת זהב: ${url}`);
  }
  if (which !== "gold") {
    const url = star12SavingsUrl();
    if (url) lines.push(`חבילת חיסכון: ${url}`);
  }
  return lines.length ? "\n" + lines.join("\n") : "";
}

/** Deterministic answer for star 1+2 gold/savings package questions. */
export function star12PackageAnswer(question: string): string | null {
  const q = norm(question);
  if (!q) return null;
  const gold = /זהב/.test(q);
  const savings = /חיסכון/.test(q);
  const pack = /חביל|כוכב\s*1\s*\+\s*2|כוכב 1\+2/.test(q);
  if (!gold && !savings) return null;
  if (!pack) return null;
  if (/לינת|צוללים זהב|צוללים חיסכון/.test(q) && !/קורס|כוכב|חביל/.test(q)) return null;

  if (gold && savings) return `${STAR12_PACKAGES_INTRO}\n\n${STAR12_GOLD_PACKAGE}\n\n${STAR12_SAVINGS_PACKAGE}${linksFor("both")}`;
  if (gold) return `${STAR12_GOLD_PACKAGE}${linksFor("gold")}`;
  if (savings) return `${STAR12_SAVINGS_PACKAGE}${linksFor("savings")}`;
  return null;
}
