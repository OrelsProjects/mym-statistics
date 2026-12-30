/**
 * Rules-path answers from the 054 site content, for questions the built-in intents do not cover.
 * Extractive only: it quotes titles, prices and the opening text of matching site pages, never invents.
 */
import { CLUB_PHONE } from "./copy";
import { knowledgeDocs, tokenize, type KnowledgeDoc, type KnowledgeHit } from "./knowledge";
import { publicUrl, retrieveSite, searchTerms } from "./retrieve";
import { activityAnswer, isSnorkelActivityQuestion } from "./activityAnswers";

const ltr = (value: string) => `\u2066${value}\u2069`;

export const SITE_UNKNOWN =
  `את זה לא מצאתי באתר. אפשר לשאול על צלילות, קורסים, ציוד, אטרקציות ולינה, או להתקשר ל-${CLUB_PHONE}.`;

/** Questions the site content cannot answer; do not match them to products by a shared word. */
const OFF_TOPIC = /מזג\s*(ה)?אוויר|תחזית|מה השעה|חדשות|בדיחה|כדורגל|פוליטיק/;

function excerpt(text: string, max = 220): string {
  const t = text.replace(/\s+/g, " ").trim();
  if (t.length <= max) return t;
  const cut = t.slice(0, max);
  const end = Math.max(cut.lastIndexOf(". "), cut.lastIndexOf(" "));
  return `${cut.slice(0, end > 80 ? end : max).trim()}…`;
}

function strong(hit: KnowledgeHit, terms: number): boolean {
  if (hit.titleHits === 0) return false;
  if (hit.titleHits >= 2) return hit.score >= 10;
  // One title match is enough only for a short question built around that word ("יש סאפ?").
  return terms <= 2 && hit.score >= 9;
}

/** Returns a site-based answer, or null when nothing on the site clearly matches. */
const SITE = "https://www.0542444505.com";
const CLUBS = /מגה|לאן|עורכי|משטר|שוטר|שוברים|קרנות|מילואים|גדנ/;
const RENT_WORDS = /השכר|להשכיר|לשכור|משכיר|שוכר|השאל/;

function gearItems(doc: KnowledgeDoc): string[] {
  return (doc.text.split("מוצרים ומחירים: ")[1] ?? "").split("; ").map(x => x.trim()).filter(Boolean);
}
const fmtItem = (x: string): string =>
  x.replace(/\s₪/, ": ₪").replace(/\.00(?=\s|$|\()/, "").replace(/\(זכאי הנחה ([^)]+)\)/, "(זכאי הנחה ⁦$1⁩)");

/** Equipment rental questions: answer from the rental price list on /diving-equipment/equipment-rental. */
function rentalAnswer(question: string): string | null {
  if (/שנורקל|שנירקול|שנורקלינג|שנירקלינג/.test(question) && !/צלילה/.test(question)) return null;
  if (!RENT_WORDS.test(question) || !/ציוד|מיכל|מכל|סקוטר|מאזן|וסת|משקול|לוקר|חליפ|סנפיר|מסיכ|מסכ|פנס|מצפן|מחשב|נייטרוקס|דחיס/.test(question)) return null;
  if (CLUBS.test(question)) return null;
  const doc = knowledgeDocs().find(d => d.url === "/diving-equipment/equipment-rental");
  if (!doc) return null;
  const list = gearItems(doc);
  if (!list.length) return null;
  const terms = tokenize(question).filter(t => t.length >= 3 && !/^(?:השכר\S*|לשכור|משכיר\S*|שוכר\S*|ציוד|צלילה|צלילת|כמה|מחיר|עולה|עול\S*|כולל|כלול|מה|אפשר|ליום|בודדת)$/.test(t));
  const specific = list.filter((x: string) => terms.some(t => x.includes(t) || (t.startsWith("מכל") && x.includes("מיכל"))));
  const main = ["ציוד צלילה ליום", "ציוד לצלילה בודדת", "מיכל ", "מאזן", "וסת"];
  const pick = specific.length ? specific.slice(0, 6) : list.filter((x: string) => main.some(m => x.startsWith(m))).slice(0, 5);
  if (!pick.length) return null;
  return "מחירון השכרת ציוד צלילה באתר:\n" + pick.map((x: string) => "• " + fmtItem(x)).join("\n") + "\nכל המחירון: " + SITE + "/diving-equipment/equipment-rental";
}

