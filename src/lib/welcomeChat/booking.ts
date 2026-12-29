/**
 * "תרצו להזמין?" flow.
 *
 * When a reply is about something that can be booked online (a Deep Siam / ScubaCloud product with the
 * site's "לרכישה" link, a dive booked on the public SCUBACLOUD product page, or lodging), the reply ends
 * with "תרצו להזמין?" instead of asking the visitor to call. If the visitor then says yes, the chat sends
 * the direct booking link. Nothing is booked by the chat.
 */
import { PRODUCTS as DS_PRODUCTS, type Product } from "@/app/(content)/deepsiam/catalog";
import { suites, centralParkStays, extraPrivateStays, diverStays } from "@/lib/lodgingSite";
import { courseOfTitle } from "./courseCalendar";
/** Same links as the product's "לרכישה" button on the 054 site (see deepsiam/views.tsx cartUrl). */
const INSURANCE_BUY_URLS: Record<string, string> = {
  "1795": "https://insurance.idive.co.il/Insurance/Buy?agentid=21627&onlyOneInsurance=1533",
  "1798": "https://insurance.idive.co.il/Insurance/Buy?agentid=21627&onlyOneInsurance=1560",
  "1799": "https://insurance.idive.co.il/Insurance/Buy?agentid=21627&onlyOneInsurance=1562",
  "1800": "https://insurance.idive.co.il/Insurance/Buy?agentid=21627&onlyOneInsurance=1531",
  "1801": "https://insurance.idive.co.il/Insurance/Buy?agentid=21627&onlyOneInsurance=1532",
};
const LODGING_BOOKING_URL = "https://frame1.hotelpms.io/BookingFrameClient/hotel/20C6E5743A6C0F557D420F76738BAF43/6373bb8a-5622-4976-87ff-a3717a322943/book/rooms";
const cartUrl = (p: Product) =>
  (p.categories ?? []).includes("/deepsiam/promotions/lina-pratit")
    ? LODGING_BOOKING_URL
    : INSURANCE_BUY_URLS[p.id] ?? p.source + (p.source.includes("?") ? "&" : "?") + "execute=addToCart";
import { searchKnowledge } from "./knowledge";
import type { ChatTurn } from "./reply";
import { englishCheckoutUrl } from "@/lib/deepsiamEnPaths";
import { englishNameForProduct, englishUnitLabel } from "./englishCopy";
import { expandEnglishQuery } from "./englishQuery";
import type { ChatLocale } from "./locale";
import { BOOK_QUESTION_EN } from "./copy";

export const BOOK_QUESTION = "תרצו להזמין?";

export type Bookable = { label: string; url: string };

/** Catalog products behind the dive activities (the "לרכישה" button on each product page). */
const DIVE_PRODUCT: Record<string, { id: string; label: string }> = {
  intro: { id: "1186", label: "צלילת היכרות" },
  introFull: { id: "1187", label: "צלילת היכרות מלאה" },
  guided: { id: "804", label: "צלילה מודרכת" },
  refresher: { id: "801", label: "צלילת רענון" },
};

function dsProduct(id: string): Product | undefined {
  return DS_PRODUCTS.find(p => p.id === id);
}

function dsBookable(id: string, label?: string): Bookable | null {
  const p = dsProduct(id);
  if (!p) return null;
  if (/מיטל|איזנברג/.test(p.name) || (p.categories ?? []).some(c => c.includes("meytaleizenberg"))) return null;
  const url = p.source ? cartUrl(p) : null;
  return url ? { label: label ?? p.name.trim(), url } : null;
}

let lodgingCache: Bookable[] | null = null;
function lodgingBookables(): Bookable[] {
  if (lodgingCache) return lodgingCache;
  const out: Bookable[] = [];
  for (const s of [...suites(), ...centralParkStays(), ...extraPrivateStays(), ...diverStays()]) {
    if (s.buyHref) out.push({ label: s.name.trim(), url: s.buyHref });
  }
  out.push({ label: "לינה", url: "https://www.0542444505.com/lodging" });
  lodgingCache = out;
  return out;
}

