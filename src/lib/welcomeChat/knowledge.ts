/**
 * Knowledge base for free-form welcome-chat answers.
 *
 * Built only from content the 054 site already publishes: the Deep Siam diving catalog
 * (/deepsiam), the public attractions catalog (/c/<token>/...), the /lodging page and its FAQ.
 * No database prices (agent/client prices), no login-only data. Live dive availability is
 * added separately from the read-only public SCUBACLOUD pages.
 *
 * The index is rebuilt in memory at most every REFRESH_MS, so edits that arrive with a deploy
 * or a catalog refresh are picked up without a restart.
 */
import {
  PRODUCTS as DS_PRODUCTS,
  CATALOG as DS_CATALOG,
  discountPriceOf,
  fmtDiscountPrice,
} from "@/app/(content)/deepsiam/catalog";
import { PRODUCTS as ATTRACTION_PRODUCTS, INFO, CATALOG_SHARE_TOKEN } from "@/app/(content)/sochnim/catalog";
import { suites, centralParkStays, extraPrivateStays, diverStays, LODGING_FAQS } from "@/lib/lodgingSite";

export type KnowledgeDoc = {
  id: string;
  section: "צלילה" | "אטרקציות" | "לינה" | "מידע";
  title: string;
  price: string | null;
  text: string;
  url: string;
  /** Lower-cased searchable fields, prepared once. */
  titleTokens: string[];
  textTokens: string[];
};

const REFRESH_MS = 30 * 60 * 1000;
const MAX_TEXT = 1400;

type Block = { t: string; text: string };

const clean = (text: string | null | undefined) => (text ?? "").replace(/\s+/g, " ").trim();

function blocksText(blocks: Block[] | undefined): string {
  const seen = new Set<string>();
  const out: string[] = [];
  for (const b of blocks ?? []) {
    const t = clean(b.text);
    if (!t || t === "למידע המלא" || seen.has(t)) continue;
    seen.add(t);
    out.push(t);
  }
  return out.join(" ");
}

function clip(text: string, max = MAX_TEXT): string {
  return text.length <= max ? text : `${text.slice(0, max - 1).trim()}…`;
}

const STOP = new Set([
  "את", "של", "על", "עם", "זה", "זו", "יש", "מה", "מי", "איך", "כמה", "אני", "לי", "לכם", "שלכם", "האם",
  "או", "גם", "כל", "לא", "כן", "אם", "כי", "אפשר", "רוצה", "רוצים", "בבקשה", "שלום", "היי", "אתם",
  "the", "and", "for", "you", "are",
  "מחר", "היום", "מחרתיים", "אתמול", "עכשיו", "שעה", "איפה", "למה", "מתי", "איזה", "אילו",
  "רוצים", "אשמח", "תודה", "בבקשה", "אפשרות", "לדעת", "לשאול",
]);

