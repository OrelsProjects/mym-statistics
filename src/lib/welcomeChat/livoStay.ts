/**
 * Live Livo quotes for all 12 reseller properties in the welcome chat.
 * Prices and booking links come only from Livo. The reseller key is never logged.
 */
import {
  GOLF_HOST_APPROVAL_NOTE,
  LIVO_PROPERTIES,
  livoFitsGuests,
  type LivoProperty,
} from "@/lib/livoProperties";
import type { ChatTurn } from "./reply";
import { findDates, findGuests, livoAvailability, livoQuote, safeLivoBookingUrl, type LivoQuote, type LivoRoomType } from "./livoCentralPark";

const ltr = (value: string | number) => `\u2066${value}\u2069`;
const norm = (text: string) =>
  text
    .replace(/[\u2066-\u2069]/g, "")
    .toLowerCase()
    .replace(/['"`׳״’‘”“]/g, "")
    .replace(/[־–—]/g, "-")
    .replace(/\s+/g, " ")
    .trim();

export const LIVO_ASK_MARK = "כדי לבדוק זמינות ומחיר בדירות ליבו";
export const LIVO_LIST_MARK = "הדירות הפנויות בליבו";
export const LIVO_ALT_MARK = "אפשרויות אחרות בליבו";

const NAMED: Array<{ re: RegExp; codes: string[] }> = [
  { re: /התמרים\s*13|התמרים\s+נוף\s+להרים|hatmarim-mountain-view/, codes: ["hatmarim-mountain-view"] },
  { re: /התמרים\s+נוף\s+לים|hatmarim-sea-view/, codes: ["hatmarim-sea-view"] },
  { re: /גולף\s*רזידנס\s*3(?!\d)|golfresidence(?!-)/, codes: ["golfresidence"] },
  { re: /גולף\s*רזידנס\s*5|גולף\s*רזידנס\s*d5|golfresidence-d5/, codes: ["golfresidence-d5"] },
  { re: /גולף\s*רזידנס\s*8|גולף\s*רזידנס\s*b8|golfresidence-b8/, codes: ["golfresidence-b8"] },
  { re: /אבני\s*החושן\s*38[./]3|avnei-hachoshen-38-3/, codes: ["avnei-hachoshen-38-3"] },
  { re: /אבני\s*החושן\s*38[./]4|avnei-hachoshen-38-4/, codes: ["avnei-hachoshen-38-4"] },
  { re: /אבני\s*החושן\s*3(?!\d)|avnei-hachoshen-3/, codes: ["avnei-hachoshen-3"] },
  { re: /שוהם\s*28|shoham28/, codes: ["shoham28"] },
  { re: /ים\s*סוף\s*10|yam-suf-10/, codes: ["yam-suf-10"] },
  { re: /ים\s*סוף\s*8|yam-suf-8/, codes: ["yam-suf-8"] },
  { re: /התמרים/, codes: ["hatmarim-mountain-view", "hatmarim-sea-view"] },
  { re: /גולף\s*רזידנס/, codes: ["golfresidence", "golfresidence-d5", "golfresidence-b8"] },
  { re: /אבני\s*החושן/, codes: ["avnei-hachoshen-3", "avnei-hachoshen-38-3", "avnei-hachoshen-38-4"] },
  { re: /ים\s*סוף/, codes: ["yam-suf-10", "yam-suf-8"] },
  { re: /לינה\s+פרטית|יחידות\s+פרטיות/, codes: LIVO_PROPERTIES.filter(p => p.code !== "centralpark").map(p => p.code) },
];

export function namedLivoCodes(text: string): string[] | null {
  const t = norm(text);
  for (const row of NAMED) {
    if (row.re.test(t)) return row.codes;
  }
  return null;
}

export function mentionsLivoApartment(text: string): boolean {
  return namedLivoCodes(text) != null;
}

function propertyOf(code: string): LivoProperty {
  return LIVO_PROPERTIES.find(p => p.code === code)!;
}

function shortDate(iso: string): string {
  const [y, m, d] = iso.split("-");
  return ltr(`${Number(d)}.${Number(m)}.${y}`);
}

function money(n: number): string {
  return ltr("₪" + n.toLocaleString("he-IL"));
}

function guestsText(adults: number, children: number): string {
  const a = adults === 1 ? "מבוגר אחד" : `${ltr(adults)} מבוגרים`;
  const c = children === 0 ? "בלי ילדים" : children === 1 ? "ילד אחד" : `${ltr(children)} ילדים`;
  return `${a}, ${c}`;
}

function nightsText(n: number): string {
  return n === 1 ? "לילה אחד" : `${ltr(n)} לילות`;
}

function addDays(iso: string, days: number): string {
  const [y, m, d] = iso.split("-").map(Number);
  return new Date(Date.UTC(y, m - 1, d + days)).toISOString().slice(0, 10);
}

function daysBetween(a: string, b: string): number {
  return Math.round((Date.parse(b + "T00:00:00Z") - Date.parse(a + "T00:00:00Z")) / 86400000);
}

export function roomGuestLabel(property: LivoProperty, room: LivoRoomType): string {
  const raw = (room.label || room.key || "").trim();
  if (property.wholeApartment && (room.key === "__standard" || raw === "__standard" || !raw || /^standard$/i.test(raw))) {
    return "הדירה כולה";
  }
  if (room.key === "__standard" || raw === "__standard") return "הדירה כולה";
  return raw;
}

export type StayAsk = {
  checkIn: string | null;
  checkOut: string | null;
  adults: number | null;
  children: number | null;
};

export function stayFromTexts(texts: string[], today: string): StayAsk {
  const out: StayAsk = { checkIn: null, checkOut: null, adults: null, children: null };
  for (const text of texts) {
    const dates = findDates(text, today);
    const t = norm(text);
    if (dates.length >= 2) {
      const [a, b] = dates;
      out.checkIn = a.iso < b.iso ? a.iso : b.iso;
      out.checkOut = a.iso < b.iso ? b.iso : a.iso;
    } else if (dates.length === 1) {
      const nights = /(?<!\d)(\d{1,2})\s*לילות/.exec(t);
      const one = /לילה\s+אחד/.test(t);
      out.checkIn = dates[0].iso;
      out.checkOut = nights ? addDays(dates[0].iso, Number(nights[1])) : one ? addDays(dates[0].iso, 1) : out.checkOut;
    }
    const g = findGuests(text);
    if (g.adults != null) out.adults = g.adults;
    if (g.children != null) out.children = g.children;
  }
  return out;
}

function missingAsk(d: StayAsk): string | null {
  const missing: string[] = [];
  if (!d.checkIn) missing.push("תאריך כניסה");
  if (!d.checkOut) missing.push("תאריך יציאה");
  if (d.adults == null) missing.push("מספר מבוגרים");
  if (d.children == null) missing.push("מספר ילדים");
  if (!missing.length) return null;
  const list = missing.length === 1 ? missing[0] : missing.slice(0, -1).join(", ") + " ו" + missing.at(-1);
  return `${LIVO_ASK_MARK} אשמח לדעת ${list}.`;
}

type Quoted = {
  property: LivoProperty;
  status: number;
  quote: LivoQuote | null;
  free: LivoRoomType[];
};

async function quoteOne(property: LivoProperty, d: StayAsk): Promise<Quoted> {
  const res = await livoQuote(d.checkIn!, d.checkOut!, d.adults!, d.children ?? 0, property.code);
  const quote = res.status === 200 && res.data ? res.data : null;
  const free = (quote?.roomTypes ?? []).filter(r => r.available && typeof r.total === "number");
  return { property, status: res.status, quote, free };
}

export async function quoteProperties(codes: string[], d: StayAsk): Promise<Quoted[]> {
  const guests = (d.adults ?? 0) + (d.children ?? 0);
  const chosen = codes.map(propertyOf).filter(p => livoFitsGuests(p, guests));
  return Promise.all(chosen.map(p => quoteOne(p, d)));
}

function offerLine(row: Quoted, room: LivoRoomType): string {
  const label = roomGuestLabel(row.property, room);
  const url = safeLivoBookingUrl(room.bookingUrl) ?? safeLivoBookingUrl(row.quote?.bookingUrl);
  const link = url ? `\n  להזמנה: ${url}` : "";
  return `• ${row.property.name}, ${label}: מחיר סופי לכל השהייה ${money(room.total!)}${link}`;
}

function golfNote(rows: Quoted[]): string | null {
  return rows.some(r => r.property.hostApproval && r.free.length) ? GOLF_HOST_APPROVAL_NOTE : null;
}

function formatOffers(rows: Quoted[], d: StayAsk, header: string): string {
  const ok = rows.filter(r => r.status === 200);
  const failed = rows.filter(r => r.status !== 200);
  const freeRows = ok.filter(r => r.free.length);
  const nights = daysBetween(d.checkIn!, d.checkOut!);
  const when = `כניסה ${shortDate(d.checkIn!)}, יציאה ${shortDate(d.checkOut!)} (${nightsText(nights)}), ${guestsText(d.adults!, d.children ?? 0)}`;
  const lines = [`${header}, ${when}:`];
  if (freeRows.length) {
    for (const row of freeRows) {
      for (const room of row.free) lines.push(offerLine(row, room));
    }
    const note = golfNote(freeRows);
    if (note) lines.push(note);
    lines.push("אפשר לבחור דירה ואשלח שוב את קישור ההזמנה.");
  } else if (ok.length) {
    lines.push("אין דירה פנויה בתאריכים האלה במספר האורחים שביקשתם.");
  }
  if (failed.length && !ok.length) {
    return "לא הצלחתי לבדוק כרגע זמינות ומחירים בדירות ליבו. אפשר לנסות שוב בעוד כמה דקות, או להתקשר ל-054-2444505.";
  }
  if (failed.length) lines.push("חלק מהדירות לא הצלחתי לבדוק כרגע.");
  return lines.join("\n");
}

async function dateAlternatives(property: LivoProperty, d: StayAsk, today: string): Promise<string[]> {
  const nights = daysBetween(d.checkIn!, d.checkOut!);
  const from = d.checkIn! > today ? d.checkIn! : today;
  const to = addDays(from, 91);
  const res = await livoAvailability(from, to, property.code);
  const cal = res.data?.calendar;
  if (!cal?.length) return [];
  const byDate = new Map(cal.map(day => [day.date, day]));
  const candidates: string[] = [];
  for (const day of cal) {
    if (day.date < today || day.date === d.checkIn) continue;
    if (day.noCheckIn) continue;
    let ok = true;
    for (let n = 0; n < nights; n += 1) {
      const cur = byDate.get(addDays(day.date, n));
      if (!cur || !cur.available) {
        ok = false;
        break;
      }
    }
    if (ok) candidates.push(day.date);
    if (candidates.length >= 8) break;
  }
  const picked: string[] = [];
  for (const c of candidates) {
    if (picked.length >= 3) break;
    const out = addDays(c, nights);
    const q = await livoQuote(c, out, d.adults!, d.children ?? 0, property.code);
    const rooms = (q.data?.roomTypes ?? []).filter(r => r.available && typeof r.total === "number");
    if (q.status === 200 && rooms.length) {
      const cheapest = rooms.reduce((a, b) => (a.total! <= b.total! ? a : b));
      picked.push(`• ${property.name}: כניסה ${shortDate(c)}, יציאה ${shortDate(out)}, מחיר סופי לכל השהייה ${money(cheapest.total!)}`);
    }
  }
  return picked;
}

function chosenFromLast(last: string, rows: Quoted[]): { row: Quoted; room: LivoRoomType } | null {
  const t = norm(last);
  const named = namedLivoCodes(last);
  const free = rows.flatMap(row => row.free.map(room => ({ row, room })));
  if (named?.length === 1) {
    const hit = free.find(x => x.row.property.code === named[0]);
    if (hit) return hit;
  }
  for (const item of free) {
    if (t.includes(norm(item.row.property.name))) return item;
  }
  if (/^(?:כן|בטח|אשמח|מעניין|רוצה|רוצים|להזמין|נשמח)/.test(t) && free.length === 1) return free[0];
  return null;
}

function chosenReply(row: Quoted, room: LivoRoomType, d: StayAsk): string {
  const url = safeLivoBookingUrl(room.bookingUrl) ?? safeLivoBookingUrl(row.quote?.bookingUrl);
  const label = roomGuestLabel(row.property, room);
  const price = `מחיר סופי לכל השהייה ${money(room.total!)}.`;
  const note = row.property.hostApproval ? `\n${GOLF_HOST_APPROVAL_NOTE}` : "";
  if (!url) return `${row.property.name}, ${label}: ${price}${note}`;
  return `להזמנת ${row.property.name}, ${label}, כניסה ${shortDate(d.checkIn!)}, יציאה ${shortDate(d.checkOut!)}:\n${url}\n${price}${note}`;
}

export async function livoNamedAnswer(texts: string[], last: string, today: string, history: ChatTurn[]): Promise<string> {
  const codes = namedLivoCodes(texts.join(" ")) ?? LIVO_PROPERTIES.filter(p => p.code !== "centralpark").map(p => p.code);
  const d = stayFromTexts(texts, today);
  if (d.checkIn && d.checkIn < today) return "תאריך הכניסה הזה כבר עבר. מה תאריך הכניסה ותאריך היציאה?";
  const ask = missingAsk(d);
  if (ask) return ask;
  if (d.adults! < 1 || d.adults! > 30 || (d.children ?? 0) < 0 || (d.children ?? 0) > 30) {
    return "לא הבנתי את מספר האורחים. כמה מבוגרים וכמה ילדים?";
  }
  const rows = await quoteProperties(codes, d);
  if (!rows.length) {
    return `אין דירה ליבו שמתאימה ל${guestsText(d.adults!, d.children ?? 0)} ביחידה אחת. אפשר לבדוק עם פחות אורחים, או לבחור דירה אחרת.`;
  }
  const prev = history.at(-2);
  const afterList = prev?.role === "assistant" && (prev.content.includes(LIVO_LIST_MARK) || prev.content.includes(LIVO_ALT_MARK));
  if (afterList) {
    const chosen = chosenFromLast(last, rows);
    if (chosen) return chosenReply(chosen.row, chosen.room, d);
  }
  const anyFree = rows.some(r => r.free.length);
  if (anyFree) return formatOffers(rows, d, LIVO_LIST_MARK);

  const others = LIVO_PROPERTIES.filter(p => p.code !== "centralpark" && !codes.includes(p.code)).map(p => p.code);
  const altRows = others.length ? await quoteProperties(others, d) : [];
  const altFree = altRows.filter(r => r.free.length);
  const dateLines: string[] = [];
  if (codes.length === 1) dateLines.push(...await dateAlternatives(propertyOf(codes[0]), d, today));
  const lines = [formatOffers(rows, d, LIVO_LIST_MARK)];
  if (altFree.length) {
    lines.push(`${LIVO_ALT_MARK}:`);
    for (const row of altFree) {
      for (const room of row.free) lines.push(offerLine(row, room));
    }
    const note = golfNote(altFree);
    if (note) lines.push(note);
  }
  if (dateLines.length) {
    lines.push("תאריכים חלופיים:");
    lines.push(...dateLines);
  }
  if (!altFree.length && !dateLines.length) lines.push("אפשר לנסות תאריכים אחרים, או לבחור דירה אחרת.");
  return lines.join("\n");
}

/** Lines for a generic lodging check: every Livo property that fits the guest count, including Central Park. */
export async function livoGenericLines(d: StayAsk, today: string): Promise<string> {
  if (!d.checkIn || !d.checkOut || d.adults == null) {
    const missing: string[] = [];
    if (!d.checkIn) missing.push("תאריך כניסה");
    if (!d.checkOut) missing.push("תאריך יציאה");
    if (d.adults == null) missing.push("מספר מבוגרים");
    if (d.children == null) missing.push("מספר ילדים");
    return `${LIVO_ASK_MARK} אשמח לדעת ${missing.join(", ")}.`;
  }
  if (d.checkIn < today) return "תאריך הכניסה הזה כבר עבר. מה תאריך הכניסה ותאריך היציאה?";
  const children = d.children ?? 0;
  const stay = { ...d, children };
  const codes = LIVO_PROPERTIES.map(p => p.code);
  const rows = await quoteProperties(codes, stay);
  const cp = rows.find(r => r.property.code === "centralpark");
  const apartments = rows.filter(r => r.property.code !== "centralpark");
  const lines: string[] = [];
  if (cp) {
    if (cp.status !== 200) lines.push("לא הצלחתי לבדוק כרגע זמינות בסנטרל פארק.");
    else if (!cp.free.length) lines.push(`בסנטרל פארק אין סוויטה פנויה, כניסה ${shortDate(d.checkIn)}, יציאה ${shortDate(d.checkOut)}.`);
    else {
      lines.push(`הסוויטות הפנויות בסנטרל פארק, כניסה ${shortDate(d.checkIn)}, יציאה ${shortDate(d.checkOut)}:`);
      for (const room of cp.free) lines.push(`• סוויטת ${room.label}: מחיר סופי לכל השהייה ${money(room.total!)}`);
    }
  }
  const aptText = formatOffers(apartments, stay, LIVO_LIST_MARK);
  lines.push(aptText);
  return lines.join("\n");
}
