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
