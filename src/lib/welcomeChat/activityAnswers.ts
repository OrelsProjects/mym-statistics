/**
 * Deterministic jeep-duration and snorkeling-activity answers.
 * Prices and links come only from the public attractions catalog and the masks shop page.
 */
import { PRODUCTS as ATTRACTION_PRODUCTS } from "@/app/(content)/sochnim/catalog";

const SITE = "https://www.0542444505.com";
const MASKS_URL = `${SITE}/diving-equipment/masks`;

const JEEP = /ג['׳']?יפ/;
const SNORKEL = /שנורקל|שנירקול|שנורקלינג|שנירקלינג/;
const SNORKEL_SHOP = /לקנות|קנייה|קניה|בחנות|למכירה|מסכ(?:ה|ות)|ציוד צלילה/;
const SNORKEL_RENT = /השכר|להשכיר|לשכור|משכיר|שוכר|השאל/;

const JEEP_PATHS = {
  hour: "/sochnim/one-hour-jeep-tour-in-eilat",
  ninety: "/sochnim/jeep-tour-eilat-90-min",
  four: "/sochnim/jeep-tour-eilat-4-hours",
  full: "/sochnim/jeep-tour-eilat-full-day",
  red: "/sochnim/red-canyon-jeep-hike",
  live: "/sochnim/jeep-tour-with-live-bar",
  flamingo: "/sochnim/jeep-tour-flamingo-pools-arava",
  timna: "/sochnim/jeep-tour-timna-park",
} as const;

const SNORKEL_PATHS = {
  gear: "/sochnim/snorkel-gear-set",
  small: "/sochnim/guided-snorkeling-0-10-participants",
  mid: "/sochnim/guided-snorkeling-11-40-participants",
  large: "/sochnim/guided-snorkeling-for-over-40-participants",
} as const;

type CatalogItem = { name: string; price: string; url: string };

