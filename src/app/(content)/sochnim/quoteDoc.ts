/**
 * Quote files for "הרכיבו חבילה", generated on the SERVER (api/package-quotes) so price lists never reach the browser.
 * Prices = the public (consumer) prices shown on the site, or - for a valid agent code, resolved on the server - that code's price list. Unpriced items = "בהצעה".
 */
import { splitBidi } from "@/lib/quoteBidi";
import { SLOT_LABEL, buildItinerary, fmtShekel, totalOf, withQty, type PackageItem, type Season } from "./packageData";

export interface QuoteInput {
  items: PackageItem[];
  agent: { name: string; phone?: string; email?: string };
  meta: { group?: string | null; tier?: string | null; people?: string | null; dates?: string | null; days?: string | null; hours?: string | null; season?: Season | null };
  link: string;
  now?: Date;
  /** price per item id (whole shekels) overriding the catalog price, e.g. from a price list */
  prices?: Record<string, number>;
  /** extra line under the title, e.g. which price list was used */
  priceNote?: string;
  /** when set, an item with no price in `prices` stays unpriced instead of using the catalog price */
  strictPrices?: boolean;
  itemNotes?: Record<string, string>;
}
export interface QuoteRow { label?: string; name: string; price: string; note?: string }
export interface QuoteData {
  title: string;
  brand: string;
  date: string;
  agent: [string, string][];
  meta: [string, string][];
  sections: { title: string; rows: QuoteRow[] }[];
  total: string;
  totalNote: string;
  link: string;
  notes: string[];
}

export function quoteData(q: QuoteInput): QuoteData {
  const items = withQty(q.items, q.meta.people);
  const amountOf = (i: PackageItem): number | null => {
    if (q.prices && Object.prototype.hasOwnProperty.call(q.prices, i.id)) return q.prices[i.id] ?? null;
    return q.strictPrices ? null : i.amount;
  };
  const priceOf = (i: PackageItem) => {
    const unit = amountOf(i);
    const qty = Math.max(1, i.qty ?? 1);
    if (unit == null) return qty > 1 ? `בהצעה × ${qty}` : "בהצעה";
    return qty > 1 ? `${fmtShekel(unit)} × ${qty} = ${fmtShekel(unit * qty)}` : fmtShekel(unit);
  };
  const rowFor = (i: PackageItem, label?: string): QuoteRow => ({
    label,
    name: i.name,
    price: priceOf(i),
    note: q.itemNotes?.[i.id]?.trim() || undefined,
  });
  const now = q.now ?? new Date();
  const date = now.toLocaleDateString("he-IL", { timeZone: "Asia/Jerusalem", day: "2-digit", month: "2-digit", year: "numeric" });
  const m = q.meta;
  const meta: [string, string][] = [];
  if (m.group) meta.push(["סוג הקבוצה", m.group]);
  if (m.tier) meta.push(["רמת החבילה", m.tier]);
  if (m.people) meta.push(["מספר אנשים", m.people]);
  if (m.dates) meta.push(["תאריכים", m.dates]);
  if (m.days) meta.push(["משך החבילה", m.days]);
  if (m.hours) meta.push(["שעות ביום", m.hours]);
  const agent: [string, string][] = [["שם הסוכן", q.agent.name]];
  if (q.agent.phone) agent.push(["טלפון", q.agent.phone]);
  if (q.agent.email) agent.push(["אימייל", q.agent.email]);

  const plan = buildItinerary(items, { days: m.days, hours: m.hours, season: m.season ?? null });
  const sections: QuoteData["sections"] = [];
  if (plan.stay.length) sections.push({ title: "לינה", rows: plan.stay.map(i => rowFor(i)) });
  plan.days.forEach(d => {
    const rows: QuoteRow[] = [];
    d.slots.forEach(s => s.items.forEach(i => rows.push(rowFor(i, SLOT_LABEL[s.slot]))));
    if (rows.length) sections.push({ title: `יום ${d.n}`, rows });
  });
  if (plan.extra.length) sections.push({ title: "תוספות ופריטים לבחירה", rows: plan.extra.map(i => rowFor(i)) });

  const t = totalOf(items.map(i => ({ ...i, amount: amountOf(i) })));
  return {
    title: "הצעת מחיר לחבילת חופשה באילת",
    brand: "Deep Siam · אתר הסוכנים · www.0542444505.com",
    date,
    agent,
    meta,
    sections,
    total: fmtShekel(t.sum),
    totalNote: `סה״כ מחירים קבועים${q.priceNote ? "" : " מהאתר"} (${t.priced} מתוך ${items.length} פריטים)${t.unpriced ? `, ועוד ${t.unpriced} פריטים שמחירם בהצעה` : ""}`,
    link: q.link,
    notes: [
      q.priceNote ?? "המחירים כפי שמופיעים כיום בעמודי המוצרים באתר (לאדם, ליחידה או לקבוצה, לפי הפירוט בכל מוצר).",
      "זוהי הצעה ראשונית: המחירים הסופיים והזמינות יאושרו מולנו לפני ההזמנה.",
    ],
  };
}

