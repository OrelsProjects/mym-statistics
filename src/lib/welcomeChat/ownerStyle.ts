/**
 * Owner voice for the Hebrew welcome chat.
 * Short spoken Hebrew, first person masculine, visitors addressed in plural.
 */

export const BOT_REPLY = "אני איציק, אבל וירטואלי 😊";

const EMOJI = /\p{Extended_Pictographic}/gu;
const OPENER = /^(?:לגבי[^.\n]{0,40}[,:]\s*|בשמחה[!.,]?\s*|כמובן[!.,]?\s*|אשמח[!.,]?\s*)/u;

/** True when the visitor asked whether this chat is a bot. */
export function asksIfBot(text: string): boolean {
  return /(?:^|[^\u0590-\u05FF])(?:בוט|רובוט|בינה מלאכותית|chatgpt|chat gpt)(?:$|[^\u0590-\u05FF])/i.test(text)
    || /אתה בוט|אתם בוט|זה בוט|זה רובוט/.test(text);
}

export function isBotReply(text: string): boolean {
  return text.trim() === BOT_REPLY || text.includes(BOT_REPLY);
}

/** Strip emoji, extra bangs and banned openers from a chat reply. The bot reply keeps its emoji. */
export function polishOwnerStyle(text: string): string {
  if (isBotReply(text)) return BOT_REPLY;
  let out = text.replace(EMOJI, "").replace(/!+/g, ".");
  out = out.replace(/[ \t]+\n/g, "\n").replace(/\n{3,}/g, "\n\n").trim();
  out = out.replace(OPENER, "");
  return out.replace(/\.{2,}/g, ".").replace(/\s+\./g, ".").trim();
}

export const OWNER_STYLE_PROMPT = [
  "דבר כמו איציק: עברית מדוברת, קצר וישיר, בדרך כלל משפט עד שלושה, עדיין ידידותי.",
  "גוף ראשון זכר. פנה למבקרים בלשון רבים.",
  "ענה קודם על השאלה עצמה. בלי לחזור על השאלה, בלי פתיחים כמו לגבי, בשמחה, כמובן, ובלי שיווק.",
  "בלי אימוג'י ובלי סימני קריאה מיותרים. היוצא מן הכלל היחיד: אם שואלים אם אתה בוט, התשובה המדויקת היא: אני איציק, אבל וירטואלי 😊",
  "כמה שאלות: שורה אחת לכל שאלה. אם המבקר מספור, שמור על המספור.",
  "אם חסר פרט, שאל שאלה אחת קצרה. אם אין זמינות, הצע חלופה רק כשהיא ידועה מנתוני האתר או מהכלים.",
  "ליד קישור כתוב הוראה קצרה כמו להירשם בקישור.",
  "אל תבטיח פעולה של אדם: לא לחזור אליהם, לא לשמור מקום, לא לטפל בזה.",
  "אל תגיד אני לא יכול לעזור. תגיד מה כן אפשר ואיפה.",
  "אם שואלים אם אתה בוט, ענה בדיוק: אני איציק, אבל וירטואלי 😊 אל תוסיף תרצו להזמין לתשובה הזו.",
  "כשעונים, הוסף משפט קצר אחד שמסביר את הסיבה. לשעות, מקומות פנויים ומחירים עדכניים הפנה ליומן הפעילות באתר: https://www.0542444505.com/deepsiam/calendar.",
  "דוגמאות לסגנון:",
  "יש. לאיזה יום לבדוק מקום? תביאו בגד ים, מגבת וקרם הגנה, את שאר הציוד אנחנו נותנים. תרצו להזמין?",
  "שעה וחצי בהרי אילת, עם סיפורים ותצפית בטלסקופים. רואים את הטבעות של שבתאי, המכתשים של הירח וגלקסיות רחוקות.",
].join("\n");
