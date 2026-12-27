/**
 * Detail answers from the 054 site content: number of dives, duration, prerequisites, what's included.
 * Extractive: every sentence is quoted from the matched site page (or its published source text), never invented.
 */
import { searchKnowledge, type KnowledgeDoc, type KnowledgeHit } from "./knowledge";
import { englishCopyForPath } from "./englishCopy";
import { expandEnglishQuery } from "./englishQuery";
import type { ChatLocale } from "./locale";

const ltr = (value: string) => "\u2066" + value + "\u2069";

type Aspect = "dives" | "duration" | "prereq" | "includes" | "age";

const ASPECTS: { key: Aspect; label: string; ask: RegExp; sentence: RegExp }[] = [
  {
    key: "dives",
    label: "מספר הצלילות",
    ask: /צלילות|כמה צליל/,
    sentence: /צלילות הכשרה|(?:שש|חמש|ארבע|שלוש|שתי|עשר|\d+) צלילות|כולל \d+ צלילות|צלילות כלולות/,
  },
  {
    key: "duration",
    label: "משך הקורס",
    ask: /ימים|משך|נמשך|שעות|כמה זמן|(?<!ל)יום(?! הולדת)/,
    sentence: /יומיים|יום אחד|(?:\d+|שלושה|ארבעה|חמישה|שישה|שבעה|שמונה) ימים|נמשך|נפרש על פני|\d+ שעות/,
  },
  {
    key: "prereq",
    label: "דרישות קדם",
    ask: /דריש|קדם|תנאי קבלה|צריך (?:להיות|רישיון|הסמכה)|מתאים ל|ניסיון קודם|רישיון קודם|הסמכה קודמת/,
    sentence: /על החניך|להחזיק|דרישות קדם|תנאי קבלה|כוכב ראשון ומעלה|כוכבים|מוסמך|ניסיון קודם|מותנה|מינימלי|מתאים ל/,
  },
  {
    key: "includes",
    label: "מה כולל",
    ask: /כולל|כלול|מה יש ב|מה מקבלים/,
    sentence: /כולל|כלול|מסופק|מספק|מקבלים|בחבילה|דאגנו לכם/,
  },
  { key: "age", label: "גיל", ask: /גיל|מגיל/, sentence: /גיל|מגיל/ },
];

const BOILERPLATE = /אפשר לברר איתנו|התקשרו אלינו|בוואטסאפ|מה הוא כולל\?|^שאלה:.*\?$/;
const DETAIL_WORDS = /כמה|מה |מהו|מהי|משך|כולל|כלול|דריש|קדם|תנאי|נמשך|פרטים|גיל/;

