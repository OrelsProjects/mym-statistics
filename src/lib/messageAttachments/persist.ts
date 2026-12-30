import { randomUUID } from "node:crypto";
import { NextResponse } from "next/server";
import prisma from "@/app/api/_db/db";
import Logger from "@/loggerServer";
import {
  ownedActiveMessage,
  publicAttachmentUrl,
  urlStillReferenced,
} from "@/lib/messageAttachments/db";
import { deleteAttachmentFile, storeAttachmentFile } from "@/lib/messageAttachments/storage";
import {
  validateAttachmentBytes,
  validateAttachmentQuota,
} from "@/lib/messageAttachments/validate";
import {
  MAX_ATTACHMENT_BYTES,
  type MessageAttachmentKind,
} from "@/lib/messageAttachments/types";

export async function persistAttachment(opts: {
  message: NonNullable<Awaited<ReturnType<typeof ownedActiveMessage>>>;
  userId: string;
  bytes: Uint8Array;
  declaredMime?: string | null;
  declaredName?: string | null;
  expectedKind: MessageAttachmentKind | null;
  storedUrl?: string;
}) {
  const validated = validateAttachmentBytes({
    bytes: opts.bytes,
    declaredMime: opts.declaredMime,
    declaredName: opts.declaredName,
    size: opts.bytes.length,
    expectedKind: opts.expectedKind,
    maxBytes: MAX_ATTACHMENT_BYTES,
  });
  if (!validated.ok) {
    return NextResponse.json({ error: validated.error }, { status: 400 });
  }

  const existingPdf = opts.message.attachments.filter(a => a.kind === "pdf");
  const existingImages = opts.message.attachments.filter(a => a.kind === "image");
  const quota = validateAttachmentQuota({
    kind: validated.kind,
    existingPdfCount: existingPdf.length,
    existingImageCount: existingImages.length,
  });
  if (!quota.ok && validated.kind !== "pdf") {
    return NextResponse.json({ error: quota.error }, { status: 400 });
  }

  if (validated.kind === "pdf") {
    for (const old of existingPdf) {
      await prisma.messageAttachment.delete({ where: { id: old.id } });
      if (!(await urlStillReferenced(old.url))) {
        await deleteAttachmentFile({ attachmentId: old.id, url: old.url });
      }
    }
  }

  const attachmentId = randomUUID();
  const stored = opts.storedUrl
    ? { url: opts.storedUrl, data: null as Buffer | null }
    : await storeAttachmentFile({
        attachmentId,
        messageId: opts.message.id,
        bytes: Buffer.from(opts.bytes),
        mime: validated.mime,
        name: validated.name,
      });

  const nextOrder =
    validated.kind === "pdf"
      ? 0
      : (existingImages.reduce((m, a) => Math.max(m, a.sortOrder), 0) || 0) + 1;

  const created = await prisma.messageAttachment.create({
    data: {
      id: attachmentId,
      messageId: opts.message.id,
      kind: validated.kind,
      url: stored.url,
      name: validated.name,
      size: opts.bytes.length,
      mime: validated.mime,
      sortOrder: nextOrder,
      data: stored.data,
    },
  });

  Logger.info("Attached file to message", opts.userId, {
    data: { messageId: opts.message.id, attachmentId, kind: validated.kind },
  });

  return NextResponse.json({
    attachment: {
      id: created.id,
      kind: validated.kind,
      url: publicAttachmentUrl(created),
      name: created.name,
      size: created.size,
      mime: created.mime,
      sortOrder: created.sortOrder,
    },
  });
}

export function parseAttachmentKind(value: unknown): MessageAttachmentKind | null {
  return value === "pdf" || value === "image" ? value : null;
}