/** Gear groups on /diving-equipment, matched by the words visitors use, with the words of the group's main products. */
const GEAR_WORDS: Array<[string, RegExp, RegExp]> = [
  ["masks", /מסכ|מסיכ|שנורקל/, /מסכ|מסיכ|שנורקל|HOLLIS M|DIVE RITE|Aqua ?lung|Cressi|Mares/i],
  ["fins", /סנפיר/, /./],
  ["diving-suits", /חליפ/, /חליפ|shorty/i],
  ["bcd", /מאזנ|ציפה|ביסידי|\bbcd\b/i, /./],
  ["regulator-service-kits", /קיט\S*\s+(?:ל)?טיפול|ערכ\S*\s+(?:ל)?טיפול/, /קיט|ערכ/],
  ["regulators", /וו?סת/, /וו?סת|אוקטופוס/],
  ["computers", /מחשב|שעון צלילה/, /מחשב/],
  ["boots-and-clothing", /נעל/, /נעל|נעלי|boot/i],
  ["boots-and-clothing", /תרמי|ביגוד תרמי/, /תרמי|גרבי|כפפ|כובע/],
  ["cameras", /מצלמ|מארז/, /מצלמ|מארז|GoPro/i],
  ["bags", /תיק/, /תיק|Duffle|Bag/i],
  ["weights", /משקול/, /משקול|חגור/],
  ["tanks", /מכל|מיכל|ברז/, /מיכל|מכל|ברז/],
  ["sidemount", /סיידמאונט|סייד מאונט/, /סייד|רתמ|מאזן/],
  ["rebreathers", /מערכת סגורה|מערכות סגורות|ריברידר|\bccr\b/i, /מערכת|ריברידר|CCR|SF2|rEvo/i],
  ["scooters", /סקוטר/, /סקוטר|Seacraft/i],
  ["accessories", /אביזר/, /./],
];
const BUY_WORDS = /קנ(?:ות|ייה|יה)|לקנות|קונים|למכיר|נמכר|בחנות|מחיר|עולה|עולים|כמה|איזה|אילו|יש/;
const SHORT_NOUN = /^\s*(?:ו|ה)?(?:נעלי צלילה|תיק ציוד|משקולות|סנפירים|מסכות צלילה|חליפות צלילה|מחשבי צלילה|מאזני ציפה|וו?סתים)\s*\??\s*$/;
const COURSE_WORDS = /קורס|התמחו|כוכב|היכרות|מודרכת|רענון|דייבמאסטר|מדריך|סיור|מודרכ/;

/** Questions about buying diving equipment: answer from the /diving-equipment category and group pages. */
function gearAnswer(question: string): string | null {
  if (isSnorkelActivityQuestion(question)) return null;
  if (RENT_WORDS.test(question) || CLUBS.test(question) || COURSE_WORDS.test(question)) return null;
  if (/איפה|היכן|כתובת|שעות|פתוח|זכאי|הנחה/.test(question)) return null;
  const docs = knowledgeDocs();
  const home = docs.find(d => d.id === "gear-home");
  if (!home) return null;
  const hit = GEAR_WORDS.find(([, re]) => re.test(question));
  const aboutGear = /ציוד/.test(question) || /בחנות/.test(question);
  if (!hit) {
    if (!aboutGear || !BUY_WORDS.test(question)) return null;
    const groups = home.text.split("\n").find(l => l.startsWith("קבוצות: "))?.slice("קבוצות: ".length) ?? "";
    return "בחנות ציוד הצלילה של מועדון דיפ סיאם באילת יש את הקבוצות האלה:\n" +
      groups.split(", ").filter(g => g && !g.startsWith("השכרת")).map(g => "• " + g).join("\n") +
      "\nלכל מוצר מופיע המחיר ומחיר זכאי הנחה.\nהקטלוג המלא: " + SITE + "/diving-equipment";
  }
  if (!aboutGear && !BUY_WORDS.test(question) && !SHORT_NOUN.test(question)) return null;
  const doc = docs.find(d => d.id === "gear-" + hit[0]);
  if (!doc) return null;
  const items = gearItems(doc);
  if (!items.length) return null;
  const nums = (x: string) => Number((x.match(/₪\s*([\d,.]+)/)?.[1] ?? "0").replace(/,/g, ""));
  const sorted = [...items].sort((a, b) => nums(a) - nums(b)).filter(x => nums(x) > 0);
  // Show the group's main products, not small parts and accessories (straps, chargers, valves...).
  const PART = /רצועות|רצועת|ספריי|ג'ל|מסיר|תפסן|קפי[צץ]|מגן מסך|כיסוי|מתאם|זווית|בודק|שעון לחץ|מכנסי|חלקי חילוף|מברשת|נרתיק|אטם|טבעת|מתלה|קולב|שמפו|חומר|מטען|ללא מחשב|משקפי שחייה|עדשה|מחליק|ברגים|שסתום|גריז|מוט|פרפרי|pad|band|harness|plate|זרוע|לחצן|חצובה|גומיה|פקק|כבל|עדשת|ריגים|רתמת|מצפן|התקן|אופטית|נעל oceanic|כי[סם]|צינור|ריפוד|רתמ|פלייט|בקפלייט|פלט|חווק|חובק|אבזם|אינפלייטור|פנימית|פדים|רצועה/i;
  const named = sorted.filter(x => hit[2].test(x) && !PART.test(x));
  const mainItems = named.length >= 3 ? named : sorted.filter(x => !PART.test(x));
  const sample = (mainItems.length >= 3 ? mainItems : sorted).slice(0, 5);
  const count = doc.text.match(/(\d+) מוצרים/)?.[1] ?? String(items.length);
  const range = mainItems.length >= 3 ? mainItems : sorted;
  return doc.title + " בחנות ציוד הצלילה של דיפ סיאם (" + count + " מוצרים בקבוצה). כמה דוגמאות עם מחירים:\n" +
    sample.map(x => "• " + fmtItem(x)).join("\n") +
    (range.length ? "\n" + (range === mainItems ? "טווח המחירים של המוצרים האלה: " : "טווח המחירים בקבוצה: ") + ltr("₪" + nums(range[0])) + " עד " + ltr("₪" + nums(range[range.length - 1])) + "." : "") +
    "\nכל המוצרים: " + SITE + doc.url;
}

