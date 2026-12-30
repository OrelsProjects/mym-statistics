import { upload } from "@vercel/blob/client";
import type { MessageAttachmentKind, MessageAttachmentPublic } from "@/lib/messageAttachments/types";

let blobMode: boolean | null = null;

async function usesBlob(): Promise<boolean> {
  if (blobMode !== null) return blobMode;
  try {
    const res = await fetch("/api/message-attachments/mode");
    const data = (await res.json()) as { blob?: boolean };
    blobMode = Boolean(data.blob);
  } catch {
    blobMode = false;
  }
  return blobMode;
}

export async function uploadMessageAttachment(
  messageId: string,
  file: File,
  kind: MessageAttachmentKind,
): Promise<MessageAttachmentPublic> {
  if (await usesBlob()) {
    const blob = await upload(`messages/${messageId}/${file.name}`, file, {
      access: "public",
      handleUploadUrl: `/api/messages/${messageId}/attachments/blob`,
      contentType: file.type || undefined,
    });
    const res = await fetch(`/api/messages/${messageId}/attachments`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        blobUrl: blob.url,
        name: file.name,
        mime: file.type,
        kind,
      }),
    });
    const data = await res.json();
    if (!res.ok) throw new Error(data?.error || "העלאה נכשלה");
    return data.attachment as MessageAttachmentPublic;
  }

  const form = new FormData();
  form.set("file", file);
  form.set("kind", kind);
  const res = await fetch(`/api/messages/${messageId}/attachments`, {
    method: "POST",
    body: form,
  });
  const data = await res.json();
  if (!res.ok) throw new Error(data?.error || "העלאה נכשלה");
  return data.attachment as MessageAttachmentPublic;
}

export async function deleteMessageAttachment(messageId: string, attachmentId: string): Promise<void> {
  const res = await fetch(`/api/messages/${messageId}/attachments/${attachmentId}`, {
    method: "DELETE",
  });
  if (!res.ok) {
    const data = await res.json().catch(() => ({}));
    throw new Error(data?.error || "מחיקה נכשלה");
  }
}

export function formatAttachmentSize(size: number): string {
  if (size < 1024) return `${size} B`;
  if (size < 1024 * 1024) return `${(size / 1024).toFixed(size < 10 * 1024 ? 1 : 0)} KB`;
  return `${(size / (1024 * 1024)).toFixed(1)} MB`;
}
