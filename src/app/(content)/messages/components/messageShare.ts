import type { MessageAttachmentPublic } from "@/lib/messageAttachments/types";

/** Public 054 origin used in WhatsApp fallback download links. */
export const PUBLIC_FILE_ORIGIN = "https://www.0542444505.com";

/** Copy the message body to the clipboard. Returns false if the browser refuses. */
export async function copyMessageText(text: string): Promise<boolean> {
  const t = text ?? "";
  if (!t) return false;
  try {
    if (typeof navigator !== "undefined" && navigator.clipboard?.writeText) {
      await navigator.clipboard.writeText(t);
      return true;
    }
  } catch {
    /* fall through */
  }
  try {
    const ta = document.createElement("textarea");
    ta.value = t;
    ta.setAttribute("readonly", "");
    ta.style.position = "fixed";
    ta.style.left = "-9999px";
    document.body.appendChild(ta);
    ta.select();
    const ok = document.execCommand("copy");
    ta.remove();
    return ok;
  } catch {
    return false;
  }
}

/** WhatsApp share picker with no pre-chosen recipient — the user picks who gets it. */
export function whatsappShareUrl(text: string): string {
  return `https://wa.me/?text=${encodeURIComponent(text ?? "")}`;
}

export type ForwardResult = "shared" | "whatsapp" | "cancelled";

export function absoluteAttachmentUrl(url: string, origin?: string): string {
  if (!url) return "";
  if (/^https?:\/\//i.test(url)) return url;
  const base = origin || PUBLIC_FILE_ORIGIN;
  return `${base}${url.startsWith("/") ? url : `/${url}`}`;
}

export function attachmentShareSummary(attachments: MessageAttachmentPublic[] | undefined): string {
  const list = attachments ?? [];
  const parts = ["טקסט"];
  if (list.some(a => a.kind === "pdf")) parts.push("PDF");
  const images = list.filter(a => a.kind === "image").length;
  if (images === 1) parts.push("תמונה");
  else if (images > 1) parts.push(`${images} תמונות`);
  return parts.join(" + ");
}

/** Text plus public download links, used when the device cannot share files. */
export function whatsappTextWithAttachments(
  text: string,
  attachments: MessageAttachmentPublic[] | undefined,
  origin?: string,
): string {
  const t = text ?? "";
  const list = attachments ?? [];
  if (!list.length) return t;
  if (list.length === 1 && list[0].kind === "pdf") {
    return `${t}\n\nהקובץ המצורף: ${absoluteAttachmentUrl(list[0].url, origin)}`;
  }
  const lines = list.map(
    file => `${file.name}: ${absoluteAttachmentUrl(file.url, origin)}`,
  );
  return `${t}\n\nקבצים מצורפים:\n${lines.join("\n")}`;
}

export function sortAttachmentsForShare(
  attachments: MessageAttachmentPublic[] | undefined,
): MessageAttachmentPublic[] {
  const list = [...(attachments ?? [])];
  return list.sort((a, b) => {
    if (a.kind !== b.kind) return a.kind === "pdf" ? -1 : 1;
    return a.sortOrder - b.sortOrder;
  });
}

async function filesFromAttachments(
  attachments: MessageAttachmentPublic[],
): Promise<File[]> {
  const files: File[] = [];
  for (const attachment of sortAttachmentsForShare(attachments)) {
    const res = await fetch(
      attachment.url.startsWith("http")
        ? attachment.url
        : attachment.url.startsWith("/")
          ? attachment.url
          : `/${attachment.url}`,
    );
    if (!res.ok) throw new Error("attachment fetch failed");
    const blob = await res.blob();
    files.push(
      new File([blob], attachment.name, {
        type: attachment.mime || blob.type || "application/octet-stream",
      }),
    );
  }
  return files;
}

function canShareFiles(files: File[]): boolean {
  if (typeof navigator === "undefined" || typeof navigator.canShare !== "function") {
    return false;
  }
  try {
    return navigator.canShare({ files });
  } catch {
    return false;
  }
}

/**
 * Forward the message text: Web Share API first, otherwise open WhatsApp's share picker.
 * Never sends the message on its own.
 */
export async function forwardMessageText(text: string, title?: string): Promise<ForwardResult> {
  const t = text ?? "";
  if (typeof navigator !== "undefined" && typeof navigator.share === "function") {
    try {
      await navigator.share({ text: t, ...(title ? { title } : {}) });
      return "shared";
    } catch (e) {
      if (e instanceof Error && e.name === "AbortError") return "cancelled";
    }
  }
  if (typeof window !== "undefined") {
    window.open(whatsappShareUrl(t), "_blank", "noopener,noreferrer");
  }
  return "whatsapp";
}

/**
 * Share text together with every attached PDF and image.
 * If the mixed file set cannot be shared, fall back to WhatsApp text plus download links.
 * Never shares a partial set of files.
 */
export async function forwardMessageWithAttachments(opts: {
  text: string;
  title?: string;
  attachments?: MessageAttachmentPublic[];
}): Promise<ForwardResult> {
  const attachments = opts.attachments ?? [];
  if (!attachments.length) {
    return forwardMessageText(opts.text, opts.title);
  }

  const fallbackText = whatsappTextWithAttachments(opts.text, attachments);
  try {
    const files = await filesFromAttachments(attachments);
    if (
      files.length === attachments.length &&
      typeof navigator !== "undefined" &&
      typeof navigator.share === "function" &&
      canShareFiles(files)
    ) {
      try {
        await navigator.share({
          text: opts.text ?? "",
          files,
          ...(opts.title ? { title: opts.title } : {}),
        });
        return "shared";
      } catch (e) {
        if (e instanceof Error && e.name === "AbortError") return "cancelled";
      }
    }
  } catch {
    /* fall through to WhatsApp links */
  }

  if (typeof window !== "undefined") {
    window.open(whatsappShareUrl(fallbackText), "_blank", "noopener,noreferrer");
  }
  return "whatsapp";
}