const EN_ASPECT_ASK: Record<Aspect, RegExp> = {
  dives: /\bdives?\b|how many dives/i,
  duration: /\b(?:days?|duration|lasts?|hours?|how long)\b/i,
  prereq: /\b(?:prerequisites?|requirements?|need(?:ed)?|licence|license|experience)\b/i,
  includes: /\b(?:include[sd]?|included|what's in|what is included)\b/i,
  age: /\b(?:age|from age|minimum age)\b/i,
};

const EN_LABEL: Record<Aspect, string> = {
  dives: "Number of dives",
  duration: "Course duration",
  prereq: "Prerequisites",
  includes: "What's included",
  age: "Age",
};

export function detailAspects(question: string, locale: ChatLocale = "he"): Aspect[] {
  if (locale === "en" && /\b(?:how much|price|cost)\b/i.test(question) && !/\b(?:how many|include|duration|prerequisite|age|how long)\b/i.test(question)) {
    return [];
  }
  if (locale === "en") {
    const found = ASPECTS.filter(a => a.ask.test(question) || EN_ASPECT_ASK[a.key].test(question)).map(a => a.key);
    if (found.length) return found;
  }
  if (!DETAIL_WORDS.test(question)) return [];
  return ASPECTS.filter(a => a.ask.test(question)).map(a => a.key);
}

function sentences(text: string): string[] {
  return text
    .replace(/[ \t]+/g, " ")
    .replace(/\n+/g, ". ")
    .replace(/\.\s*\./g, ".")
    .split(/(?<=[.!?])\s+/)
    .map(s => s.trim())
    .filter(s => s.length > 8 && s.length < 450 && !BOILERPLATE.test(s));
}

function bestDoc(question: string): KnowledgeDoc | null {
  let hits: KnowledgeHit[] = searchKnowledge(question, 8).filter(h => h.titleHits > 0);
  // "קורס צלילה חופשית" names the freediving courses in the workshops section. The page titled "קורס צלילה חופשית"
  // (freediving-course-eilat) is a desert-sea vacation package (glamping), so it is used only when the visitor asks about that package.
  if (/חופשית|חופשי/.test(question) && !/גלמפינג|מדבר|חבילת חופשה|נופש/.test(question)) {
    hits = hits.filter(h => !/\/freediving-course-eilat$/.test(h.doc.url));
    const course = hits.find(h => /basic-freediving-course$/.test(h.doc.url));
    if (course && /^\s*(?:מה\s+)?(?:כולל|כלול)?.*קורס צלילה חופשית\s*\??\s*$/.test(question) && !/בסיסי|ריטריט|סדנ/.test(question)) return course.doc;
  }
  if (!hits.length) return null;
  const top = hits[0];
  if (top.titleHits < 2 && top.score < 9) return null;
  return top.doc;
}

export type DetailResult = { text: string; doc: KnowledgeDoc; missing: string[] };

/** A detail answer quoted from the matching page, or null when the question is not a detail question or nothing matches. */
export function detailAnswer(question: string, locale: ChatLocale = "he"): DetailResult | null {
  const lookup = locale === "en" ? expandEnglishQuery(question) : question;
  const aspects = detailAspects(question, locale);
  if (!aspects.length) return null;
  const doc = bestDoc(lookup);
  if (!doc) return null;
  const english = locale === "en" ? englishCopyForPath(doc.url) : null;
  const sourceText = english?.text || doc.text;
  const all = sentences(sourceText);
  const lines: string[] = [];
  const missing: string[] = [];
  const facts = (locale === "en" ? english?.facts : doc.facts) || doc.facts || "";
  const EN_SENTENCE: Record<Aspect, RegExp> = {
    dives: /\bdives?\b|\b\d+ dives?\b/i,
    duration: /\bdays?\b|\bhours?\b|\blasts?\b/i,
    prereq: /\b(?:licence|license|certified|prerequisite|requirement|experience|suitable)\b/i,
    includes: /\b(?:include[sd]?|included|provided)\b/i,
    age: /\bage\b|\bfrom age\b/i,
  };
  for (const key of aspects) {
    const spec = ASPECTS.find(a => a.key === key)!;
    const part: string[] = [];
    const sentenceRe = locale === "en" ? EN_SENTENCE[key] : spec.sentence;
    if (facts && (key === "dives" || key === "duration")) {
      const bits = facts.split(";").map(b => b.trim()).filter(b => sentenceRe.test(b) || spec.sentence.test(b) || (key === "dives" && /צליל|dive/i.test(b)));
      if (bits.length) part.push(bits.join(", "));
    }
    const limit = part.length ? 2 : 3;
    for (const s of all) {
      if (part.length >= limit) break;
      // Skip headings and questions.
      if (/\?\s*$/.test(s) || (s.length < 70 && /:/.test(s) && !/\d/.test(s))) continue;
      if (!sentenceRe.test(s) && !(locale === "en" && spec.sentence.test(s))) continue;
      if (part.some(p => p.includes(s) || s.includes(p))) continue;
      if (lines.some(l => l.includes(s))) continue;
      part.push(s);
    }
    if (key === "includes") {
      // Sections like "מה הוא כולל?" list items without the word "כולל"; take the sentences that follow.
      const flat = sourceText.replace(/\s+/g, " ");
      const at = locale === "en" ? flat.search(/what(?:'s| is) included|includes\??/i) : flat.search(/מה (?:הוא |היא )?כולל\??|מה כלול/);
      if (at >= 0) {
        const tail = flat.slice(at).replace(/^[^?]*\?\s*/, "");
        for (const s of sentences(tail).slice(0, 4)) if (!part.some(p => p.includes(s))) part.push(s);
      }
    }
    const label = locale === "en" ? EN_LABEL[key] : spec.label;
    if (part.length) lines.push(label + ": " + part.join(" "));
    else missing.push(label);
  }
  const title = ((locale === "en" ? english?.title : null) ?? doc.title).replace(/[?:]+$/, "");
  const price = doc.price ? (locale === "en" ? "Price: " + doc.price.replace(/זכאי הנחה/g, "Discount eligible") + "." : "מחיר: " + ltr(doc.price) + ".") : "";
  if (!lines.length) {
    // Nothing specific found: fall back to the regular site answer.
    return null;
  }
  const tail = missing.length
    ? locale === "en"
      ? "\nI did not find these details written on the site (" + missing.join(", ") + ")."
      : "\nאת הפרטים האלה (" + missing.join(", ") + ") לא מצאתי כתובים באתר."
    : "";
  return { doc, missing, text: title + ":\n" + lines.map(l => "• " + l).join("\n") + (price ? "\n" + price : "") + tail };
}
