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
  HOME_SEO as DS_HOME_SEO,
  discountPriceOf,
  fmtDiscountPrice,
} from "@/app/(content)/deepsiam/catalog";
// Original published product texts (copied from the catalog before the SEO rewrite replaces them in memory).
import dsRaw from "./data/deepsiamOriginalText.json";
import { GEAR_PATH, GEAR_DESCRIPTION, GEAR_GROUPS, GEAR_FAQS, gearCards, groupPath, groupTitle, groupDescription } from "@/lib/gearSite";
import { courseFactsOf } from "@/app/(content)/deepsiam/CourseFacts";
import {
  PRODUCTS as ATTRACTION_PRODUCTS,
  INFO,
  CATALOG as AT_CATALOG,
  HOME_SEO as AT_HOME_SEO,
} from "@/app/(content)/sochnim/catalog";
import { suites, centralParkStays, extraPrivateStays, diverStays, LODGING_FAQS, LODGING_DESCRIPTION } from "@/lib/lodgingSite";
import { APPROVED_FACTS, CALL_FACTS } from "./ownerFacts";
import { lastDivePrompt, REFRESHER_URLS } from "./lastDive";
import { diveSitePrompt } from "./diveSite";
import { STAR12_PACKAGES_TEXT, star12GoldUrl } from "./packages/star12Packages";
import { isJeepProduct, jeepConsumerPrice, rewriteJeepPriceCopy } from "./jeepPrice";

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
  /** Deep Siam catalog product id, for booking links. */
  productId?: string;
  /** Key facts shown on the product page (duration, number of training dives...). */
  facts?: string;
};

const REFRESH_MS = 30 * 60 * 1000;
const MAX_TEXT = 6000;

type Block = { t: string; text: string };

const clean = (text: string | null | undefined) => (text ?? "").replace(/\s+/g, " ").trim();

const CATALOG_PRODUCT_NAME = (id: string) => clean(DS_CATALOG.products[id]?.name);

function blocksText(blocks: Block[] | undefined): string {
  const seen = new Set<string>();
  const out: string[] = [];
  for (const b of blocks ?? []) {
    const t = clean(b.text);
    if (!t || t === "למידע המלא" || seen.has(t)) continue;
    seen.add(t);
    out.push(t);
  }
  return out.join("\n");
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
  // "ש" is also the first letter of words like שייט, so it is not stripped.
  // Keep the remainder at least 4 letters so roots like לילה are not cut to ילה.
  for (let i = 0; i < 2 && t.length > 4 && /^[והבלכמ]/.test(t); i += 1) t = t.slice(1);
  return t;
}

/**
 * Loose match for Hebrew plurals/construct forms (צלילה/צלילות): the shorter token must be a prefix of
 * the longer one. A suffix match ("ייט" inside "שייט") is not a match.
 */
function loosePrefix(a: string, b: string): boolean {
  if (a.length < 3 || b.length < 3) return false;
  const [short, long] = a.length <= b.length ? [a, b] : [b, a];
  return long.startsWith(short) && long.length - short.length <= 3;
}

const CLUB_WORDS = /מגה|לאן|עורכי|עורך דין|משטר|שוטר|שוברים|קרנות|צה\W?ל|מילואים|גדנ|מאוחדת|בהצדעה|הסתדרות|ארגון המורים|חיילים/;

function money(price: string | null | undefined): string | null {
  const p = clean(price);
  return p ? p.replace(/\.00$/, "") : null;
}

function attractionUrl(path: string): string {
  return path.startsWith("/sochnim/") ? `/eilat-attractions${path.slice("/sochnim".length)}` : path;
}

const SEARCH_ALIASES: Record<string, string[]> = {
  ניטרוקס: ["נייטרוקס"],
  נייטרוקס: ["ניטרוקס"],
};

function foldToken(token: string): string {
  return token.replace(/יי/g, "י").replace(/וו/g, "ו");
}

/** Original tokens plus folded spellings and catalog aliases (ניטרוקס / נייטרוקס). */
export function expandSearchTokens(tokens: string[]): string[] {
  const out: string[] = [];
  const seen = new Set<string>();
  const add = (term: string) => {
    if (term.length < 2 || seen.has(term)) return;
    seen.add(term);
    out.push(term);
  };
  for (const raw of tokens) {
    add(raw);
    const folded = foldToken(raw);
    add(folded);
    for (const alias of SEARCH_ALIASES[raw] ?? []) add(alias);
    for (const alias of SEARCH_ALIASES[folded] ?? []) add(alias);
  }
  return out;
}

function makeDoc(doc: Omit<KnowledgeDoc, "titleTokens" | "textTokens">): KnowledgeDoc {
  return {
    ...doc,
    titleTokens: expandSearchTokens(tokenize(doc.title).map(stem)),
    textTokens: expandSearchTokens(tokenize(`${doc.price ?? ""} ${doc.text}`).map(stem)),
  };
}

