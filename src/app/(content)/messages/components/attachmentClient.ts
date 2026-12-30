import { upload } from "@vercel/blob/client";
import type { MessageAttachmentKind, MessageAttachmentPublic } from "@/lib/messageAttachments/types";
import {
  IMAGE_COMPRESS_QUALITY,
  IMAGE_MAX_EDGE_PX,
  MAX_ATTACHMENT_BYTES,
  MAX_SERVER_UPLOAD_BYTES,
  PDF_TOO_LARGE_HE,
  UPLOAD_CHUNK_BYTES,
} from "@/lib/messageAttachments/types";

let storageMode: { blob: boolean } | null = null;

async function usesBlob(): Promise<boolean> {
  if (storageMode) return storageMode.blob;
  try {
    const res = await fetch("/api/message-attachments/mode");
    const data = (await res.json()) as { blob?: boolean };
    storageMode = { blob: Boolean(data.blob) };
  } catch {
    storageMode = { blob: false };
  }
  return storageMode.blob;
}

export async function prepareAttachmentFile(file: File, kind: MessageAttachmentKind): Promise<File> {
  if (kind === "pdf") {
    if (file.size > MAX_ATTACHMENT_BYTES) throw new Error(PDF_TOO_LARGE_HE);
    return file;
  }
  return compressImageFile(file);
}

export async function uploadMessageAttachment(
  messageId: string,
  file: File,
  kind: MessageAttachmentKind,
): Promise<MessageAttachmentPublic> {
  const prepared = await prepareAttachmentFile(file, kind);
  if (await usesBlob()) {
    const blob = await upload(`messages/${messageId}/${prepared.name}`, prepared, {
      access: "public",
      handleUploadUrl: `/api/messages/${messageId}/attachments/blob`,
      contentType: prepared.type || undefined,
    });
    const res = await fetch(`/api/messages/${messageId}/attachments`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        blobUrl: blob.url,
        name: prepared.name,
        mime: prepared.type,
        kind,
      }),
    });
    const data = await res.json();
    if (!res.ok) throw new Error(data?.error || "העלאה נכשלה");
    return data.attachment as MessageAttachmentPublic;
  }

  if (prepared.size > MAX_SERVER_UPLOAD_BYTES) {
    return uploadInChunks(messageId, prepared, kind);
  }

  const form = new FormData();
  form.set("file", prepared);
  form.set("kind", kind);
  const res = await fetch(`/api/messages/${messageId}/attachments`, {
    method: "POST",
    body: form,
  });
  const data = await res.json();
  if (!res.ok) throw new Error(data?.error || "העלאה נכשלה");
  return data.attachment as MessageAttachmentPublic;
}

async function uploadInChunks(
  messageId: string,
  file: File,
  kind: MessageAttachmentKind,
): Promise<MessageAttachmentPublic> {
  const uploadId = crypto.randomUUID();
  const chunkTotal = Math.ceil(file.size / UPLOAD_CHUNK_BYTES);
  let last: MessageAttachmentPublic | null = null;
  for (let chunkIndex = 0; chunkIndex < chunkTotal; chunkIndex++) {
    const start = chunkIndex * UPLOAD_CHUNK_BYTES;
    const chunk = file.slice(start, start + UPLOAD_CHUNK_BYTES);
    const form = new FormData();
    form.set("uploadId", uploadId);
    form.set("chunkIndex", String(chunkIndex));
    form.set("chunkTotal", String(chunkTotal));
    form.set("kind", kind);
    form.set("name", file.name);
    form.set("mime", file.type);
    form.set("chunk", chunk, file.name);
    const res = await fetch(`/api/messages/${messageId}/attachments/chunk`, {
      method: "POST",
      body: form,
    });
    const data = await res.json();
    if (!res.ok) throw new Error(data?.error || "העלאה נכשלה");
    if (data.attachment) last = data.attachment as MessageAttachmentPublic;
  }
  if (!last) throw new Error("העלאה נכשלה");
  return last;
}

async function compressImageFile(file: File): Promise<File> {
  if (typeof createImageBitmap !== "function" || typeof document === "undefined") return file;
  const bitmap = await createImageBitmap(file);
  const scale = Math.min(1, IMAGE_MAX_EDGE_PX / Math.max(bitmap.width, bitmap.height));
  const width = Math.max(1, Math.round(bitmap.width * scale));
  const height = Math.max(1, Math.round(bitmap.height * scale));
  const canvas = document.createElement("canvas");
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext("2d");
  if (!ctx) return file;
  ctx.drawImage(bitmap, 0, 0, width, height);
  bitmap.close();
  const type = file.type === "image/webp" ? "image/webp" : "image/jpeg";
  const blob = await new Promise<Blob | null>(resolve =>
    canvas.toBlob(resolve, type, IMAGE_COMPRESS_QUALITY),
  );
  if (!blob) return file;
  const base = file.name.replace(/\.[^.]+$/, "") || "image";
  return new File([blob], `${base}${type === "image/webp" ? ".webp" : ".jpg"}`, { type });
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
