/**
 * Rules-path answers from the 054 site content, for questions the built-in intents do not cover.
 * Extractive only: it quotes titles, prices and the opening text of matching site pages, never invents.
 */
import { CLUB_PHONE } from "./copy";
import { searchKnowledge, tokenize, type KnowledgeHit } from "./knowledge";

const ltr = (value: string) => `\u2066${value}\u2069`;

export const SITE_UNKNOWN =
  `את זה לא מצאתי במידע של האתר, ואני לא רוצה לנחש. אפשר לשאול אותי על צלילות, קורסים, ציוד, אטרקציות, טיולים ולינה באילת, או להתקשר ל-${CLUB_PHONE}.`;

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
export function siteAnswer(question: string): string | null {
  if (OFF_TOPIC.test(question)) return null;
  const terms = new Set(tokenize(question)).size;
  const hits = searchKnowledge(question, 8);
  const good = hits.filter(hit => strong(hit, terms));
  if (!good.length) return null;
  const wantsPrice = /כמה|מחיר|עולה|עלות|עולים/.test(question);
  const top = good[0];
  const related = good.slice(1).filter(hit => hit.score >= top.score * 0.75).slice(0, 3);

  if (related.length >= 1 && (wantsPrice || related.length >= 2)) {
    const lines = [top, ...related].map(({ doc }) =>
      `• ${doc.title}${doc.price ? `: ${ltr(doc.price)}` : ""}`,
    );
    return `זה מה שמצאתי באתר:\n${lines.join("\n")}\nלפרטים נוספים אפשר לשאול על פריט מסוים, או להתקשר ל-${CLUB_PHONE}.`;
  }

  const { doc } = top;
  const price = doc.price ? ` מחיר: ${ltr(doc.price)}.` : wantsPrice ? " לא מופיע באתר מחיר לפריט הזה." : "";
  const title = doc.title.replace(/[?:]+$/, "");
  return `${title}${doc.id.startsWith("lodging-faq-") ? "?" : ":"} ${excerpt(doc.text)}${price} לפרטים נוספים או להזמנה: ${CLUB_PHONE}.`;
}