export function tokenize(text: string): string[] {
  return text
    .toLowerCase()
    .replace(/['"`׳״’‘”“]/g, "")
    .split(/[^\p{L}\p{N}]+/u)
    .map(t => t.trim())
    .filter(t => t.length >= 2 && !STOP.has(t));
}

/** Hebrew prefixes (ו ה ב ל כ מ ש) make exact token matches miss; compare stems loosely. */
function stem(token: string): string {
  let t = token;
  for (let i = 0; i < 2 && t.length > 3 && /^[והבלכמש]/.test(t); i += 1) t = t.slice(1);
  return t;
}

function money(price: string | null | undefined): string | null {
  const p = clean(price);
  return p ? p.replace(/\.00$/, "") : null;
}

function attractionUrl(path: string): string {
  return path.startsWith("/sochnim/") ? `/c/${CATALOG_SHARE_TOKEN}${path.slice("/sochnim".length)}` : path;
}

function makeDoc(doc: Omit<KnowledgeDoc, "titleTokens" | "textTokens">): KnowledgeDoc {
  return {
    ...doc,
    titleTokens: tokenize(doc.title).map(stem),
    textTokens: tokenize(`${doc.price ?? ""} ${doc.text}`).map(stem),
  };
}

function buildDocs(): KnowledgeDoc[] {
  const docs: KnowledgeDoc[] = [];

  for (const p of DS_PRODUCTS) {
    if (/מיטל|איזנברג/.test(p.name)) continue;
    const discount = discountPriceOf(p.price, p.id);
    const base = money(p.price);
    const price = base ? `${base}${discount != null ? ` (זכאי הנחה ${fmtDiscountPrice(discount)})` : ""}` : null;
    const text = clip([clean(p.short), blocksText(p.content as Block[])].filter(Boolean).join(" "));
    docs.push(makeDoc({ id: `ds-${p.id}`, section: "צלילה", title: clean(p.name), price, text, url: p.path }));
  }
  for (const c of Object.values(DS_CATALOG.categories ?? {})) {
    if (c.missing || !c.title) continue;
    const text = blocksText(c.intro as Block[] | undefined);
    if (!text) continue;
    docs.push(makeDoc({ id: `dsc-${c.path}`, section: "צלילה", title: clean(c.title), price: null, text: clip(text), url: c.path }));
  }

  for (const p of ATTRACTION_PRODUCTS) {
    if (/מיטל|איזנברג/.test(p.name)) continue;
    const qa = (p.qa ?? []).map(item => `${clean(item.q)} ${blocksText(item.a as Block[])}`).join(" ");
    const specs = (p.specs ?? []).map(s => `${clean(s.label)}: ${clean(s.value)}`).join("; ");
    const text = clip([clean(p.short), specs, blocksText(p.content as Block[]), qa].filter(Boolean).join(" "));
    docs.push(
      makeDoc({
        id: `at-${p.id}`,
        section: "אטרקציות",
        title: clean(p.name),
        price: money(p.price) ?? clean(p.priceLevel) ?? null,
        text,
        url: attractionUrl(p.path),
      }),
    );
  }
  for (const info of INFO) {
    const text = clip(blocksText(info.content as Block[]));
    if (!text) continue;
    docs.push(makeDoc({ id: `info-${info.id}`, section: "מידע", title: clean(info.title), price: null, text, url: attractionUrl(info.path) }));
  }

  const stays = [...suites(), ...centralParkStays(), ...extraPrivateStays(), ...diverStays()];
  for (const s of stays) {
    const prices = s.priceLines.map(l => `${l.label}: ${l.value}`).join(", ");
    const text = clip([s.guests, s.summary, ...s.bullets, s.priceNote].filter(Boolean).join(". "));
    docs.push(makeDoc({ id: `stay-${s.id}`, section: "לינה", title: clean(s.name), price: prices || null, text, url: "/lodging" }));
  }
  LODGING_FAQS.forEach((f, i) => {
    docs.push(makeDoc({ id: `lodging-faq-${i}`, section: "לינה", title: f.q, price: null, text: f.a, url: "/lodging" }));
  });
  return docs;
}

let cached: { at: number; docs: KnowledgeDoc[] } | null = null;

export function knowledgeDocs(now = Date.now()): KnowledgeDoc[] {
  if (!cached || now - cached.at > REFRESH_MS) cached = { at: now, docs: buildDocs() };
  return cached.docs;
}

export type KnowledgeHit = { doc: KnowledgeDoc; score: number; titleHits: number };

/** Rank site pages for a visitor question. Title matches weigh most. */
export function searchKnowledge(question: string, limit = 6): KnowledgeHit[] {
  const q = Array.from(new Set(tokenize(question).map(stem)));
  if (!q.length) return [];
  const hits: KnowledgeHit[] = [];
  for (const doc of knowledgeDocs()) {
    let score = 0;
    let titleHits = 0;
    const titleSet = new Set(doc.titleTokens);
    const textCount = new Map<string, number>();
    for (const t of doc.textTokens) textCount.set(t, (textCount.get(t) ?? 0) + 1);
    for (const term of q) {
      if (titleSet.has(term)) {
        score += 6;
        titleHits += 1;
      } else if (Array.from(titleSet).some(t => t.length >= 3 && term.length >= 3 && (t.startsWith(term) || term.startsWith(t)))) {
        score += 3;
        titleHits += 1;
      }
      const n = textCount.get(term) ?? 0;
      if (n) score += Math.min(3, 1 + Math.log2(n));
    }
    // Prefer pages whose title matches most of the question.
    if (titleHits) score += (titleHits / q.length) * 4;
    if (score > 0) hits.push({ doc, score, titleHits });
  }
  return hits.sort((a, b) => b.score - a.score).slice(0, limit);
}

/** Compact block of site facts for the model prompt. */
export function knowledgeContext(question: string, limit = 8, budget = 9000): string {
  const hits = searchKnowledge(question, limit);
  const parts: string[] = [];
  let used = 0;
  for (const { doc } of hits) {
    const line = `[${doc.section}] ${doc.title}${doc.price ? ` | מחיר: ${doc.price}` : ""} | ${doc.url}\n${clip(doc.text, 1100)}`;
    if (used + line.length > budget) break;
    parts.push(line);
    used += line.length;
  }
  return parts.join("\n\n");
}
