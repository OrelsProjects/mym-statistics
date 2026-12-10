/**
 * "הצעות מחיר" (agents' quote builder): pure helpers shared by the page and the exports.
 * Everything runs in the agent's browser; nothing here is stored on the server.
 */

export interface QuoteLine {
  key: string;
  /** catalog product id, or null for a free-text item */
  itemId: string | null;
  name: string;
  /** optional short description shown under the item */
  note: string;
  qty: number;
  /** price per unit in whole shekels; null = not set yet */
  price: number | null;
}

export interface QuoteParty {
  name: string;
  phone: string;
  email: string;
}

export interface QuoteDraft {
  v: 1;
  number: string;
  createdAt: string;
  title: string;
  client: QuoteParty;
  agent: QuoteParty;
  dates: string;
  /** כמות משתתפים (optional; null/missing = not filled). Older drafts do not have it. */
  participants?: number | null;
  notes: string;
  lines: QuoteLine[];
}

import { isolateLtr, splitBidi } from "@/lib/quoteBidi";

export const BRAND = "Deep Siam · דיפ דזרט";
export const SITE = "www.0542444505.com";

export const fmtILS = (n: number) => "₪" + Math.round(n).toLocaleString("en-US");

export function newQuoteNumber(now = new Date()): string {
  const p = (n: number) => String(n).padStart(2, "0");
  const j = new Date(now.toLocaleString("en-US", { timeZone: "Asia/Jerusalem" }));
  return `${String(j.getFullYear()).slice(2)}${p(j.getMonth() + 1)}${p(j.getDate())}-${p(j.getHours())}${p(j.getMinutes())}`;
}

export function emptyDraft(agent: QuoteParty, now = new Date()): QuoteDraft {
  return {
    v: 1,
    number: newQuoteNumber(now),
    createdAt: now.toISOString(),
    title: "הצעת מחיר",
    client: { name: "", phone: "", email: "" },
    agent,
    dates: "",
    participants: null,
    notes: "",
    lines: [],
  };
}

/** Participants as text for the exports, "" when not filled. */
export const participantsText = (q: { participants?: number | null }) => (q.participants != null && q.participants >= 1 ? String(q.participants) : "");

export const lineTotal = (l: QuoteLine): number | null => (l.price == null ? null : l.price * Math.max(0, l.qty));

export function quoteTotals(lines: QuoteLine[]) {
  let sum = 0;
  let missing = 0;
  lines.forEach(l => {
    const t = lineTotal(l);
    if (t == null) missing++;
    else sum += t;
  });
  return { sum, missing, count: lines.length };
}

export const dateOf = (iso: string) =>
  new Date(iso).toLocaleDateString("he-IL", { timeZone: "Asia/Jerusalem", day: "2-digit", month: "2-digit", year: "numeric" });

/** Israeli mobile "054-1234567" / "+972 54..." -> "972541234567" for wa.me; "" when it does not look like a phone. */
export function waPhone(raw: string): string {
  let d = (raw || "").replace(/\D/g, "");
  if (!d) return "";
  if (d.startsWith("00")) d = d.slice(2);
  if (d.startsWith("0")) d = "972" + d.slice(1);
  return d.length >= 9 && d.length <= 15 ? d : "";
}

const priceText = (l: QuoteLine) => (l.price == null ? "בהצעה" : fmtILS(l.price));

/** Gold 1+2 in Eilat (Deep Siam ow-aa). Printed under the item in the builder, WhatsApp and Word. */
export const GOLD_PACKAGE_ID = "ede850a9";
export const GOLD_GIFT_LINE = "15 צלילות חינם אחרי הקורס, בחמישה ימי השכרת ציוד חינם ללא הגבלת זמן";

export function goldGiftLine(line: { itemId: string | null; name: string }): string | null {
  if (line.itemId === GOLD_PACKAGE_ID || line.name.trim() === "קורס כוכב 1+2 חבילת זהב") return GOLD_GIFT_LINE;
  return null;
}

