/**
 * Lightweight Hebrew-aware retrieval over the public 054 site index.
 * Built in memory from knowledgeDocs(); no external vector database.
 */
import { knowledgeDocs, tokenize, type KnowledgeDoc } from "./knowledge";

export const SITE_ORIGIN = "https://www.0542444505.com";

const K1 = 1.2;
const B = 0.75;
const TITLE_BOOST = 3;

const ALIASES: Record<string, string[]> = {
  ניטרוקס: ["נייטרוקס"],
  נייטרוקס: ["ניטרוקס"],
  גיפ: ["גיפים"],
  גיפים: ["גיפ"],
  שנורקל: ["שנירקול", "שנורקלינג"],
  שנירקול: ["שנורקל", "שנורקלינג"],
  שנורקלינג: ["שנורקל", "שנירקול"],
};

export type RetrievedSnippet = {
  id: string;
  title: string;
  url: string;
  path: string;
  price: string | null;
  snippet: string;
  score: number;
  section: KnowledgeDoc["section"];
};

type IndexedDoc = {
  doc: KnowledgeDoc;
  tf: Map<string, number>;
  title: Set<string>;
  len: number;
};

type Index = {
  docs: IndexedDoc[];
  df: Map<string, number>;
  avgLen: number;
  at: number;
};

let cached: Index | null = null;

