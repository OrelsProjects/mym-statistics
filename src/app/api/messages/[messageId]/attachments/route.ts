import { NextRequest, NextResponse } from "next/server";
import { randomUUID } from "node:crypto";
import prisma from "@/app/api/_db/db";
import Logger from "@/loggerServer";
import { requireMessagesAccess } from "@/app/api/_utils/requireMessagesAccess";
import {
  ownedActiveMessage,
  publicAttachmentUrl,
  serializeAttachments,
  urlStillReferenced,
} from "@/lib/messageAttachments/db";
import { deleteAttachmentFile, storeAttachmentFile } from "@/lib/messageAttachments/storage";
import {
  isAllowedBlobUrl,
  validateAttachmentBytes,
  validateAttachmentQuota,
} from "@/lib/messageAttachments/validate";
import type { MessageAttachmentKind } from "@/lib/messageAttachments/types";

export const dynamic = "force-dynamic";
export const maxDuration = 60;

export async function GET(
  _req: NextRequest,
  { params }: { params: { messageId: string } },
) {
  const auth = await requireMessagesAccess();
  if (!auth.ok) return auth.response;
  const message = await ownedActiveMessage(params.messageId, auth.userId);
  if (!message) return NextResponse.json({ error: "Message not found" }, { status: 404 });
  return NextResponse.json({ attachments: serializeAttachments(message.attachments) });
}

export async function POST(
  req: NextRequest,
  { params }: { params: { messageId: string } },
) {
  const auth = await requireMessagesAccess();
  if (!auth.ok) return auth.response;

  try {
    const message = await ownedActiveMessage(params.messageId, auth.userId);
    if (!message) return NextResponse.json({ error: "Message not found" }, { status: 404 });

    const contentType = req.headers.get("content-type") || "";
    if (contentType.includes("application/json")) {
      return saveBlobAttachment(req, message, auth.userId);
    }
    return saveUploadedFile(req, message, auth.userId);
  } catch (error: any) {
    Logger.error("Error attaching file to message", auth.userId, { error });
    return NextResponse.json({ error: error.message || "upload failed" }, { status: 500 });
  }
}

async function saveUploadedFile(
  req: NextRequest,
  message: NonNullable<Awaited<ReturnType<typeof ownedActiveMessage>>>,
  userId: string,
) {
  const form = await req.formData();
  const file = form.get("file");
  const expectedKind = parseKind(form.get("kind"));
  if (!(file instanceof File)) {
    return NextResponse.json({ error: "חסר קובץ" }, { status: 400 });
  }
  const bytes = new Uint8Array(await file.arrayBuffer());
  return persistAttachment({
    message,
    userId,
    bytes,
    declaredMime: file.type,
    declaredName: file.name,
    expectedKind,
  });
}

async function saveBlobAttachment(
  req: NextRequest,
  message: NonNullable<Awaited<ReturnType<typeof ownedActiveMessage>>>,
  userId: string,
) {
  const body = (await req.json().catch(() => null)) as {
    blobUrl?: unknown;
    name?: unknown;
    mime?: unknown;
    kind?: unknown;
  } | null;
  const blobUrl = typeof body?.blobUrl === "string" ? body.blobUrl : "";
  if (!isAllowedBlobUrl(blobUrl)) {
    return NextResponse.json({ error: "כתובת הקובץ אינה תקינה" }, { status: 400 });
  }
  const fetched = await fetch(blobUrl);
  if (!fetched.ok) {
    return NextResponse.json({ error: "לא ניתן לקרוא את הקובץ שהועלה" }, { status: 400 });
  }
  const bytes = new Uint8Array(await fetched.arrayBuffer());
  return persistAttachment({
    message,
    userId,
    bytes,
    declaredMime: typeof body?.mime === "string" ? body.mime : fetched.headers.get("content-type"),
    declaredName: typeof body?.name === "string" ? body.name : "file",
    expectedKind: parseKind(body?.kind),
    storedUrl: blobUrl,
  });
}

async function persistAttachment(opts: {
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
  const storedUrl =
    opts.storedUrl ??
    (await storeAttachmentFile({
      attachmentId,
      messageId: opts.message.id,
      bytes: Buffer.from(opts.bytes),
      mime: validated.mime,
      name: validated.name,
    }));

  const nextOrder =
    validated.kind === "pdf"
      ? 0
      : (existingImages.reduce((m, a) => Math.max(m, a.sortOrder), 0) || 0) + 1;

  const created = await prisma.messageAttachment.create({
    data: {
      id: attachmentId,
      messageId: opts.message.id,
      kind: validated.kind,
      url: storedUrl,
      name: validated.name,
      size: opts.bytes.length,
      mime: validated.mime,
      sortOrder: nextOrder,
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

function parseKind(value: unknown): MessageAttachmentKind | null {
  return value === "pdf" || value === "image" ? value : null;
}