export const fileName = (ext: "pdf" | "docx", now = new Date()) =>
  `quote-eilat-${now.toISOString().slice(0, 10)}.${ext}`;

/* ---------------- Word (.docx) ---------------- */
export async function makeDocx(d: QuoteData): Promise<Uint8Array> {
  const D = await import("docx");
  const FONT = "Arial";
  const ORANGE = "F95C19";
  const run = (text: string, o: { bold?: boolean; size?: number; color?: string } = {}) =>
    splitBidi(text).map(
      p =>
        new D.TextRun({
          text: p.ltr ? `\u2066${p.text}\u2069` : p.text,
          rightToLeft: !p.ltr,
          bold: o.bold,
          size: o.size ?? 22,
          color: o.color,
          font: { ascii: FONT, cs: FONT, hAnsi: FONT },
          boldComplexScript: o.bold,
          sizeComplexScript: o.size ?? 22,
        }),
    );
  const para = (children: InstanceType<typeof D.TextRun>[][], o: { after?: number; before?: number; center?: boolean } = {}) =>
    new D.Paragraph({ bidirectional: true, alignment: o.center ? D.AlignmentType.CENTER : D.AlignmentType.RIGHT, spacing: { after: o.after ?? 80, before: o.before ?? 0 }, children: children.flat() });
  const cell = (text: string, o: { bold?: boolean; fill?: string; width: number; color?: string }) =>
    new D.TableCell({
      width: { size: o.width, type: D.WidthType.PERCENTAGE },
      shading: o.fill ? { type: D.ShadingType.CLEAR, color: "auto", fill: o.fill } : undefined,
      margins: { top: 60, bottom: 60, left: 100, right: 100 },
      children: text.split("\n").map(line => para([run(line, { bold: o.bold, color: o.color })], { after: 0 })),
    });
  const kv = (rows: [string, string][]) =>
    rows.map(([k, v]) => para([run(`${k}: `, { bold: true }), run(v)], { after: 40 }));

  const blocks: (InstanceType<typeof D.Paragraph> | InstanceType<typeof D.Table>)[] = [
    para([run(d.brand, { size: 20, color: "64748B" })], { center: true, after: 60 }),
    para([run(d.title, { bold: true, size: 36, color: ORANGE })], { center: true, after: 60 }),
    para([run(`תאריך: ${d.date}`, { size: 20, color: "64748B" })], { center: true, after: 240 }),
    para([run("פרטי הסוכן", { bold: true, size: 26 })], { after: 80 }),
    ...kv(d.agent),
  ];
  if (d.meta.length) blocks.push(para([run("פרטי החבילה", { bold: true, size: 26 })], { before: 200, after: 80 }), ...kv(d.meta));
  blocks.push(para([run("תוכנית החבילה", { bold: true, size: 26 })], { before: 200, after: 80 }));
  d.sections.forEach(s => {
    blocks.push(para([run(s.title, { bold: true, size: 24, color: ORANGE })], { before: 120, after: 60 }));
    blocks.push(
      new D.Table({
        visuallyRightToLeft: true,
        width: { size: 100, type: D.WidthType.PERCENTAGE },
        rows: s.rows.map(
          r =>
            new D.TableRow({
              children: [
                cell(r.label ?? "", { width: 16, fill: "FFF7ED", bold: true }),
                cell(r.note ? `${r.name}\nהערות פריט: ${r.note}` : r.name, { width: 62 }),
                cell(r.price, { width: 22, bold: true, color: r.price === "בהצעה" ? "64748B" : undefined }),
              ],
            }),
        ),
      }),
    );
  });
  blocks.push(
    para([run("סה״כ: ", { bold: true, size: 28 }), run(d.total, { bold: true, size: 28, color: ORANGE })], { before: 240, after: 40 }),
    para([run(d.totalNote, { size: 20, color: "64748B" })], { after: 200 }),
    para([run("קישור לחבילה באתר: ", { bold: true })], { after: 20 }),
    new D.Paragraph({
      alignment: D.AlignmentType.LEFT,
      spacing: { after: 200 },
      children: [new D.ExternalHyperlink({ link: d.link, children: [new D.TextRun({ text: d.link, style: "Hyperlink", size: 18 })] })],
    }),
    ...d.notes.map(n => para([run(`• ${n}`, { size: 20, color: "334155" })], { after: 40 })),
  );
  const doc = new D.Document({
    creator: "0542444505.com",
    title: d.title,
    styles: { default: { document: { run: { font: FONT, rightToLeft: true } } } },
    sections: [{ properties: { page: { margin: { top: 900, bottom: 900, left: 900, right: 900 } } }, children: blocks }],
  });
  return new Uint8Array(await D.Packer.toBuffer(doc));
}