/** Plain-text summary (WhatsApp formatting: *bold*). */
export function quoteText(q: QuoteDraft, opts: { whatsapp?: boolean } = {}): string {
  const b = (s: string) => (opts.whatsapp ? `*${s}*` : s);
  const t = quoteTotals(q.lines);
  const out: string[] = [];
  out.push(b(`${q.title || "הצעת מחיר"} · ${BRAND}`));
  out.push(`מס׳ הצעה: ${q.number} · תאריך: ${dateOf(q.createdAt)}`);
  if (q.client.name) out.push(`לכבוד: ${q.client.name}`);
  if (q.dates) out.push(`תאריכים: ${q.dates}`);
  if (participantsText(q)) out.push(`כמות משתתפים: ${participantsText(q)}`);
  out.push("");
  out.push(b("פירוט:"));
  q.lines.forEach((l, i) => {
    const tot = lineTotal(l);
    const qty = l.qty !== 1 ? ` × ${l.qty}` : "";
    out.push(`${i + 1}. ${l.name}${l.price != null ? ` – ${priceText(l)}${qty}${l.qty !== 1 && tot != null ? ` = ${fmtILS(tot)}` : ""}` : ` – מחיר בהצעה${qty}`}`);
    const gift = goldGiftLine(l);
    if (gift) out.push(`   ${gift}`);
    if (l.note.trim()) out.push(`   הערות פריט: ${l.note.trim()}`);
  });
  out.push("");
  out.push(b(`סה״כ: ${fmtILS(t.sum)}`) + (t.missing ? (t.missing === 1 ? " (ועוד פריט אחד שמחירו יימסר בנפרד)" : ` (ועוד ${t.missing} פריטים שמחירם יימסר בנפרד)`) : ""));
  if (q.notes.trim()) {
    out.push("");
    out.push(b("הערות:"));
    out.push(q.notes.trim());
  }
  out.push("");
  const a = [q.agent.name, q.agent.phone, q.agent.email].filter(Boolean).join(" · ");
  if (a) out.push(`${opts.whatsapp ? "" : "בברכה,\n"}${a}`);
  out.push(SITE);
  return isolateLtr(out.join("\n"));
}

export function mailSubject(q: QuoteDraft): string {
  return `הצעת מחיר מס׳ ${q.number}`;
}

export function customerEmail(q: QuoteDraft): string {
  return q.client.email.trim().replace(/[^\w.@+-]/g, "");
}

/** mailto for a phone mail app. Address is the customer in לכבוד. */
export function mailtoUrl(q: QuoteDraft): string {
  const to = customerEmail(q);
  return `mailto:${to}?subject=${encodeURIComponent(mailSubject(q))}&body=${encodeURIComponent(quoteText(q))}`;
}

/** Gmail in the browser (desktop). Same recipient, subject and body. */
export function gmailComposeUrl(q: QuoteDraft): string {
  const to = customerEmail(q);
  return `https://mail.google.com/mail/?view=cm&fs=1&to=${encodeURIComponent(to)}&su=${encodeURIComponent(mailSubject(q))}&body=${encodeURIComponent(quoteText(q))}`;
}

export interface WhatsAppTargets {
  /** customer phone from לכבוד, 972…, or "" when it is missing / not a phone */
  phone: string;
  /** https://wa.me/… — Android intent fallback */
  waMe: string;
  /** WhatsApp Web, used when the desktop app does not open. Business accounts work here. */
  web: string;
  /** whatsapp:// — desktop and iOS. Opens Business when that is the installed app. */
  app: string;
  /** Android intent pinned to WhatsApp Business (com.whatsapp.w4b). */
  intent: string;
}