function buildDocs(): KnowledgeDoc[] {
  const docs: KnowledgeDoc[] = [];

  const rawProducts = dsRaw as unknown as Record<string, { content?: Block[]; short?: string }>;
  for (const p of DS_PRODUCTS) {
    if (/מיטל|איזנברג/.test(p.name)) continue;
    if ((p.categories ?? []).some(c => c.includes("meytaleizenberg"))) continue;
    const discount = discountPriceOf(p.price, p.id);
    const base = money(p.price);
    const price = base ? `${base}${discount != null ? `, לזכאי הנחה ${fmtDiscountPrice(discount)}` : ""}` : null;
    const facts = courseFactsOf(p.id).map(f => `${clean(f.title)} (${clean(f.subtitle)})`).join("; ");
    const raw = rawProducts[p.id];
    // The page shows the note, the key-facts tiles and the description. The SEO rewrite shortened many
    // descriptions, so the original published text from the catalog is indexed too.
    const aliases = [
      /נייטרוקס|ניטרוקס|nitrox/i.test(`${p.name} ${p.path}`) ? "ניטרוקס נייטרוקס קורס ניטרוקס" : "",
      /לילה|night/i.test(`${p.name} ${p.path}`) ? "צלילת לילה התמחות לילה" : "",
      /שנירקול|שנורקל/.test(p.name) ? "שנירקול שנורקל" : "",
    ]
      .filter(Boolean)
      .join(" ");
    const text = clip(
      [
        p.note ? clean(p.note) : "",
        facts ? `פרטי הקורס: ${facts}` : "",
        clean(p.short),
        blocksText(p.content as Block[]),
        raw ? clean(raw.short) : "",
        raw ? blocksText(raw.content) : "",
        aliases,
      ]
        .filter(Boolean)
        .join("\n"),
    );
    const built = makeDoc({ id: `ds-${p.id}`, section: "צלילה", title: clean(p.name), price, text, url: p.path, productId: p.id, facts: facts || undefined });
    if (/לילה|night/i.test(`${p.name} ${p.path}`)) {
      built.titleTokens = expandSearchTokens([...built.titleTokens, ...tokenize("צלילת לילה").map(stem)]);
    }
    docs.push(built);
  }
  for (const c of Object.values(DS_CATALOG.categories ?? {})) {
    if (c.missing || !c.title) continue;
    const names = (c.products ?? []).map(id => CATALOG_PRODUCT_NAME(id)).filter(Boolean).slice(0, 60).join(", ");
    const text = [blocksText(c.intro as Block[] | undefined), names ? `בעמוד: ${names}` : ""].filter(Boolean).join(" ");
    if (!text) continue;
    docs.push(makeDoc({ id: `dsc-${c.path}`, section: "צלילה", title: clean(c.title), price: null, text: clip(text), url: c.path }));
  }

  for (const p of ATTRACTION_PRODUCTS) {
    if (/מיטל|איזנברג/.test(p.name)) continue;
    const qa = (p.qa ?? []).map(item => `${clean(item.q)} ${blocksText(item.a as Block[])}`).join(" ");
    const specs = (p.specs ?? []).map(s => `${clean(s.label)}: ${clean(s.value)}`).join("; ");
    const aliases = [
      /שנירקול|שנורקל/.test(p.name) ? "שנירקול שנורקל" : "",
      /ג.?יפ/.test(p.name) ? "טיול גיפים גיפ" : "",
    ]
      .filter(Boolean)
      .join(" ");
    const seoIntro = (p.seo?.intro ?? []).map(block => clean(block.text)).join(" ");
    const published = [clean(p.short), specs, blocksText(p.content as Block[]), qa, p.seo?.metaDescription ?? "", seoIntro, aliases].filter(Boolean).join("\n");
    const jeep = isJeepProduct(`${p.name} ${p.path} ${p.id}`);
    const text = clip(jeep ? rewriteJeepPriceCopy(published) : published);
    const rawPrice = money(p.price) ?? clean(p.priceLevel) ?? null;
    const consumerJeep = jeep ? jeepConsumerPrice(p.id) ?? jeepConsumerPrice(p.path) : null;
    const labeled = consumerJeep
      ?? (rawPrice && /לאדם/.test(`${p.seo?.metaDescription ?? ""} ${p.priceLevel ?? ""} ${published}`) && !/לאדם/.test(rawPrice)
        ? `${rawPrice} לאדם`
        : rawPrice);
    docs.push(
      makeDoc({
        id: `at-${p.id}`,
        section: "אטרקציות",
        title: clean(p.name),
        price: labeled,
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
    const href = s.detailHref || `/lodging#${s.anchor}`;
    docs.push(makeDoc({ id: `stay-${s.id}`, section: "לינה", title: clean(s.name), price: prices || null, text, url: href }));
  }
  docs.push(
    makeDoc({
      id: "lodging-home",
      section: "לינה",
      title: "לינה באילת",
      price: null,
      text: LODGING_DESCRIPTION,
      url: "/lodging",
    }),
  );
  LODGING_FAQS.forEach((f, i) => {
    docs.push(makeDoc({ id: `lodging-faq-${i}`, section: "לינה", title: f.q, price: null, text: f.a, url: "/lodging" }));
  });
  // Deep Siam home (/deepsiam) and attraction category pages (/c/<token>/<category>).
  {
    const text = clip([DS_HOME_SEO.metaDescription, blocksText(DS_HOME_SEO.intro as Block[] | undefined)].filter(Boolean).join(" "));
    docs.push(makeDoc({ id: "ds-home", section: "צלילה", title: clean(DS_HOME_SEO.h1 || "מועדון צלילה דיפ סיאם"), price: null, text, url: "/deepsiam" }));
  }
  for (const c of Object.values(AT_CATALOG.categories ?? {})) {
    if (!c.title || /for-agents/.test(c.path) || c.path === "/sochnim/accommodation-in-eilat") continue;
    const names = (c.products ?? []).map(id => AT_CATALOG.products[id]?.name).filter(Boolean).slice(0, 40).join(", ");
    const text = clip([c.seo?.metaDescription, blocksText(c.intro as Block[] | undefined), c.seo?.intro ? blocksText(c.seo.intro as Block[]) : "", names ? `בעמוד: ${names}` : ""].filter(Boolean).join(" "));
    if (!text) continue;
    docs.push(makeDoc({ id: `atc-${c.path}`, section: "אטרקציות", title: clean(c.title), price: null, text, url: attractionUrl(c.path) }));
  }
  {
    const text = clip([AT_HOME_SEO.metaDescription, AT_HOME_SEO.intro ? blocksText(AT_HOME_SEO.intro as Block[]) : ""].filter(Boolean).join(" "));
    docs.push(makeDoc({ id: "at-home", section: "אטרקציות", title: clean(AT_HOME_SEO.h1 || "אטרקציות באילת"), price: null, text, url: "/eilat-attractions" }));
  }
  docs.push(
    makeDoc({
      id: "at-consumer-prices",
      section: "אטרקציות",
      title: "מחירון אטרקציות באילת לצרכן",
      price: null,
      text: "מחירון אטרקציות באילת, ים, מדבר ולינה, מחירים לצרכן. כאן מרוכזים המחירים לצרכן של האטרקציות בקטלוג, לפי מדורים: אטרקציות ימיות, אטרקציות מדבר ועוד. הפירוט אם המחיר הוא לאדם, לקבוצה או לחבילה נמצא בעמוד הפעילות.",
      url: "/eilat-attractions/consumer-prices",
    }),
  );
  // The 054 home page (/) and the lodging booking page.
  docs.push(
    makeDoc({
      id: "owner-facts",
      section: "מידע",
      title: "עובדות מאושרות לצלילה, רענון, שנורקלינג ותצפית כוכבים",
      price: null,
      text: [...APPROVED_FACTS, ...CALL_FACTS].join(" "),
      url: "/",
    }),
  );
  docs.push(
    makeDoc({
      id: "last-dive-refresher",
      section: "צלילה",
      title: "צלילה אחרונה ורענון לפי החוק",
      price: null,
      text: lastDivePrompt(),
      url: REFRESHER_URLS.category.replace("https://www.0542444505.com", ""),
    }),
  );
  docs.push(
    makeDoc({
      id: "where-we-dive",
      section: "צלילה",
      title: "לאן צוללים ועומקי הצלילה ביום",
      price: null,
      text: diveSitePrompt(),
      url: "/deepsiam",
    }),
  );
  docs.push(
    makeDoc({
      id: "cancellation-policy",
      section: "מידע",
      title: "תנאי ביטול",
      price: null,
      text: "מדיניות ביטולים ושינויים לדיפ תיירות מדבר וים, אטרקציות באילת ולינה. הודעת ביטול בטלפון 054-2444505, בדלפק בחוף אלמוג, או בדוא״ל. בפעילויות יומיות ללקוח פרטי: מעל 48 שעות בלי דמי ביטול, בין 24 ל-48 שעות 50%, פחות מ-24 שעות או אי הגעה חיוב מלא. קורסי צלילה: בחלון החוקי עד 5% או 100 ₪, מעל 7 ימי עסקים 200 ₪, בין 3 ל-7 ימים 50%, פחות מ-72 שעות חיוב מלא. קבוצות: מעל 21 ימים בלי דמי ביטול, בין 14 ל-21 ימים 25%, בין 7 ל-14 ימים 50%, פחות מ-7 ימים חיוב מלא. ברקפת ובאגס ביטול בלי חיוב עד שבוע לפני ההגעה, ובחגים ובעונות שיא עד 10 ימים. בליבו: סנטרל פארק עד 7 ימים לפני הצ'ק-אין, והדירות הפרטיות עד 5 ימים. התנאים המלאים: https://www.0542444505.com/cancellation-policy",
      url: "/cancellation-policy",
    }),
  );
  docs.push(
    makeDoc({
      id: "home",
      section: "מידע",
      title: "אטרקציות באילת 360 ומועדון צלילה דיפ סיאם",
      price: null,
      text: "עמוד הבית של אתר 054. אתר הצלילה: מועדון צלילה דיפ סיאם, צלילת היכרות באילת, קורס צלילה באילת, צלילה מודרכת, צלילת רענון, השכרת ציוד צלילה, שנורקלינג באילת. אתר האטרקציות: אטרקציות באילת, טיול ג'יפים באילת, ספורט ימי באילת, שייט ביאכטה, אופנוע ים, אטרקציות למשפחה, יום גיבוש באילת. אתר הלינה: לינה באילת, יחידות אירוח באילת, סוויטות למשפחות, לינה לזוגות באילת, לינה לצוללים, הזמנת לינה אונליין. טלפון 054-2444505.",
      url: "/",
    }),
  );
  docs.push(
    makeDoc({
      id: "lodging-booking",
      section: "לינה",
      title: "הזמנת לינה באילת",
      price: null,
      text: "בוחרים תאריכים ואורחים, בוחרים יחידה ושולחים בקשת הזמנה, הכול כאן באתר. הצוות חוזר אליכם לאישור סופי. הזמינות תאושר סופית מול המועדון. מחירי לינת הצוללים הם מחירי האתר; ללינה פרטית אין מחיר שמוצג כאן.",
      url: "/deepsiam/lodging-booking",
    }),
  );
  docs.push(
    makeDoc({
      id: "star12-packages",
      section: "צלילה",
      title: "חבילות קורס צלילה כוכב 1+2 זהב וחיסכון",
      price: null,
      text: STAR12_PACKAGES_TEXT,
      url: (star12GoldUrl() ?? "/deepsiam/diving-school/basic-courses/ow-aa").replace("https://www.0542444505.com", ""),
    }),
  );
  docs.push(
    makeDoc({
      id: "course-calendar",
      section: "צלילה",
      title: "יומן קורסים ופעילות",
      price: null,
      text: "יומן הקורסים של Deep Siam בחוף אלמוג, אילת: לוחצים על יום כדי לראות מה קורה בו, ועל קורס כדי לראות פרטים ולהירשם. שעות, מקומות ומחירים עדכניים ביומן הפעילות.",
      url: "/deepsiam/calendar",
    }),
  );
  // The diving-equipment category (/diving-equipment) and its group pages.
  docs.push(
    makeDoc({
      id: "gear-home",
      section: "צלילה",
      title: "ציוד צלילה",
      price: null,
      text: clip([GEAR_DESCRIPTION, "קבוצות: " + GEAR_GROUPS.map(g => g.title).join(", "), ...GEAR_FAQS.map(f => f.q + " " + f.a)].join("\n")),
      url: GEAR_PATH,
    }),
  );
  for (const g of GEAR_GROUPS) {
    const cards = gearCards(g);
    const items = cards.map(c => c.name.trim() + (c.price ? " " + c.price : "") + (c.discount ? " (זכאי הנחה " + c.discount + ")" : "")).join("; ");
    docs.push(
      makeDoc({
        id: "gear-" + g.slug,
        section: "צלילה",
        title: clean(g.rental ? "השכרת ציוד צלילה" : groupTitle(g).split("|")[0]),
        price: null,
        text: clip([g.title, g.blurb, groupDescription(g), items ? "מוצרים ומחירים: " + items : ""].filter(Boolean).join("\n"), 14000),
        url: groupPath(g),
      }),
    );
  }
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
  const q = Array.from(new Set(expandSearchTokens(tokenize(question).map(stem))));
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
      } else if (Array.from(titleSet).some(t => loosePrefix(t, term))) {
        score += 3;
        titleHits += 1;
      }
      const n = textCount.get(term) ?? 0;
      if (n) score += Math.min(3, 1 + Math.log2(n));
    }
    // Prefer pages whose title matches most of the question.
    if (titleHits) score += (titleHits / q.length) * 4;
    // Consumer-club prices (Mega Lean, lawyers, police...) only when the visitor mentions that club.
    if (/\/cosumer-clubs\//.test(doc.url) && !CLUB_WORDS.test(question)) score *= 0.6;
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
