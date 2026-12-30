import { del, put } from "@vercel/blob";

export type AttachmentStorageMode = "blob" | "db";

export function blobStorageConfigured(): boolean {
  return Boolean(process.env.BLOB_READ_WRITE_TOKEN);
}

export function attachmentStorageMode(): AttachmentStorageMode {
  return blobStorageConfigured() ? "blob" : "db";
}

export function publicFilePath(attachmentId: string): string {
  return `/api/message-files/${attachmentId}`;
}

export async function storeAttachmentFile(opts: {
  attachmentId: string;
  messageId: string;
  bytes: Buffer;
  mime: string;
  name: string;
}): Promise<{ url: string; data: Buffer | null }> {
  if (blobStorageConfigured()) {
    const blob = await put(
      `messages/${opts.messageId}/${opts.attachmentId}-${opts.name}`,
      opts.bytes,
      {
        access: "public",
        contentType: opts.mime,
        addRandomSuffix: false,
        token: process.env.BLOB_READ_WRITE_TOKEN,
      },
    );
    return { url: blob.url, data: null };
  }

  return { url: publicFilePath(opts.attachmentId), data: opts.bytes };
}

export async function readAttachmentFile(opts: {
  attachmentId: string;
  url: string;
  data?: Buffer | Uint8Array | null;
}): Promise<Buffer> {
  if (opts.data && opts.data.length) {
    return Buffer.from(opts.data);
  }
  if (opts.url.startsWith("https://")) {
    const res = await fetch(opts.url);
    if (!res.ok) throw new Error("attachment fetch failed");
    return Buffer.from(await res.arrayBuffer());
  }
  throw new Error("attachment bytes missing");
}

export async function deleteAttachmentFile(opts: { attachmentId: string; url: string }): Promise<void> {
  try {
    if (opts.url.startsWith("https://") && blobStorageConfigured()) {
      await del(opts.url, { token: process.env.BLOB_READ_WRITE_TOKEN });
    }
  } catch {
    /* already gone */
  }
}
