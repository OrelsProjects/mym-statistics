/**
 * Keep emails, URLs, phones and quote numbers in left-to-right order inside Hebrew text.
 * U+2066 (LRI) … U+2069 (PDI) is an isolate Word, LibreOffice and browsers honor.
 */
export const LRI = "\u2066";
export const PDI = "\u2069";

const LTR =
  /[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}|https?:\/\/[^\s]+|www\.[A-Za-z0-9.-]+|\+?\d[\d \t().-]{5,}\d|\d{1,2}[./]\d{1,2}[./]\d{2,4}/g;

export interface BidiPart {
  text: string;
  ltr: boolean;
}

/** Split mixed Hebrew into RTL pieces and LTR tokens (email, URL, phone, date, quote number). */
export function splitBidi(text: string): BidiPart[] {
  const out: BidiPart[] = [];
  const re = new RegExp(LTR.source, "g");
  let last = 0;
  let m: RegExpExecArray | null;
  while ((m = re.exec(text))) {
    const i = m.index;
    if (i > last) out.push({ text: text.slice(last, i), ltr: false });
    out.push({ text: m[0], ltr: true });
    last = i + m[0].length;
  }
  if (last < text.length) out.push({ text: text.slice(last), ltr: false });
  return out.filter(p => p.text.length > 0);
}

/** Plain text (WhatsApp, mail): wrap each LTR token in an isolate. */
export function isolateLtr(text: string): string {
  return splitBidi(text)
    .map(p => (p.ltr ? LRI + p.text + PDI : p.text))
    .join("");
}