const norm = (text: string) =>
  text.toLowerCase().replace(/['"`׳״’‘”“]/g, "").replace(/[־–—]/g, "-").replace(/\s+/g, " ").trim();

function attractionUrl(path: string): string {
  const clean = path.startsWith("/sochnim/") ? `/eilat-attractions${path.slice("/sochnim".length)}` : path;
  return SITE + clean;
}

function money(price: string | null | undefined): string | null {
  const p = (price ?? "").replace(/\.00$/, "").trim();
  return p || null;
}

function catalogItem(path: string): CatalogItem | null {
  const product = ATTRACTION_PRODUCTS.find(item => item.path === path);
  const price = money(product?.price);
  if (!product || !price) return null;
  return { name: product.name.replace(/\s+/g, " ").trim(), price, url: attractionUrl(product.path) };
}

function line(item: CatalogItem, extra = ""): string {
  return `• ${item.name}: ${item.price}${extra}\n${item.url}`;
}

/** Duration named in a jeep question, or null when no duration was asked. */
export function jeepAskedDuration(question: string): string | null {
  const q = norm(question);
  if (!JEEP.test(q)) return null;
  if (/שעה וחצי|90 דק|תשעים דק/.test(q)) return "90m";
  if (/יום שלם|יום מלא/.test(q)) return "full";
  if (/שעתיים|שתי שעות|(?:^|[^\d])2 שעות/.test(q)) return "2h";
  if (/שלוש שעות|(?:^|[^\d])3 שעות/.test(q)) return "3h";
  if (/ארבע שעות|(?:^|[^\d])4 שעות/.test(q)) return "4h";
  if (/חמש שעות|(?:^|[^\d])5 שעות/.test(q)) return "5h";
  if (/שעה אחת|(?:^|[^\d])1 שעה|(?:של |^)שעה(?:$|[^\u0590-\u05FFו])/.test(q)) return "1h";
  const hours = q.match(/(?:^|[^\d])(\d+)\s*שעות/);
  if (hours) return `${hours[1]}h`;
  return null;
}

function durationLabel(key: string): string {
  if (key === "90m") return "שעה וחצי";
  if (key === "full") return "יום שלם";
  if (key === "1h") return "שעה";
  if (key === "2h") return "שעתיים";
  if (key === "3h") return "שלוש שעות";
  if (key === "4h") return "ארבע שעות";
  if (key === "5h") return "חמש שעות";
  const hours = key.match(/^(\d+)h$/);
  return hours ? `${hours[1]} שעות` : key;
}

function closestJeepLines(): string {
  const ninety = catalogItem(JEEP_PATHS.ninety);
  const four = catalogItem(JEEP_PATHS.four);
  return [ninety, four].filter((item): item is CatalogItem => Boolean(item)).map(item => line(item)).join("\n");
}

function matchingJeepItem(duration: string): CatalogItem | null {
  if (duration === "1h") return catalogItem(JEEP_PATHS.hour);
  if (duration === "90m") return catalogItem(JEEP_PATHS.ninety);
  if (duration === "4h") return catalogItem(JEEP_PATHS.four);
  if (duration === "full") return catalogItem(JEEP_PATHS.full);
  return null;
}

/** Jeep questions that name a duration: quote the catalog tour, or say that duration is not offered. */
export function jeepDurationAnswer(question: string): string | null {
  const duration = jeepAskedDuration(question);
  if (!duration) return null;
  const match = matchingJeepItem(duration);
  if (match) return `${line(match)}`;
  return `אין טיול ג'יפים של ${durationLabel(duration)} באתר.\nהכי קרוב:\n${closestJeepLines()}`;
}

/** Real jeep tours from the public catalog, used when a reply invents a duration or product. */
export function jeepCatalogAnswer(): string {
  const items = [
    catalogItem(JEEP_PATHS.hour),
    catalogItem(JEEP_PATHS.ninety),
    catalogItem(JEEP_PATHS.red),
    catalogItem(JEEP_PATHS.four),
    catalogItem(JEEP_PATHS.live),
    catalogItem(JEEP_PATHS.flamingo),
    catalogItem(JEEP_PATHS.timna),
    catalogItem(JEEP_PATHS.full),
  ].filter((item): item is CatalogItem => Boolean(item));
  return `טיולי הג'יפים באתר:\n${items.map(item => line(item)).join("\n")}`;
}

const INVENTED_JEEP = /שעתיים|שתי שעות|(?:^|[^\d])2 שעות|שלוש שעות|(?:^|[^\d])3 שעות|נחל גשרון/;

/** Replace an LLM jeep reply that invents a missing duration or place. */
export function groundJeepReply(reply: string, question: string): string {
  if (!JEEP.test(norm(question)) && !JEEP.test(norm(reply))) return reply;
  if (!INVENTED_JEEP.test(reply)) return reply;
  return jeepDurationAnswer(question) ?? jeepCatalogAnswer();
}

export function isSnorkelActivityQuestion(question: string): boolean {
  const q = norm(question);
  return SNORKEL.test(q) && !SNORKEL_SHOP.test(q) && !SNORKEL_RENT.test(q) && !/צלילה/.test(q);
}

/** Snorkeling activity prices and links, then one shop line for masks and snorkels. */
export function snorkelActivityAnswer(question: string): string | null {
  if (!isSnorkelActivityQuestion(question)) return null;
  const gear = catalogItem(SNORKEL_PATHS.gear);
  const small = catalogItem(SNORKEL_PATHS.small);
  const mid = catalogItem(SNORKEL_PATHS.mid);
  const large = catalogItem(SNORKEL_PATHS.large);
  if (!gear || !small || !mid || !large) return null;
  return [
    "שנירקול באתר:",
    line(gear, " לאדם"),
    line(small),
    line(mid, " לאדם"),
    line(large, " לאדם"),
    `מסכות ושנורקלים נמכרים גם בחנות: ${MASKS_URL}`,
  ].join("\n");
}

/** If a snorkel-activity question was answered from the gear shop, replace it with the activity prices. */
export function groundSnorkelReply(reply: string, question: string): string {
  if (!isSnorkelActivityQuestion(question)) return reply;
  if (/guided-snorkeling|snorkel-gear-set/.test(reply) && /diving-equipment\/masks/.test(reply)) return reply;
  return snorkelActivityAnswer(question) ?? reply;
}

/** Deterministic activity answers that must run before the gear shop and the model. */
export function activityAnswer(question: string): string | null {
  return jeepDurationAnswer(question) ?? snorkelActivityAnswer(question);
}

/** Post-process a model reply so jeep durations and snorkel activities stay on the catalog. */
export function groundActivityReply(reply: string, question: string): string {
  return groundSnorkelReply(groundJeepReply(reply, question), question);
}