/** Freediving questions: the freediving courses/workshops, never the desert-sea package titled "קורס צלילה חופשית" (freediving-course-eilat). */
function freedivingAnswer(question: string): string | null {
  if (!/צלילה חופשית|פרידייב|freediv/i.test(question)) return null;
  if (/גלמפינג|מדבר|חבילת חופשה|נופש|סנפיר|מסכ|מסיכ|חליפ|ציוד/.test(question)) return null;
  const docs = knowledgeDocs();
  const pick = (slug: string) => docs.find(d => d.url.endsWith("/" + slug));
  const basic = pick("basic-freediving-course");
  const workshop = pick("freediving-workshop");
  const retreat = pick("freediving-retreat");
  if (!basic) return null;
  const line = (d: KnowledgeDoc, text: string) =>
    "• " + d.title + (d.price ? ": " + ltr(d.price) : "") + ": " + text + "\n  " + SITE + d.url;
  const lines: string[] = [];
  const onlyWorkshop = /סדנ/.test(question) && !/קורס|ריטריט/.test(question);
  const onlyRetreat = /ריטריט/.test(question) && !/קורס|סדנ/.test(question);
  if (!onlyWorkshop && !onlyRetreat) lines.push(line(basic, "שער הכניסה אל עולם הצלילה החופשית, מתאים למי שמגיע ללא ניסיון, הקורס נמשך 3 ימים."));
  if (workshop && !onlyRetreat) lines.push(line(workshop, "סדנה חד יומית: שיעור תאוריה, טכניקה בצלילה חופשית, נשימה מודעת ונכונה, השוואת לחצים, סשן מים, סיכום וסיום."));
  if (retreat && !onlyWorkshop) lines.push(line(retreat, "מסע של 3 ימים עם גיל פוקס: יוגה, נשימות ותרגול מעשי בים, כולל לינה בווילת רקפת, ארוחות ותעודת Apnea Total."));
  const known = /כולל|כלול/.test(question) && !onlyWorkshop && !onlyRetreat
    ? "\nפירוט של מה כלול בקורס הבסיסי לא מופיע בעמוד שלו באתר. מה שכתוב על התכולה מופיע למעלה לגבי הסדנה והריטריט."
    : "";
  const head = lines.length === 1 ? "זה מה שכתוב באתר:" : "באתר יש כמה אפשרויות של צלילה חופשית:";
  return head + "\n" + lines.join("\n") + known;
}

/** Deterministic answers from the diving-equipment pages and the freediving pages, used before the AI. */
export function focusedSiteAnswer(question: string): string | null {
  return activityAnswer(question) ?? freedivingAnswer(question) ?? rentalAnswer(question) ?? gearAnswer(question);
}

export function siteAnswer(question: string): string | null {
  const focused = focusedSiteAnswer(question);
  if (focused) return focused;
  if (OFF_TOPIC.test(question)) return null;
  const terms = new Set(tokenize(question)).size;
  const byId = new Map(knowledgeDocs().map(doc => [doc.id, doc]));
  const hits: KnowledgeHit[] = retrieveSite(question, 8).flatMap(hit => {
    const doc = byId.get(hit.id);
    if (!doc) return [];
    const title = new Set([...doc.titleTokens, ...searchTerms(doc.title)]);
    const titleHits = searchTerms(question).filter(term => title.has(term)).length;
    return [{ doc, score: hit.score, titleHits }];
  });
  const good = hits.filter(hit => strong(hit, terms));
  if (!good.length) return null;
  const wantsPrice = /כמה|מחיר|עולה|עלות|עולים/.test(question);
  const top = good[0];
  const related = good.slice(1).filter(hit => hit.score >= top.score * 0.75).slice(0, 3);

  if (related.length >= 1 && (wantsPrice || related.length >= 2)) {
    const lines = [top, ...related].map(({ doc }) =>
      `• ${doc.title}${doc.price ? `: ${ltr(doc.price)}` : ""} ${publicUrl(doc.url)}`,
    );
    return `זה מה שמצאתי באתר:\n${lines.join("\n")}\nלפרטים נוספים אפשר לשאול על פריט מסוים, או להתקשר ל-${CLUB_PHONE}.`;
  }

  const { doc } = top;
  const price = doc.price ? ` מחיר: ${ltr(doc.price)}.` : wantsPrice ? " לא מופיע באתר מחיר לפריט הזה." : "";
  const title = doc.title.replace(/[?:]+$/, "");
  return `${title}${doc.id.startsWith("lodging-faq-") ? "?" : ":"} ${excerpt(doc.text)}${price} ${publicUrl(doc.url)}`;
}
