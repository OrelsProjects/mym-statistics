import { NextRequest, NextResponse } from "next/server";
import Logger from "@/loggerServer";
import { requireMessagesAccess } from "@/app/api/_utils/requireMessagesAccess";
import { ownedActiveMessage, serializeAttachments } from "@/lib/messageAttachments/db";
import { persistAttachment, parseAttachmentKind } from "@/lib/messageAttachments/persist";
import { attachmentStorageMode } from "@/lib/messageAttachments/storage";
import { isAllowedBlobUrl } from "@/lib/messageAttachments/validate";
import { MAX_SERVER_UPLOAD_BYTES } from "@/lib/messageAttachments/types";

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
  const expectedKind = parseAttachmentKind(form.get("kind"));
  if (!(file instanceof File)) {
    return NextResponse.json({ error: "חסר קובץ" }, { status: 400 });
  }
  if (attachmentStorageMode() === "db" && file.size > MAX_SERVER_UPLOAD_BYTES) {
    return NextResponse.json(
      { error: "הקובץ גדול מ־4MB. יש להעלות אותו בחלקים." },
      { status: 413 },
    );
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
    expectedKind: parseAttachmentKind(body?.kind),
    storedUrl: blobUrl,
  });
}