/** Links for שליחה בוואטסאפ. Phone is the customer in לכבוד, normalized to 972. */
export function whatsappTargets(q: QuoteDraft): WhatsAppTargets {
  const phone = waPhone(q.client.phone);
  const text = encodeURIComponent(quoteText(q, { whatsapp: true }));
  const waMe = phone ? `https://wa.me/${phone}?text=${text}` : `https://wa.me/?text=${text}`;
  const web = phone ? `https://web.whatsapp.com/send?phone=${phone}&text=${text}` : `https://web.whatsapp.com/send?text=${text}`;
  const app = phone ? `whatsapp://send?phone=${phone}&text=${text}` : `whatsapp://send?text=${text}`;
  const intent = `intent://send?phone=${encodeURIComponent(phone)}&text=${text}#Intent;scheme=whatsapp;package=com.whatsapp.w4b;S.browser_fallback_url=${encodeURIComponent(waMe)};end`;
  return { phone, waMe, web, app, intent };
}

export const docxName = (q: QuoteDraft) => `quote-${q.number}.docx`;

/** Word (.docx), Hebrew RTL, built in the browser with the `docx` package. */
export async function quoteDocx(q: QuoteDraft): Promise<Blob> {
  const D = await import("docx");
  const FONT = "Arial";
  const ORANGE = "F95C19";
  const GREY = "64748B";
  const run = (text: string, o: { bold?: boolean; size?: number; color?: string } = {}) =>
    splitBidi(text).map(
      p =>
        new D.TextRun({
          // LRI…PDI plus an LTR run (w:rtl off) so Word does not reverse emails, URLs, phones or the quote number.
          text: p.ltr ? `\u2066${p.text}\u2069` : p.text,
          rightToLeft: !p.ltr,
          bold: o.bold,
          boldComplexScript: o.bold,
          size: o.size ?? 22,
          sizeComplexScript: o.size ?? 22,
          color: o.color,
          font: { ascii: FONT, cs: FONT, hAnsi: FONT },
        }),
    );
  const para = (children: InstanceType<typeof D.TextRun>[][], o: { after?: number; before?: number; align?: "center" | "right" | "left" } = {}) =>
    new D.Paragraph({
      bidirectional: true,
      alignment: o.align === "center" ? D.AlignmentType.CENTER : o.align === "left" ? D.AlignmentType.LEFT : D.AlignmentType.RIGHT,
      spacing: { after: o.after ?? 80, before: o.before ?? 0 },
      children: children.flat(),
    });
  const lines = (text: string, o: { size?: number; color?: string } = {}) => text.split(/\r?\n/).map(t => para([run(t, o)], { after: 40 }));
  const cell = (text: string, width: number, o: { bold?: boolean; fill?: string; color?: string; sub?: string; align?: "center" | "right" } = {}) =>
    new D.TableCell({
      width: { size: width, type: D.WidthType.PERCENTAGE },
      shading: o.fill ? { type: D.ShadingType.CLEAR, color: "auto", fill: o.fill } : undefined,
      margins: { top: 70, bottom: 70, left: 100, right: 100 },
      verticalAlign: D.VerticalAlign.CENTER,
      children: [
        para([run(text, { bold: o.bold, color: o.color })], { after: 0, align: o.align }),
        ...(o.sub ? [para([run(o.sub, { size: 18, color: GREY })], { after: 0, align: o.align })] : []),
      ],
    });
  const kv = (rows: [string, string][]) => rows.filter(r => r[1]).map(([k, v]) => para([run(`${k}: `, { bold: true }), run(v)], { after: 40 }));
  const t = quoteTotals(q.lines);
  const W = [6, 46, 12, 18, 18];
  const head = new D.TableRow({
    tableHeader: true,
    children: ["#", "פריט", "כמות", "מחיר ליחידה", "סה״כ"].map((h, i) => cell(h, W[i], { bold: true, fill: ORANGE, color: "FFFFFF", align: i === 1 ? "right" : "center" })),
  });
  const body = q.lines.map(
    (l, i) =>
      new D.TableRow({
        children: [
          cell(String(i + 1), W[0], { align: "center", fill: i % 2 ? "F8FAFC" : undefined }),
          cell(l.name, W[1], { sub: [goldGiftLine(l), l.note.trim() || null].filter(Boolean).join("\n") || undefined, fill: i % 2 ? "F8FAFC" : undefined }),
          cell(String(l.qty), W[2], { align: "center", fill: i % 2 ? "F8FAFC" : undefined }),
          cell(priceText(l), W[3], { align: "center", fill: i % 2 ? "F8FAFC" : undefined }),
          cell(lineTotal(l) == null ? "בהצעה" : fmtILS(lineTotal(l)!), W[4], { align: "center", bold: true, fill: i % 2 ? "F8FAFC" : undefined }),
        ],
      }),
  );
  const totalRow = new D.TableRow({
    children: [
      new D.TableCell({
        columnSpan: 4,
        width: { size: 82, type: D.WidthType.PERCENTAGE },
        shading: { type: D.ShadingType.CLEAR, color: "auto", fill: "FFF1E8" },
        margins: { top: 90, bottom: 90, left: 100, right: 100 },
        children: [para([run(`סה״כ להצעה${t.missing ? (t.missing === 1 ? " (לא כולל פריט אחד שמחירו בהצעה)" : ` (לא כולל ${t.missing} פריטים שמחירם בהצעה)`) : ""}`, { bold: true, size: 24 })], { after: 0 })],
      }),
      cell(fmtILS(t.sum), 18, { bold: true, fill: "FFF1E8", align: "center" }),
    ],
  });
  const border = { style: D.BorderStyle.SINGLE, size: 4, color: "E2E8F0" };
  const table = new D.Table({
    visuallyRightToLeft: true,
    width: { size: 100, type: D.WidthType.PERCENTAGE },
    borders: { top: border, bottom: border, left: border, right: border, insideHorizontal: border, insideVertical: border },
    rows: [head, ...body, totalRow],
  });

  const blocks: (InstanceType<typeof D.Paragraph> | InstanceType<typeof D.Table>)[] = [
    para([run(`${BRAND} · ${SITE}`, { size: 20, color: GREY })], { align: "center", after: 60 }),
    para([run(q.title || "הצעת מחיר", { bold: true, size: 40, color: ORANGE })], { align: "center", after: 60 }),
    para([run(`מס׳ הצעה ${q.number} · תאריך ${dateOf(q.createdAt)}`, { size: 20, color: GREY })], { align: "center", after: 240 }),
  ];
  const client = kv([["שם", q.client.name], ["טלפון", q.client.phone], ["אימייל", q.client.email], ["תאריכים", q.dates], ["כמות משתתפים", participantsText(q)]]);
  if (client.length) blocks.push(para([run("לכבוד", { bold: true, size: 26 })], { after: 80 }), ...client);
  const agent = kv([["שם", q.agent.name], ["טלפון", q.agent.phone], ["אימייל", q.agent.email]]);
  if (agent.length) blocks.push(para([run("מגיש ההצעה", { bold: true, size: 26 })], { before: 160, after: 80 }), ...agent);
  blocks.push(para([run("פירוט ההצעה", { bold: true, size: 26 })], { before: 200, after: 100 }), table);
  if (q.notes.trim()) blocks.push(para([run("הערות", { bold: true, size: 26 })], { before: 240, after: 80 }), ...lines(q.notes.trim()));
  blocks.push(para([run("ההצעה בכפוף לזמינות ולאישור סופי לפני ההזמנה.", { size: 18, color: GREY })], { before: 300, after: 0 }));

  const doc = new D.Document({
    creator: BRAND,
    title: `${q.title || "הצעת מחיר"} ${q.number}`,
    styles: { default: { document: { run: { font: FONT, rightToLeft: true } as never, paragraph: { bidirectional: true } as never } } },
    sections: [{ properties: { page: { margin: { top: 1000, bottom: 1000, left: 1000, right: 1000 } } }, children: blocks }],
  });
  return D.Packer.toBlob(doc);
}