/** deepsiam.club is the club's internal ScubaCloud system, not a public purchase page. */
export function isVisitorBookingUrl(url: string): boolean {
  return !/(?:^|\/\/|\.)deepsiam\.club(?:[\/:?#]|$)/i.test(url);
}

const norm = (t: string) => t.replace(/[\u2066\u2069]/g, "").replace(/\s+/g, " ").trim();

/** The dive's booking link is the same "לרכישה" link as on the 054 product page (deepsiam.co.il). */
function diveBookable(key: keyof typeof DIVE_PRODUCT): Bookable | null {
  const d = DIVE_PRODUCT[key];
  return dsBookable(d.id, d.label);
}

/** The visitor asked specifically about the full intro dive (and not about the short one too). */
function fullIntroOnly(text: string): boolean {
  return /(?:היכרות|הכרות)\S*\s+(?:באילת\s+)?מלאה|מלאה\s+(?:של\s+)?(?:צלילת\s+)?(?:היכרות|הכרות)/.test(text) && !/קצרה/.test(text);
}

function diveActivity(text: string): Bookable | null {
  if (/היכרות|הכרות/.test(text) && !/מערכת סגורה|קורס/.test(text)) return diveBookable(fullIntroOnly(text) ? "introFull" : "intro");
  if (/צליל\S*\s+רענון|רענון צלילה/.test(text) && !/יום רענון|מורחב|טכני|השכר/.test(text)) return diveBookable("refresher");
  if (/צליל\S*\s+(?:עם מדריך\s+)?מודרכ|מודרכות/.test(text) && !/השכר|להשכיר|שנירקול|טכנית|פרטית/.test(text)) return diveBookable("guided");
  if (/\bintro(?:ductory)?\s+dives?\b|\bdiscover scuba\b/.test(text) && !/\bcourse\b/.test(text)) {
    return diveBookable(/\bfull\b/.test(text) && !/\bshort\b/.test(text) ? "introFull" : "intro");
  }
  if (/\brefresher\s+dives?\b/.test(text) && !/\b(?:extended|technical|rent)/.test(text)) return diveBookable("refresher");
  if (/\bguided\s+dives?\b/.test(text) && !/\b(?:rent|technical|private)\b/.test(text)) return diveBookable("guided");
  return null;
}

/** Freediving courses/workshops (sochnim.net), booked with the product page's add-to-cart link. */
const FREEDIVING_BOOKING: Array<{ label: string; url: string; only?: RegExp }> = [
  { label: "קורס צלילה חופשית בסיסי", url: "https://sochnim.net/he/workshops/workshopfree-diving/PricelistItem13952030443481.html?execute=addToCart" },
  { label: "סדנת צלילה חופשית", url: "https://sochnim.net/he/workshops/workshopfree-diving/PricelistItem2496838923483.html?execute=addToCart", only: /סדנ/ },
  { label: "ריטריט צלילה חופשית", url: "https://sochnim.net/he/workshops/workshopfree-diving/PricelistItem11667372453482.html?execute=addToCart", only: /ריטריט/ },
];

function freedivingBookables(t: string): Bookable[] | null {
  if (!/צלילה חופשית|פרידייב|freediv/i.test(t)) return null;
  if (/גלמפינג|מדבר|חבילת חופשה|נופש|סנפיר|מסכ|מסיכ|חליפ|ציוד/.test(t)) return null;
  const onlyWorkshop = /סדנ/.test(t) && !/קורס|ריטריט/.test(t);
  const onlyRetreat = /ריטריט/.test(t) && !/קורס|סדנ/.test(t);
  if (onlyWorkshop) return FREEDIVING_BOOKING.filter(b => b.label.startsWith("סדנת")).map(({ label, url }) => ({ label, url }));
  if (onlyRetreat) return FREEDIVING_BOOKING.filter(b => b.label.startsWith("ריטריט")).map(({ label, url }) => ({ label, url }));
  return FREEDIVING_BOOKING.map(({ label, url }) => ({ label, url }));
}

/** Bookable items a piece of text (a question or a reply) is about. */
const EN_BOOK_LABEL: Record<string, string> = {
  "צלילת היכרות": "introductory dive",
  "צלילת היכרות מלאה": "Full introductory dive",
  "צלילה מודרכת": "guided dive",
  "צלילת רענון": "refresher dive",
  "קורס צלילה חופשית בסיסי": "basic freediving course",
  "סדנת צלילה חופשית": "freediving workshop",
  "ריטריט צלילה חופשית": "freediving retreat",
  "לינה": "lodging",
};

function localizeBookable(item: Bookable, locale: ChatLocale): Bookable {
  if (locale !== "en") return item;
  const match = DS_PRODUCTS.find(p => p.source && item.url.startsWith(p.source.split("?")[0]));
  const label = match
    ? englishNameForProduct(match.id, item.label)
    : EN_BOOK_LABEL[item.label] ?? englishUnitLabel(item.label);
  return { label, url: englishCheckoutUrl(item.url) };
}

export function bookablesIn(text: string, locale: ChatLocale = "he"): Bookable[] {
  const t = norm(locale === "en" ? expandEnglishQuery(text) + " " + text : text);
  const freediving = freedivingBookables(t);
  if (freediving) return freediving.map(item => localizeBookable(item, locale));
  const found: Bookable[] = [];
  const add = (b: Bookable | null) => {
    // Booking links shown to visitors never point at the internal deepsiam.club system.
    if (b && isVisitorBookingUrl(b.url) && !found.some(x => x.url === b.url)) found.push(b);
  };
  const dive = diveActivity(t);
  if (dive) add(dive);

  // Calendar answers name courses by their calendar label.
  const courseLines = t.split("\n").map(l => l.replace(/^[•\s]+/, "").split(":")[0]);
  for (const line of courseLines) {
    const c = courseOfTitle(line.replace(/^(?:המועדים הקרובים של|המועד הקרוב של)\s+/, ""));
    if (c) {
      const map: Record<string, string> = {
        deep: "6b9763fd", nav: "95f00133", buoyancy: "43a3c0bc", wreck: "d6a57f8a", night: "43f14763", rescue: "87fe368e",
        scooter: "d82a7f15", search: "165ab601", sidemount: "538163f9", ow12: "d0cfa687", ow1: "17f709fc", ow2: "0d5d7e13", ccr: "17af3ab2", drysuit: "c973f598", nitrox: "5c620fbf", dm: "71349145", ai: "1ab21a8e",
        idc: "5840c4fd",
      };
      const id = map[c.course.key];
      if (id) add(dsBookable(id, c.course.label));
    }
  }

  if (/לינה|ללון|סוויט|יחידת|דירת|דירה|\blodging\b|\bsuite\b|\baccommodation\b/.test(t)) {
    const stays = lodgingBookables();
    const named = stays.filter(s => s.label !== "לינה" && t.includes(s.label));
    if (named.length) named.slice(0, 3).forEach(add);
    else add(stays.find(s => s.label === "לינה") ?? null);
  }

  if (!found.length || /קורס|התמחו|כוכב|ציוד|השכר|ביטוח|דייבמאסטר|צולל|\bcourse\b|\bspecialt|\bequipment\b|\binsurance\b|\bdivemaster\b/.test(t)) {
    const all = searchKnowledge(t.slice(0, 300), 5, locale);
    // A better-matching page that isn't a Deep Siam product (e.g. a freediving course or a rental category) wins.
    const topAny = all.find(h => h.titleHits > 0);
    const hits = all.filter(h => h.doc.productId && h.titleHits > 0 && (!topAny || topAny.doc.productId || h.score >= topAny.score));
    if (hits.length) {
      const top = hits[0];
      // Only when the item is clearly identified, and not when a dive activity already matched.
      if ((top.titleHits >= 2 || top.score >= 9) && !(dive && /^(1186|1187|804|801)$/.test(top.doc.productId!))) {
        add(dsBookable(top.doc.productId!));
      }
    }
  }
  return found.map(item => localizeBookable(item, locale));
}

export function bookingLinkForCourse(key: string): Bookable | null {
  const map: Record<string, string> = {
    deep: "6b9763fd", nav: "95f00133", buoyancy: "43a3c0bc", wreck: "d6a57f8a", night: "43f14763", rescue: "87fe368e",
    scooter: "d82a7f15", search: "165ab601", sidemount: "538163f9", ow12: "d0cfa687", ow1: "17f709fc", ow2: "0d5d7e13", ccr: "17af3ab2",
    drysuit: "c973f598", nitrox: "5c620fbf", dm: "71349145", ai: "1ab21a8e", idc: "5840c4fd",
  };
  return map[key] ? dsBookable(map[key]) : null;
}

const YES = /^(?:כן|בטח|בוודאי|ודאי|אשמח|רוצה|רוצים|מעניין|יאללה|סבבה|אוקיי|אוקי|ok|okay|yes|בשמחה|כמובן|נשמח|אני רוצה|אפשר להזמין|להזמין)(?![א-ת])/i;
const NO = /^(?:לא|no)(?![א-ת])/i;

export function isYes(text: string): boolean {
  const t = norm(text);
  return t.length <= 60 && YES.test(t) && !NO.test(t) && !/\d/.test(t);
}

function offeredBooking(reply: string): boolean {
  return reply.includes(BOOK_QUESTION) || reply.includes(BOOK_QUESTION_EN);
}

/** If the visitor answered yes to "תרצו להזמין?", return the booking reply. */
export function bookingFollowUp(history: ChatTurn[], locale: ChatLocale = "he"): string | null {
  const last = history.at(-1);
  if (!last || last.role !== "user") return null;
  const prevAssistant = history.at(-2);
  if (!prevAssistant || prevAssistant.role !== "assistant" || !offeredBooking(prevAssistant.content)) return null;
  if (!isYes(last.content)) return null;
  // Find what the offer was about: the offering reply, then earlier visitor messages.
  // The visitor's own questions identify the activity better than a list of related results.
  let items: Bookable[] = [];
  for (let i = history.length - 3; i >= 0 && !items.length; i -= 1) {
    if (history[i].role === "user") items = bookablesIn(history[i].content, locale);
  }
  if (!items.length) items = bookablesIn(prevAssistant.content.replace(BOOK_QUESTION, "").replace(BOOK_QUESTION_EN, ""), locale);
  const chosen = items.filter(b => norm(last.content).includes(b.label));
  if (chosen.length === 1) items = chosen;
  if (!items.length) return locale === "en" ? "Gladly. Which activity or lodging would you like to book?" : "בשמחה. לאיזו פעילות או לינה תרצו להזמין?";
  // A dive whose catalog link is missing is not sent anywhere else; give the phone instead of guessing a link.
  items = items.filter(b => b.url);
  if (!items.length) return locale === "en" ? "Gladly. You can call 054-2444505 to book." : "בשמחה. אפשר להתקשר ל-" + "054-2444505" + " כדי להזמין.";
  if (items.length === 1) {
    return locale === "en"
      ? "Gladly! You can book " + items[0].label + " here:\n" + items[0].url
      : "בשמחה! כאן אפשר להזמין " + items[0].label + ":\n" + items[0].url;
  }
  return locale === "en"
    ? "Gladly! Which of these would you like to book?\n" + items.map(b => "• " + b.label + ": " + b.url).join("\n")
    : "בשמחה! לאיזו מהאפשרויות תרצו להזמין?\n" + items.map(b => "• " + b.label + ": " + b.url).join("\n");
}

const PHONE_SENTENCE = /[^.!?\n]*(?:054-2444505|בוואטסאפ|וואטסאפ|להתקשר|התקשרו|call|whatsapp)[^.!?\n]*[.!?]?/gi;

/** Append "תרצו להזמין?" to replies about bookable items, dropping "call us" sentences. */
export function withBookingOffer(reply: string, history: ChatTurn[], locale: ChatLocale = "he"): string {
  // Freediving answers list the option pages, and still end with the booking offer.
  const freedivingReply = (/חופשית/.test(reply) || /freediv/i.test(reply)) && /workshopfree-diving|basic-freediving-course|freediving-workshop|freediving-retreat|אפשרויות של צלילה חופשית|סדנת צלילה חופשית|ריטריט צלילה חופשית|freediving options/i.test(reply);
  const bookQuestion = locale === "en" ? BOOK_QUESTION_EN : BOOK_QUESTION;
  if (!reply || reply.includes(BOOK_QUESTION) || reply.includes(BOOK_QUESTION_EN) || (/https?:\/\//.test(reply) && !freedivingReply)) return reply;
  const lastUser = [...history].reverse().find(t => t.role === "user")?.content ?? "";
  if (NO.test(norm(lastUser)) && history.length >= 2) return reply;
  let items = bookablesIn(lastUser, locale);
  if (!items.length && bookablesIn(reply, locale).length === 1 && !/^זה מה שמצאתי באתר/.test(reply) && !/^This is what I found on the site/.test(reply)) items = bookablesIn(reply, locale);
  if (!items.length) return reply;
  if (/לא מצאתי|לא הצלחתי|במה אוכל לעזור|I did not find|I could not|How can I help/.test(reply) || /^(?:כן|לא|yes|no)(?:\s|$)/i.test(lastUser.trim())) return reply;
  let text = reply.replace(PHONE_SENTENCE, "").replace(/[ \t]+\n/g, "\n").replace(/\n{3,}/g, "\n\n").trim();
  if (!text) text = reply.trim();
  return text + "\n" + bookQuestion;
}

/** Club product ids -> catalog product ids, for links the AI might still write from memory. */
const CLUB_LINK = /https?:\/\/(?:www\.)?deepsiam\.club[^\s)»"']*/gi;

/**
 * Last safety net for any chat reply: a deepsiam.club link is swapped for the same product's public
 * deepsiam.co.il "לרכישה" link when the product id is known, otherwise removed (the phone stays).
 */
export function withoutClubLinks(reply: string): string {
  if (!/deepsiam\.club/i.test(reply)) return reply;
  return reply.replace(CLUB_LINK, match => {
    const id = match.match(/\/Home\/product\/(\d+)/i)?.[1];
    const b = id ? dsBookable(id) : null;
    return b && isVisitorBookingUrl(b.url) ? b.url : "";
  }).replace(/[ \t]+\n/g, "\n").replace(/\n{3,}/g, "\n\n").trim();
}
