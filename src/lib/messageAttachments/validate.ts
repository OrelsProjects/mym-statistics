import {
  IMAGE_MIMES,
  MAX_ATTACHMENT_BYTES,
  MAX_MESSAGE_IMAGES,
  MAX_SERVER_UPLOAD_BYTES,
  PDF_MIME,
  PDF_TOO_LARGE_HE,
  type MessageAttachmentKind,
} from "./types";

export type AttachmentValidationOk = {
  ok: true;
  kind: MessageAttachmentKind;
  mime: string;
  name: string;
};

export type AttachmentValidationErr = {
  ok: false;
  error: string;
};

export type AttachmentValidation = AttachmentValidationOk | AttachmentValidationErr;

const PDF_MAGIC = [0x25, 0x50, 0x44, 0x46]; // %PDF
const JPEG_MAGIC = [0xff, 0xd8, 0xff];
const PNG_MAGIC = [0x89, 0x50, 0x4e, 0x47];
const WEBP_RIFF = [0x52, 0x49, 0x46, 0x46];
const WEBP_WEBP = [0x57, 0x45, 0x42, 0x50];

function startsWith(bytes: Uint8Array, magic: number[], offset = 0): boolean {
  if (bytes.length < offset + magic.length) return false;
  return magic.every((b, i) => bytes[offset + i] === b);
}

export function detectAttachmentKind(bytes: Uint8Array): { kind: MessageAttachmentKind; mime: string } | null {
  if (startsWith(bytes, PDF_MAGIC)) return { kind: "pdf", mime: PDF_MIME };
  if (startsWith(bytes, JPEG_MAGIC)) return { kind: "image", mime: "image/jpeg" };
  if (startsWith(bytes, PNG_MAGIC)) return { kind: "image", mime: "image/png" };
  if (startsWith(bytes, WEBP_RIFF) && startsWith(bytes, WEBP_WEBP, 8)) {
    return { kind: "image", mime: "image/webp" };
  }
  return null;
}

export function sanitizeAttachmentName(name: string, kind: MessageAttachmentKind, mime: string): string {
  const trimmed = (name || "").trim().replace(/[/\\?%*:|"<>]/g, "_").slice(0, 180);
  if (trimmed) return trimmed;
  if (kind === "pdf") return "document.pdf";
  if (mime === "image/png") return "image.png";
  if (mime === "image/webp") return "image.webp";
  return "image.jpg";
}

export function validateAttachmentBytes(opts: {
  bytes: Uint8Array;
  declaredMime?: string | null;
  declaredName?: string | null;
  size?: number;
  expectedKind?: MessageAttachmentKind | null;
  maxBytes?: number;
}): AttachmentValidation {
  const size = opts.size ?? opts.bytes.length;
  const maxBytes = opts.maxBytes ?? MAX_ATTACHMENT_BYTES;
  if (!size || size <= 0) return { ok: false, error: "הקובץ ריק" };
  if (size > maxBytes) {
    return {
      ok: false,
      error: maxBytes <= MAX_SERVER_UPLOAD_BYTES ? "הקובץ גדול מ־4MB" : PDF_TOO_LARGE_HE,
    };
  }

  const detected = detectAttachmentKind(opts.bytes);
  if (!detected) return { ok: false, error: "מותר לצרף רק PDF או תמונה (JPG, PNG, WEBP)" };

  if (opts.expectedKind && detected.kind !== opts.expectedKind) {
    return {
      ok: false,
      error: opts.expectedKind === "pdf" ? "יש לצרף קובץ PDF" : "יש לצרף תמונה",
    };
  }

  const declared = (opts.declaredMime || "").toLowerCase().split(";")[0].trim();
  if (declared && declared !== "application/octet-stream") {
    if (detected.kind === "pdf" && declared !== PDF_MIME) {
      return { ok: false, error: "סוג הקובץ אינו PDF" };
    }
    if (detected.kind === "image" && !(IMAGE_MIMES as readonly string[]).includes(declared) && declared !== detected.mime) {
      return { ok: false, error: "סוג התמונה אינו נתמך" };
    }
  }

  return {
    ok: true,
    kind: detected.kind,
    mime: detected.mime,
    name: sanitizeAttachmentName(opts.declaredName || "", detected.kind, detected.mime),
  };
}

export function validateAttachmentQuota(opts: {
  kind: MessageAttachmentKind;
  existingPdfCount: number;
  existingImageCount: number;
  incomingCount?: number;
}): AttachmentValidationErr | { ok: true } {
  const incoming = opts.incomingCount ?? 1;
  if (opts.kind === "pdf") {
    if (incoming !== 1) return { ok: false, error: "אפשר לצרף PDF אחד להודעה" };
    return { ok: true };
  }
  if (opts.existingImageCount + incoming > MAX_MESSAGE_IMAGES) {
    return { ok: false, error: `אפשר לצרף עד ${MAX_MESSAGE_IMAGES} תמונות להודעה` };
  }
  return { ok: true };
}

export function isAllowedBlobUrl(url: string): boolean {
  try {
    const parsed = new URL(url);
    return (
      parsed.protocol === "https:" &&
      (parsed.hostname.endsWith(".public.blob.vercel-storage.com") ||
        parsed.hostname.endsWith(".blob.vercel-storage.com"))
    );
  } catch {
    return false;
  }
}
