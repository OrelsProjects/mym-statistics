import { mkdir, readFile, unlink, writeFile } from "node:fs/promises";
import path from "node:path";
import { del, put } from "@vercel/blob";

const LOCAL_DIR = path.join(process.cwd(), ".data", "message-attachments");

export function blobStorageConfigured(): boolean {
  return Boolean(process.env.BLOB_READ_WRITE_TOKEN);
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
}): Promise<string> {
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
    return blob.url;
  }

  await mkdir(LOCAL_DIR, { recursive: true });
  await writeFile(localFilePath(opts.attachmentId), opts.bytes);
  return publicFilePath(opts.attachmentId);
}

export async function readAttachmentFile(opts: {
  attachmentId: string;
  url: string;
}): Promise<Buffer> {
  if (opts.url.startsWith("https://")) {
    const res = await fetch(opts.url);
    if (!res.ok) throw new Error("attachment fetch failed");
    return Buffer.from(await res.arrayBuffer());
  }
  return readFile(localFilePath(opts.attachmentId));
}

export async function deleteAttachmentFile(opts: { attachmentId: string; url: string }): Promise<void> {
  try {
    if (opts.url.startsWith("https://") && blobStorageConfigured()) {
      await del(opts.url, { token: process.env.BLOB_READ_WRITE_TOKEN });
      return;
    }
    await unlink(localFilePath(opts.attachmentId));
  } catch {
    /* already gone */
  }
}

function localFilePath(attachmentId: string): string {
  return path.join(LOCAL_DIR, attachmentId);
}