export function publicUrl(path: string): string {
  if (/^https?:\/\//.test(path)) return path;
  return SITE_ORIGIN + (path.startsWith("/") ? path : `/${path}`);
}

function fold(token: string): string {
  return token.replace(/יי/g, "י").replace(/וו/g, "ו");
}

/** Strip Hebrew prefixes ה/ו/ב/ל/מ/כ, and ש when a second prefix follows (שהקורס). */
export function stripHebrewPrefix(token: string): string {
  let t = token;
  for (let i = 0; i < 2 && t.length > 4; i += 1) {
    if (/^[והבלכמ]/.test(t) && t.length - 1 >= 4) {
      t = t.slice(1);
      continue;
    }
    if (t.startsWith("ש") && t.length > 5 && /^[והבלכמ]/.test(t.slice(1))) {
      t = t.slice(1);
      continue;
    }
    break;
  }
  return t;
}

function addTerm(out: string[], seen: Set<string>, term: string) {
  if (term.length < 2 || seen.has(term)) return;
  seen.add(term);
  out.push(term);
}

/** Query/document terms: original tokens, folded spellings, aliases, and prefix-stripped forms. */
export function searchTerms(text: string): string[] {
  const out: string[] = [];
  const seen = new Set<string>();
  for (const raw of tokenize(text)) {
    const folded = fold(raw);
    const variants = [raw, folded, stripHebrewPrefix(raw), stripHebrewPrefix(folded)];
    for (const variant of variants) {
      addTerm(out, seen, variant);
      for (const alias of ALIASES[variant] ?? []) addTerm(out, seen, alias);
      const foldedAlias = fold(variant);
      for (const alias of ALIASES[foldedAlias] ?? []) addTerm(out, seen, alias);
    }
  }
  return out;
}

function termsOf(doc: KnowledgeDoc): { tf: Map<string, number>; title: Set<string>; len: number } {
  const tf = new Map<string, number>();
  const title = new Set<string>();
  const bump = (term: string, n: number) => tf.set(term, (tf.get(term) ?? 0) + n);
  for (const term of searchTerms(doc.title)) {
    title.add(term);
    bump(term, TITLE_BOOST);
  }
  for (const term of searchTerms(`${doc.price ?? ""} ${doc.text}`)) bump(term, 1);
  let len = 0;
  tf.forEach(n => {
    len += n;
  });
  return { tf, title, len: Math.max(1, len) };
}

function buildIndex(now = Date.now()): Index {
  const docs = knowledgeDocs(now).map(doc => ({ doc, ...termsOf(doc) }));
  const df = new Map<string, number>();
  let total = 0;
  for (const item of docs) {
    total += item.len;
    item.tf.forEach((_n, term) => df.set(term, (df.get(term) ?? 0) + 1));
  }
  return { docs, df, avgLen: docs.length ? total / docs.length : 1, at: now };
}

function indexNow(): Index {
  const docs = knowledgeDocs();
  if (!cached || cached.docs.length !== docs.length || cached.docs[0]?.doc !== docs[0]) {
    cached = buildIndex();
  }
  return cached;
}

function idf(df: number, n: number): number {
  return Math.log(1 + (n - df + 0.5) / (df + 0.5));
}

function snippetOf(doc: KnowledgeDoc, max = 420): string {
  const text = doc.text.replace(/\s+/g, " ").trim();
  if (text.length <= max) return text;
  const cut = text.slice(0, max);
  const end = Math.max(cut.lastIndexOf(". "), cut.lastIndexOf(" "));
  return `${cut.slice(0, end > 80 ? end : max).trim()}…`;
}

const CLUB_WORDS = /מגה|לאן|עורכי|עורך דין|משטר|שוטר|שוברים|קרנות|צה\W?ל|מילואים|גדנ|מאוחדת|בהצדעה|הסתדרות|ארגון המורים|חיילים/;

/** Rank public site pages for a visitor question with BM25 and title boosts. */
export function retrieveSite(question: string, limit = 8): RetrievedSnippet[] {
  const q = searchTerms(question);
  if (!q.length) return [];
  const index = indexNow();
  const n = index.docs.length;
  const hits: RetrievedSnippet[] = [];
  for (const item of index.docs) {
    let score = 0;
    let titleHits = 0;
    for (const term of q) {
      const tf = item.tf.get(term) ?? 0;
      if (!tf) continue;
      const df = index.df.get(term) ?? 0;
      const denom = tf + K1 * (1 - B + B * (item.len / index.avgLen));
      score += idf(df, n) * ((tf * (K1 + 1)) / denom);
      if (item.title.has(term)) titleHits += 1;
    }
    if (titleHits) score += titleHits * 1.4 + (titleHits / q.length) * 3;
    if (/קורס|התמחו/.test(question) && /קורס|התמחו/.test(item.doc.title)) score += 4;
    if (/קורס/.test(question) && /ניטרוקס|נייטרוקס/.test(question) && /^קורס נייטרוקס$/.test(item.doc.title.trim())) score += 3;
    if (/שנירקול|שנורקל|שנורקלינג/.test(question) && /שנירקול מודרך|סט ציוד שנירקול/.test(item.doc.title)) score += 6;
    if (/שנירקול|שנורקל|שנורקלינג/.test(question) && !/לקנות|בחנות|מסכ/.test(question) && /\/diving-equipment\//.test(item.doc.url)) score *= 0.2;
    if (/צליל/.test(question) && /(?:^|[^\u0590-\u05FF])לילה(?:$|[^\u0590-\u05FF])/.test(question)) {
      const nightTitle = /(?:^|[^\u0590-\u05FF])לילה(?:$|[^\u0590-\u05FF])/.test(item.doc.title) || /night-limited|night-dive/.test(item.doc.url);
      if (nightTitle) score += 12;
      else score *= 0.35;
      if (/night-desert|בחסות החשיכה/.test(`${item.doc.title} ${item.doc.url}`)) score *= 0.2;
    }
    if (/צליל/.test(question) && !/לינה|ללון|סטודיו|רקפת/.test(question) && item.doc.section === "לינה") score *= 0.35;
    if (/\/deepsiam\/equipment\//.test(item.doc.url) && !/ציוד|מסכ|מסיכ|סנפיר|חליפ|קנות|חנות|לקנות/.test(question)) score *= 0.45;
    if (/\/cosumer-clubs\//.test(item.doc.url) && !CLUB_WORDS.test(question)) score *= 0.55;
    if (score <= 0) continue;
    hits.push({
      id: item.doc.id,
      title: item.doc.title,
      path: item.doc.url,
      url: publicUrl(item.doc.url),
      price: item.doc.price,
      snippet: snippetOf(item.doc),
      score,
      section: item.doc.section,
    });
  }
  return hits.sort((a, b) => b.score - a.score).slice(0, limit);
}

/** Compact grounding block for the model: titles, published prices, public 054 URLs, snippets. */
export function retrievalContext(question: string, limit = 8, budget = 9000): string {
  const hits = retrieveSite(question, limit);
  const parts: string[] = [];
  let used = 0;
  for (const hit of hits) {
    const line = `[${hit.section}] ${hit.title}${hit.price ? ` | מחיר: ${hit.price}` : ""} | ${hit.url}\n${hit.snippet}`;
    if (used + line.length > budget) break;
    parts.push(line);
    used += line.length;
  }
  return parts.join("\n\n");
}

const PRODUCTISH = /\/(?:deepsiam|eilat-attractions|lodging|diving-equipment|cancellation-policy)\//;

/** If the model omitted links, append the top retrieved product URLs. */
export function withRetrievedLinks(reply: string, question: string, limit = 3): string {
  if (/https?:\/\/(?:www\.)?0542444505\.com\//.test(reply)) return reply;
  const links = retrieveSite(question, 8)
    .filter(hit => PRODUCTISH.test(hit.url) && (hit.price || /\/(?:deepsiam|eilat-attractions|lodging)\//.test(hit.url)))
    .slice(0, limit);
  if (!links.length) return reply;
  return `${reply}\n${links.map(hit => hit.url).join("\n")}`;
}

function amountOf(price: string): string | null {
  const m = price.replace(/,/g, "").match(/(\d+(?:\.\d+)?)/);
  return m ? m[1] : null;
}

/** If a reply quotes only the discount amount, add the regular catalog price from the snippets. */
export function withRegularPrices(reply: string, question: string): string {
  let out = reply;
  for (const hit of retrieveSite(question, 6)) {
    if (!hit.price || !/לזכאי הנחה|זכאי הנחה/.test(hit.price)) continue;
    const regular = amountOf(hit.price.split("לזכאי")[0] ?? "");
    const discount = amountOf(hit.price.split("לזכאי")[1] ?? "");
    if (!regular || !discount) continue;
    const replyFlat = out.replace(/,/g, "");
    const hasDiscount = replyFlat.includes(discount) || /זכאי הנחה|לזכאי הנחה/.test(out);
    const hasRegular = replyFlat.includes(regular);
    if (hasDiscount && !hasRegular) {
      out += `\n${hit.title}: ${hit.price} ${hit.url}`;
    }
  }
  return out;
}