/* ---------------- PDF (embedded Hebrew font, bidi reordered) ---------------- */
export async function makePdf(d: QuoteData, opts: { fontBase?: string; fonts?: ArrayBuffer[] } = {}): Promise<Uint8Array> {
  const [{ PDFDocument, PDFString, rgb }, fontkitMod, bidiMod] = await Promise.all([import("pdf-lib"), import("@pdf-lib/fontkit"), import("bidi-js")]);
  const fontkit = (fontkitMod as any).default ?? fontkitMod;
  const bidi = ((bidiMod as any).default ?? bidiMod)();
  const [reg, bold] =
    opts.fonts ??
    (await Promise.all(
      ["IBMPlexSansHebrew-Regular.ttf", "IBMPlexSansHebrew-Bold.ttf"].map(f => fetch(`${opts.fontBase ?? ""}/fonts/${f}`).then(r => r.arrayBuffer())),
    ));
  const pdf = await PDFDocument.create();
  pdf.registerFontkit(fontkit);
  pdf.setTitle(d.title);
  const F = await pdf.embedFont(reg, { subset: true });
  const FB = await pdf.embedFont(bold, { subset: true });

  /** logical (typed) order -> visual order for drawing left-to-right */
  const visual = (text: string) => {
    const levels = bidi.getEmbeddingLevels(text, "rtl");
    const chars = Array.from(text);
    // brackets inside RTL runs must be mirrored, e.g. "(" -> ")" (checked by rendering the PDF)
    const mirror = bidi.getMirroredCharactersMap(text, levels);
    mirror.forEach((ch: string, i: number) => (chars[i] = ch));
    const SWAP: Record<string, string> = { "(": ")", ")": "(", "[": "]", "]": "[" };
    bidi.getReorderSegments(text, levels).forEach(([s, e]: [number, number]) => {
      const seg = chars.slice(s, e + 1).reverse();
      chars.splice(s, e - s + 1, ...seg);
    });
    // pdf-lib lays text out with fontkit, which reverses the whole glyph run when the string's script is RTL (Hebrew).
    // Hand it the reverse of the visual order so the final drawing is in correct visual order.
    return /[\u0590-\u05FF]/.test(text) ? chars.reverse().map(c => SWAP[c] ?? c).join("") : chars.join("");
  };
  const clean = (t: string) => t.replace(/[^\u0000-\u05FF\u2000-\u20CF\uFB1D-\uFB4F]/g, "").replace(/\s+/g, " ").trim();

  const W = 595.28, H = 841.89, M = 44;
  let page = pdf.addPage([W, H]);
  let y = H - M;
  const ensure = (h: number) => {
    if (y - h < M) {
      page = pdf.addPage([W, H]);
      y = H - M;
    }
  };
  const wrap = (text: string, font: typeof F, size: number, width: number) => {
    const words = clean(text).split(" ");
    const lines: string[] = [];
    let cur = "";
    for (const w of words) {
      const next = cur ? `${cur} ${w}` : w;
      if (font.widthOfTextAtSize(next, size) > width && cur) {
        lines.push(cur);
        cur = w;
      } else cur = next;
    }
    if (cur) lines.push(cur);
    return lines;
  };
  type Col = { r: number; w: number };
  const ink = rgb(0.06, 0.09, 0.16), grey = rgb(0.39, 0.45, 0.55), orange = rgb(0.976, 0.361, 0.098);
  /** right-aligned text block inside [right - width, right] */
  const text = (t: string, o: { size?: number; bold?: boolean; color?: ReturnType<typeof rgb>; right?: number; width?: number; center?: boolean; gap?: number } = {}) => {
    const size = o.size ?? 11, font = o.bold ? FB : F, width = o.width ?? W - 2 * M, right = o.right ?? W - M;
    const lines = wrap(t, font, size, width);
    lines.forEach(l => {
      ensure(size * 1.5);
      const v = visual(l);
      const lw = font.widthOfTextAtSize(v, size);
      const x = o.center ? (W - lw) / 2 : right - lw;
      page.drawText(v, { x, y: y - size, size, font, color: o.color ?? ink });
      y -= size * 1.45;
    });
    y -= o.gap ?? 2;
    return lines.length;
  };
  const rule = (c = rgb(0.89, 0.91, 0.94)) => {
    page.drawLine({ start: { x: M, y }, end: { x: W - M, y }, thickness: 0.8, color: c });
    y -= 8;
  };

  page.drawRectangle({ x: 0, y: H - 8, width: W, height: 8, color: orange });
  text(d.brand, { size: 10, color: grey, center: true });
  text(d.title, { size: 20, bold: true, color: orange, center: true, gap: 0 });
  text(`תאריך: ${d.date}`, { size: 10, color: grey, center: true, gap: 10 });
  rule();
  text("פרטי הסוכן", { size: 13, bold: true, gap: 4 });
  d.agent.forEach(([k, v]) => text(`${k}: ${v}`, { size: 11 }));
  if (d.meta.length) {
    y -= 6;
    text("פרטי החבילה", { size: 13, bold: true, gap: 4 });
    d.meta.forEach(([k, v]) => text(`${k}: ${v}`, { size: 11 }));
  }
  y -= 6;
  rule();
  text("תוכנית החבילה", { size: 13, bold: true, gap: 6 });
  const cols: Col[] = [
    { r: W - M, w: 70 }, // slot
    { r: W - M - 76, w: W - 2 * M - 76 - 96 }, // name
    { r: M + 90, w: 90 }, // price
  ];
  d.sections.forEach(s => {
    ensure(40);
    text(s.title, { size: 12, bold: true, color: orange, gap: 2 });
    s.rows.forEach(r => {
      const nameLines = wrap(r.note ? `${r.name} · הערות פריט: ${r.note}` : r.name, F, 10.5, cols[1].w);
      const h = nameLines.length * 10.5 * 1.45 + 6;
      ensure(h + 4);
      page.drawRectangle({ x: M, y: y - h + 2, width: W - 2 * M, height: h, color: rgb(0.973, 0.98, 0.988), borderColor: rgb(0.93, 0.95, 0.965), borderWidth: 0.6 });
      const top = y - 3;
      const put = (t: string, c: Col, font: typeof F, color = ink, size = 10.5) => {
        let yy = top;
        wrap(t, font, size, c.w).forEach(l => {
          const v = visual(l);
          page.drawText(v, { x: c.r - font.widthOfTextAtSize(v, size), y: yy - size, size, font, color });
          yy -= size * 1.45;
        });
      };
      if (r.label) put(r.label, cols[0], FB, grey, 9.5);
      put(r.note ? `${r.name} · הערות פריט: ${r.note}` : r.name, cols[1], F);
      put(r.price, cols[2], FB, r.price === "בהצעה" ? grey : ink);
      y -= h + 3;
    });
    y -= 4;
  });
  y -= 6;
  rule();
  ensure(60);
  text(`סה״כ: ${d.total}`, { size: 16, bold: true, color: orange, gap: 0 });
  text(d.totalNote, { size: 9.5, color: grey, gap: 10 });
  text("קישור לחבילה באתר:", { size: 11, bold: true, gap: 0 });
  // the URL is LTR: draw it left-aligned as-is, wrapped by characters
  const url = d.link;
  let rest = url;
  const linkRects: { x: number; y: number; w: number; h: number }[] = [];
  while (rest) {
    let n = rest.length;
    while (n > 1 && F.widthOfTextAtSize(rest.slice(0, n), 8.5) > W - 2 * M) n--;
    ensure(14);
    const line = rest.slice(0, n);
    const tw = F.widthOfTextAtSize(line, 8.5);
    const ly = y - 8.5;
    page.drawText(line, { x: M, y: ly, size: 8.5, font: F, color: rgb(0.16, 0.47, 1) });
    linkRects.push({ x: M, y: ly - 2, w: tw, h: 12 });
    y -= 12.5;
    rest = rest.slice(n);
  }
  if (url.startsWith("http")) {
    for (const r of linkRects) {
      const annot = pdf.context.register(
        pdf.context.obj({
          Type: "Annot",
          Subtype: "Link",
          Rect: [r.x, r.y, r.x + r.w, r.y + r.h],
          Border: [0, 0, 0],
          A: { Type: "Action", S: "URI", URI: PDFString.of(url) },
        }),
      );
      page.node.addAnnot(annot);
    }
  }
  y -= 8;
  d.notes.forEach(n => text(`• ${n}`, { size: 9.5, color: grey }));
  return pdf.save();
}
