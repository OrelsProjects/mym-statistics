/**
 * Detail answers from the 054 site content: number of dives, duration, prerequisites, what's included.
 * Extractive: every sentence is quoted from the matched site page (or its published source text), never invented.
 */
import { searchKnowledge, type KnowledgeDoc, type KnowledgeHit } from "./knowledge";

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

export function detailAspects(question: string): Aspect[] {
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
export function detailAnswer(question: string): DetailResult | null {
  const aspects = detailAspects(question);
  if (!aspects.length) return null;
  const doc = bestDoc(question);
  if (!doc) return null;
  const all = sentences(doc.text);
  const lines: string[] = [];
  const missing: string[] = [];
  const facts = doc.facts ?? "";
  for (const key of aspects) {
    const spec = ASPECTS.find(a => a.key === key)!;
    const part: string[] = [];
    if (facts && (key === "dives" || key === "duration")) {
      const bits = facts.split(";").map(b => b.trim()).filter(b => spec.sentence.test(b) || (key === "dives" && /צליל/.test(b)));
      if (bits.length) part.push(bits.join(", "));
    }
    const limit = part.length ? 2 : 3;
    for (const s of all) {
      if (part.length >= limit) break;
      // Skip headings and questions.
      if (/\?\s*$/.test(s) || (s.length < 70 && /:/.test(s) && !/\d/.test(s))) continue;
      if (!spec.sentence.test(s)) continue;
      if (part.some(p => p.includes(s) || s.includes(p))) continue;
      if (lines.some(l => l.includes(s))) continue;
      part.push(s);
    }
    if (key === "includes") {
      // Sections like "מה הוא כולל?" list items without the word "כולל"; take the sentences that follow.
      const flat = doc.text.replace(/\s+/g, " ");
      const at = flat.search(/מה (?:הוא |היא )?כולל\??|מה כלול/);
      if (at >= 0) {
        const tail = flat.slice(at).replace(/^[^?]*\?\s*/, "");
        for (const s of sentences(tail).slice(0, 4)) if (!part.some(p => p.includes(s))) part.push(s);
      }
    }
    if (part.length) lines.push(spec.label + ": " + part.join(" "));
    else missing.push(spec.label);
  }
  const title = doc.title.replace(/[?:]+$/, "");
  const price = doc.price ? "מחיר: " + ltr(doc.price) + "." : "";
  if (!lines.length) {
    // Nothing specific found: fall back to the regular site answer.
    return null;
  }
  const tail = missing.length ? "\nאת הפרטים האלה (" + missing.join(", ") + ") לא מצאתי כתובים באתר." : "";
  return { doc, missing, text: title + ":\n" + lines.map(l => "• " + l).join("\n") + (price ? "\n" + price : "") + tail };
}
